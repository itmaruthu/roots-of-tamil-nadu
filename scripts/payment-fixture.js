// Synthetic data only. This module has no Supabase client or payment credentials.
import {bookingPanel} from '../src/assets/js/modules/bookings.js';
import {el} from '../src/assets/js/modules/dom.js';
const flow=document.querySelector('#flow');
document.querySelector('#reset').onclick=()=>location.reload();
const r={id:'demo',district:'Madurai',booking:{expected:125000}};
const b=r.booking;
const button=(label,click)=>el('button',{type:'button',on:{click}},label);
function perform(_,args){
 Object.assign(b,{id:'LOCAL-DEMO',amount:args.total_paise,state:'quoted',visit_at:new Date(Date.now()+172800000).toISOString()});
 b.rate_bps=args.commission_bps;
 b.fee=Math.round(b.amount*b.rate_bps/10000);
 b.earned=0;
 render();
}
function checkout(){
 return new Promise(resolve=>{
  const dialog=el('dialog',{'aria-label':'Simulated checkout'},
   el('strong',{},'Simulated checkout · ₹1,250'),
   el('p',{},'No card details required.'),
   button('Simulate success',()=>dialog.close('paid')),
   button('Simulate decline',()=>dialog.close('declined')));
  dialog.onclose=()=>{
   dialog.remove();
   if(dialog.returnValue==='paid'){
    Object.assign(b,{state:'paid',payment_id:'LOCAL-PAYMENT',paid_at:new Date().toISOString()});
   }else Object.assign(b,{state:'quoted',declined:true});
   resolve({data:{state:b.state}});
  };
  document.body.append(dialog);
  dialog.showModal();
 });
}
const db={functions:{async invoke(_,{body}){
 if(body.action==='checkout')return checkout();
 if(body.action==='refund'&&b.state==='refund_due'){
  Object.assign(b,{state:'refunded',refund_id:'LOCAL-REFUND',refunded_at:new Date().toISOString()});
 }
 return {data:{state:b.state}};
}}};
function render(){
 flow.replaceChildren();
 const panel=role=>{
  // Mirror the buyer's restricted view from booking_read.
  const row=role==='buyer'?{...r,booking:{...b,fee:null}}:r;
  const view=bookingPanel(row,{db,role,perform,refresh:render});
  flow.append(el('h2',{},({buyer:'Traveller',admin:'M2P Nexus admin',partner:'Partner'})[role]),view);
  if(role==='buyer'&&b.state==='quoted'){
   view.querySelector('.btn').textContent='Try simulated checkout';
   if(b.declined)view.append(el('p',{},'Payment declined. Your quote is still open. Try again.'));
  }
 };
 if(!b.id){
  panel('admin');
  flow.querySelector('details').open=true;
  const rate=flow.querySelector('input:last-of-type:not([readonly])');
  rate.value='12.5';
  rate.dispatchEvent(new Event('input',{bubbles:true}));
  return;
 }
 panel('buyer');
 if(['quoted','paid'].includes(b.state)&&!b.earned&&!b.completed){
  flow.append(button('Cancel visit',()=>{b.state=b.state==='paid'?'refund_due':'cancelled';render();}));
  if(b.state==='paid')flow.append(button('Complete visit',()=>{b.earned=b.amount-b.fee;b.completed=true;render();}));
 }
 if(b.state==='refund_due')panel('admin');
 panel('partner');
 if(b.completed)flow.append(el('p',{},'Visit complete · Earnings recorded in this simulation only.'));
}
render();
