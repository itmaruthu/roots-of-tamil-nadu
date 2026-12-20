import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {handle} from '../supabase/functions/booking-payment/handler.js';
const bid='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const env=k=>({RAZORPAY_TEST_KEY_ID:'rzp_test_fixture',SUPABASE_URL:'https://example.invalid'}[k]||'fixture');
const request=(action,headers={authorization:'Bearer fixture'},body=JSON.stringify({bid,action}))=>new Request('https://example.invalid',{method:'POST',headers,body});
test('reject missing auth, live keys and invalid webhook signatures',async()=>{
  assert.equal((await handle(request('sync',{}),env)).status,401);
  assert.equal((await handle(request('sync'),()=> 'rzp_live_fixture')).status,503);
  assert.equal((await handle(request('',{'x-razorpay-signature':'0'.repeat(64)}),env)).status,401);
});
function fixture(state='checkout'){
  const b={state,amount:125000,visit_at:new Date(Date.now()+172800000).toISOString()};
  const link={id:'plink_fixture',reference_id:bid,status:'created',currency:'INR',amount:b.amount,short_url:'https://rzp.io/i/fixture'};
  const calls=[];
  async function send(url,opts){
    const body=opts.body&&JSON.parse(opts.body);
    if(url.endsWith('/user'))return Response.json({id:bid});
    if(url.endsWith('booking_gateway')){
      calls.push(body.op);
      if(body.op==='bind')b.link_id=body.external_id;
      if(body.op==='captured')b.state='paid';
      if(body.op==='closed')b.state='cancelled';
      if(body.op==='processed')b.state='refunded';
      return Response.json(b);
    }
    if(url.includes('?reference_id='))return Response.json({payment_links:[]});
    if(url.endsWith('payment_links/')){
      assert.equal(body.amount,b.amount);
      assert.equal(body.reference_id,bid);
      assert.equal(body.accept_partial,false);
    }
    if(url.endsWith('/cancel'))return Response.json({...link,status:'cancelled'});
    if(url.endsWith('/payments/pay_fixture'))return Response.json({id:'pay_fixture',order_id:'order_fixture',amount:b.amount,captured:true,status:'captured',currency:'INR'});
    if(url.endsWith('/refund')){
      assert.equal(opts.headers['X-Refund-Idempotency'],bid);
      assert.equal(body.amount,b.amount);
      return Response.json({id:'rfnd_fixture',amount:b.amount,currency:'INR',payment_id:b.payment_id,status:'processed'});
    }
    return Response.json(link);
  }
  return {b,link,calls,run:req=>handle(req,env,send)};
}
test('bind hosted link and reject mismatched captures before signed webhook verification',async()=>{
 const {run,b,link,calls}=fixture();
 assert.equal((await (await run(request('checkout'))).json()).checkout,link.short_url);
 Object.assign(link,{status:'paid',payments:[{amount:b.amount,status:'captured',payment_id:'pay_fixture'}],amount_paid:b.amount,order_id:'wrong'});
 assert.equal((await run(request('sync'))).status,409);
 assert.ok(!calls.includes('captured'));
 link.order_id='order_fixture';
 const raw=JSON.stringify({payload:{payment_link:{entity:{reference_id:bid}}}});
 const signature=createHmac('sha256','fixture').update(raw).digest('hex');
 assert.equal((await (await run(request('',{'x-razorpay-signature':signature},raw))).json()).state,'paid');
});
test('close unpaid checkout and verify full refund with stable idempotency key',async()=>{
 const x=fixture('cancel_pending');
 x.b.link_id=x.link.id;
 assert.equal((await (await x.run(request('sync'))).json()).state,'cancelled');
 const y=fixture('refund_due');
 y.b.payment_id='pay_fixture';
 assert.equal((await (await y.run(request('refund'))).json()).state,'refunded');
});
