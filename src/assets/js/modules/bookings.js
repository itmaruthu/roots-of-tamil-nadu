import {el,t} from './dom.js';

export const money=paise=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(paise/100);
export const time=value=>new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST';
const note=text=>el('p',{class:'note'},text);
const field=(title,input)=>el('label',{class:'field'},title,input);
export const states=()=>({
  quoted:t('Quote ready','விலை விவரம் தயார்'),checkout:t('Awaiting payment confirmation','கட்டண உறுதி நிலுவை'),
  paid:t('Payment verified','கட்டணம் சரிபார்க்கப்பட்டது'),cancelled:t('Cancelled','ரத்து செய்யப்பட்டது'),
  cancel_pending:t('Cancellation pending payment check','ரத்து சரிபார்ப்பு நிலுவை'),
  refund_due:t('Full refund due','முழுத் தொகை திருப்ப வேண்டும்'),
  refunding:t('Refund processing','பணம் திரும்புகிறது'),refunded:t('Refund confirmed','பணம் திருப்பப்பட்டது')
});
export async function loadBookings(db,rows) {
  const tickets=rows.filter(r=>r.stage==='released'&&r.premium?.service!=='report').map(r=>r.id);
  if(!tickets.length)return;
  const {data,error}=await db.rpc('booking_read',{tickets});
  for(const r of rows)if(tickets.includes(r.id)) r.booking=error?{unavailable:true}:data?.[r.id];
}

