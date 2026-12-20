// Hosted checkout only. Neither card information nor a provider key enters the site.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info',
  'Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const json=(body,status=200)=>Response.json(body,{status,headers:cors});
function ensure(ok){if(!ok)throw Error('Verification failed');}
async function signed(raw,signature,secret){
  if(!secret||!/^[0-9a-f]{64}$/i.test(signature))return false;
  const encode=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',encode.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  return crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g),x=>parseInt(x,16)),raw);
}
export async function handle(req,env,send=fetch){
  if(req.method==='OPTIONS')return new Response(null,{headers:cors});
  if(req.method!=='POST')return json({},405);
  const key=env('RAZORPAY_TEST_KEY_ID'),secret=env('RAZORPAY_TEST_KEY_SECRET');
  if(!key?.startsWith('rzp_test_')||!secret)return json({error:'sandbox_unconfigured'},503);
  const url=env('SUPABASE_URL'),service=env('SUPABASE_SERVICE_ROLE_KEY');
  try{
    const signature=req.headers.get('x-razorpay-signature');
    let actor=null,bid,action;
    if(signature){
      const raw=await req.arrayBuffer();
      if(!await signed(raw,signature,env('RAZORPAY_TEST_WEBHOOK_SECRET')))return json({},401);
      const {payload}=JSON.parse(new TextDecoder().decode(raw));
      bid=payload?.payment_link?.entity?.reference_id||payload?.refund?.entity?.receipt;
      if(!uuid.test(bid))return json({ignored:true});
      action='webhook';
    }else{
      const authorization=req.headers.get('authorization');
      if(!authorization?.startsWith('Bearer '))return json({},401);
      const auth=await send(url+'/auth/v1/user',{headers:{apikey:env('SUPABASE_ANON_KEY'),authorization}});
      if(!auth.ok)return json({},401);
      actor=(await auth.json()).id;
      ({bid,action}=await req.json());
      if(!uuid.test(actor)||!uuid.test(bid)||!['checkout','sync','refund'].includes(action))return json({},400);
    }
    async function ledger(op,external_id=null){
      const res=await send(url+'/rest/v1/rpc/booking_gateway',{method:'POST',
        headers:{apikey:service,authorization:'Bearer '+service,'Content-Type':'application/json'},
        body:JSON.stringify({bid,actor,op,external_id})});
      if(!res.ok)throw Error('Ledger unavailable');
      return res.json();
    }
    async function gateway(path,body,headers={}){
      const res=await send('https://api.razorpay.com/v1/'+path,{
        method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(12000),
        headers:{authorization:'Basic '+btoa(key+':'+secret),'Content-Type':'application/json',...headers},
        body:body?JSON.stringify(body):undefined});
      ensure(res.ok);
      return res.json();
    }
    let b=await ledger(action);
    const done=()=>json({state:b.state});
    if(['refunded','cancelled','paid','quoted'].includes(b.state))return done();
    if(['refund_due','refunding'].includes(b.state)){
      if(!b.refund_id&&action!=='refund')return done();
      const refund=b.refund_id?await gateway('refunds/'+b.refund_id):
        await gateway('payments/'+b.payment_id+'/refund',{amount:b.amount,receipt:bid,speed:'normal'},
          {'X-Refund-Idempotency':bid});
      ensure(refund.payment_id===b.payment_id&&refund.amount===b.amount&&refund.currency==='INR'
        &&['processed','pending','failed'].includes(refund.status)&&/^rfnd_[a-zA-Z0-9]+$/.test(refund.id));
      b=await ledger(refund.status,refund.id);
      return done();
    }
    // A unique merchant reference also recovers a link after a lost API response.
    let link;
    if(b.link_id)link=await gateway('payment_links/'+b.link_id);
    else{
      const result=await gateway('payment_links/?reference_id='+bid);
      link=result.payment_links.find(x=>x.reference_id===bid);
      if(!link){
        if(action!=='checkout'||b.state!=='checkout')return done();
        const expiry=Math.min(Math.floor(Date.parse(b.visit_at)/1000),Math.floor(Date.now()/1000)+86400);
        ensure(expiry>Math.floor(Date.now()/1000)+960);
        link=await gateway('payment_links/',{amount:b.amount,currency:'INR',reference_id:bid,
          description:'M2P Nexus test booking',accept_partial:false,expire_by:expiry,
          notify:{sms:false,email:false},reminder_enable:false});
      }
    }
    ensure(/^plink_[A-Za-z0-9]+$/.test(link.id)&&(!b.link_id||b.link_id===link.id)
      &&link.reference_id===bid&&link.amount===b.amount&&link.currency==='INR');
    if(!b.link_id)b=await ledger('bind',link.id);
    if(link.status==='paid'){
      const payment=link.payments?.find(p=>p.amount===b.amount&&p.status==='captured');
      ensure(link.amount_paid===b.amount&&/^pay_[A-Za-z0-9]+$/.test(payment?.payment_id));
      const p=await gateway('payments/'+payment.payment_id);
      ensure(p.id===payment.payment_id&&p.amount===b.amount&&p.currency==='INR'&&p.captured===true
        &&p.status==='captured'&&link.order_id&&p.order_id===link.order_id&&!p.amount_refunded);
      b=await ledger('captured',p.id);
    }else if(['expired','cancelled'].includes(link.status)){
      b=await ledger('closed',link.id);
    }else if(b.state==='cancel_pending'){
      const cancelled=await gateway('payment_links/'+link.id+'/cancel',{});
      ensure(cancelled.id===link.id&&cancelled.status==='cancelled');
      b=await ledger('closed',link.id);
    }else if(action==='checkout'&&link.status==='created'&&b.state==='checkout'){
      const target=new URL(link.short_url);
      ensure(target.protocol==='https:'&&['rzp.io','rzp.link','razorpay.com'].includes(target.hostname));
      return json({state:b.state,checkout:target.href});
    }
    return done();
  }catch{
    return json({error:'unable_to_verify'},409);
  }
}