function invoice(r,b,credit) {
  const number=(credit?'TEST-CN-':'TEST-INV-')+b.id;
  const lines=[
    'M2P Nexus · Roots of Tamil Nadu','TEST MODE · No real funds · Not a tax invoice',
    credit?'Credit note':'Booking invoice',number,
    'Issued '+time(credit?b.refunded_at:b.paid_at),
    'Booking '+b.id,'Service · Local visit in '+r.district,'Visit '+time(b.visit_at),
    'Razorpay test payment '+b.payment_id,
    ...(credit?['Original invoice TEST-INV-'+b.id,'Refund '+b.refund_id]:[]),
    (credit?'Full credit ':'Amount paid ')+money(b.amount),'Balance ₹0.00'
  ];
  const doc=document.implementation.createHTMLDocument(number);
  doc.head.prepend(el('meta',{charset:'utf-8'}));
  doc.body.append(el('main',{},el('h1',{},lines[0]),el('strong',{},lines[1]),el('h2',{},lines[2]),...lines.slice(3).map(x=>el('p',{},x))));
  const url=URL.createObjectURL(new Blob(['<!doctype html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
  el('a',{href:url,download:number+'.html'}).click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function quote(r,perform) {
  const amount=el('input',{type:'number',min:1,max:3000000,step:'0.01',required:true});
  const rate=el('input',{type:'number',min:0,max:100,step:'0.01',required:true});
  if(r.booking?.expected!=null){
    amount.value=String(r.booking.expected/100);
    amount.readOnly=true;
  }
  const split=el('output',{class:'note'});
  const form=el('form',{class:'booking-panel'},
    field(t('Group total (₹)','மொத்தம் ₹'),amount),
    field(t('Agreed M2P Nexus commission (%)','ஒப்புக்கொண்ட கமிஷன் (%)'),rate),
    split,note(t('One test quote per confirmed visit. Verify the agreed rate before sending.','உறுதியான பயணத்திற்கு ஒரு சோதனை விலை விவரம்.')),
    el('button',{class:'btn',type:'submit'},t('Send test quote','சோதனை விலை அனுப்பு')));
  const amounts=()=>({ticket_id:r.id,total_paise:Math.round(amount.valueAsNumber*100),commission_bps:Math.round(rate.valueAsNumber*100)});
  form.oninput=()=>{
    const {total_paise,commission_bps}=amounts();
    const fee=Math.round(total_paise*commission_bps/10000);
    split.textContent=Number.isFinite(fee)?'M2P Nexus '+money(fee)+t(' · Partner ',' · பங்காளி ')+money(total_paise-fee):'';
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const args=amounts();
    if(confirm(t('Send a test quote for ','சோதனை விலை அனுப்பவா? ')+money(args.total_paise)+' · '+rate.value+'%?'))perform('booking_quote',args);
  };
  return el('details',{},el('summary',{},t('Create test booking','சோதனை முன்பதிவு')),form);
}

export function bookingPanel(r,{db,role,refresh,perform,preview=false}) {
  const b=r.booking;
  const admin=role==='admin',buyer=role==='buyer';
  if(b?.unavailable)return note(t('Booking details unavailable. Refresh before paying.','முன்பதிவு விவரம் கிடைக்கவில்லை.'));
  if(!b?.id){
    if(admin&&b&&b.expected!==0)return quote(r,perform);
    return null;
  }
  const message=el('p',{role:'status',class:'note'});
  const panel=el('section',{class:'booking-panel','data-booking':b.state},
    el('strong',{},t('Test booking · ','சோதனை முன்பதிவு · ')+states()[b.state]),
    el('b',{},money(b.amount)+' · '+time(b.visit_at)),
    note(t('Razorpay test mode only. No real payment or payout.','சோதனை மட்டும். உண்மையான பணப் பரிமாற்றம் இல்லை.')));
  if(b.fee!=null){
    const reversed=['refunded','cancelled','refund_due','refunding'].includes(b.state);
    panel.append(note(t('Platform fee ','தளக் கட்டணம் ')+(b.rate_bps/100)+'% · '+money(reversed?0:b.fee)),
      note(t('Partner share ','பங்காளிப் பங்கு ')+money(reversed?0:b.amount-b.fee)+t(' · Earned after completion ',' · நிறைவுக்குப் பின் ')+money(b.earned)));
  }
  const action=(label,op)=>{
    const button=el('button',{type:'button',class:'btn btn--ghost'},label);
    button.onclick=async()=>{
      if(op==='refund'&&!confirm(t('Refund the full test amount? ','முழுச் சோதனைத் தொகையைத் திருப்பவா? ')+money(b.amount)))return;
      const buttons=panel.querySelectorAll('button');
      buttons.forEach(x=>x.disabled=true);
      message.textContent=t('Checking Razorpay…','சரிபார்க்கிறோம்…');
      try{
        const {data,error}=await db.functions.invoke('booking-payment',{body:{action:op,bid:b.id}});
        if(error||!data){
          if(error?.context?.status===503)message.textContent=t('Test checkout awaits configuration by M2P Nexus.','சோதனை கட்டண அமைப்பு நிலுவை.');
          else message.textContent=t('Unable to verify. Check status before retrying.','மீண்டும் முயலும் முன் நிலையைச் சரிபார்க்கவும்.');
          return;
        }
        if(data.checkout&&op==='checkout'){
          const link=new URL(data.checkout);
          if(link.protocol!=='https:'||!['rzp.io','rzp.link','razorpay.com'].includes(link.hostname))throw Error();
          location.assign(link.href);
          return;
        }
        message.textContent=states()[data.state]||'';
        await refresh();
      }catch{message.textContent=t('Reconnect and check the payment status.','கட்டண நிலையை மீண்டும் சரிபார்க்கவும்.');}
      finally{buttons.forEach(x=>x.disabled=false);}
    };
    panel.append(button);
  };
  if(buyer&&['quoted','checkout'].includes(b.state)){
    panel.append(note(t('Cancelling or changing the visit voids this quote. Paid cancellations require a full refund. Return here after checkout and check status.','மாற்றம் அல்லது ரத்து செய்தால் முழுத் தொகையும் திருப்பப்படும். கட்டணத்திற்குப் பின் இங்கே நிலையைப் பார்க்கவும்.')));
    if(Date.parse(b.visit_at)>Date.now()+960000)action(t('Pay with Razorpay · Test','சோதனைக் கட்டணம்'),'checkout');
    else panel.append(note(t('Too close to the visit for a new checkout.','புதிய கட்டணத்திற்கு நேரம் போதவில்லை.')));
  }
  if(!preview&&(admin||buyer)&&['checkout','cancel_pending','refunding','refund_due'].includes(b.state))
    action(t('Check payment status','கட்டண நிலை'),'sync');
  if(b.state==='paid')panel.append(note(t('Changing or cancelling this visit requires a full refund.','மாற்றம் அல்லது ரத்து செய்தால் முழுத் தொகையும் திருப்ப வேண்டும்.')));
  if(b.state==='refund_due'&&b.refund_id)panel.append(note(t('Refund needs review by M2P Nexus.','பணத்தைத் திருப்ப M2P Nexus ஆய்வு தேவை.')));
  if(!preview&&admin&&b.state==='refund_due'&&!b.refund_id)action(t('Process full test refund','முழுத் தொகை திருப்பு'),'refund');
  if((admin||buyer)&&b.paid_at){
    panel.append(el('button',{class:'chip',type:'button',on:{click:()=>invoice(r,b,false)}},t('Download test invoice','சோதனை ரசீது')));
    if(b.refunded_at)panel.append(el('button',{class:'chip',type:'button',on:{click:()=>invoice(r,b,true)}},t('Download credit note','திருப்பிய ரசீது')));
  }
  panel.append(message);
  return panel;
}
