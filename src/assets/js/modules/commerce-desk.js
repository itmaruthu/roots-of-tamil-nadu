import {el,t} from './dom.js';
import {bookingPanel,money,time,states} from './bookings.js';
import {totals,visitMonth,examples} from './commerce.js';

const note=text=>el('p',{class:'note'},text);
const sample=examples();
const priority=['refund_due','cancel_pending','refunding','checkout','quoted','paid','refunded','cancelled'];
export const bookingFilters=()=>({refunds:t('Open refunds','நிலுவை திருப்பங்கள்'),...states()});

export function commerceDesk({model,db,refresh,open,match,stage,preview,month}){
  const hosts=new Map(model.hosts.map(h=>[h.user_id,h]));
  const ledger=model.requests.filter(r=>r.booking?.id).map(r=>{
    const partnerId=r.researcher||r.host_id;
    const host=hosts.get(partnerId);
    return {...r,partnerId,partner:host?.display_name||host?.email||partnerId,
      email:host?.email,completed:model.tracking[r.id]?.visit_state==='completed'};
  });
  const box=el('section',{class:'commerce'});
  const data=preview?sample:ledger;
  const months=[...new Set(data.map(r=>visitMonth(r.booking.visit_at)))].sort().reverse();
  const selected=month.value;
  month.replaceChildren(el('option',{value:''},t('All visit months','அனைத்து மாதங்கள்')),
    ...months.map(m=>el('option',{value:m},m)));
  if(months.includes(selected))month.value=selected;
  if(!preview&&model.requests.some(r=>r.booking?.unavailable)){
    box.append(note(t('Booking data unavailable. Refresh before reviewing totals.','முன்பதிவு விவரம் கிடைக்கவில்லை. புதுப்பிக்கவும்.')));
    return box;
  }
  const rows=data.filter(r=>{
    const b=r.booking;
    return (!month.value||visitMonth(b.visit_at)===month.value)&&
      (!stage||stage===b.state||(stage==='refunds'&&['refund_due','refunding'].includes(b.state)))&&
      match(r.id,r.district,r.village,r.family,r.partner,r.email,b.id,b.payment_id,b.refund_id);
  }).sort((a,b)=>priority.indexOf(a.booking.state)-priority.indexOf(b.booking.state));
  box.append(el('strong',{class:'commerce-mode',role:'status'},preview?
    t('Fictional examples · Changes disappear on reload','மாதிரித் தரவு · மீளேற்றினால் மாற்றங்கள் அழியும்'):
    t('Supabase test bookings · No real charges or payouts','சோதனை முன்பதிவுகள் · பணப் பரிமாற்றம் இல்லை')));
  if(!rows.length){
    box.append(note(data.length?t('No bookings match these filters.','பொருத்தமான முன்பதிவு இல்லை.'):
      t('No bookings yet. Quote a confirmed visit in Requests or choose fictional examples above.','முன்பதிவு இல்லை. கோரிக்கையில் விலை அனுப்பவும் அல்லது மாதிரியைத் தேர்ந்தெடுக்கவும்.')));
    return box;
  }
  const sum=totals(rows);
  const metrics=[
    [t('Payments received','வரவு'),sum.gross],
    [t('Refunded','திருப்பியது'),sum.refunded],
    [t('Refunds outstanding','திருப்ப வேண்டியது'),sum.outstanding],
    [t('After all refunds','திருப்பங்கள் கழித்து'),sum.gross-sum.refunded-sum.outstanding],
    [t('M2P Nexus earned','M2P Nexus வருவாய்'),sum.commission],
    [t('Partners earned','பங்காளிகள் வருவாய்'),sum.earned]
  ];
  box.append(el('h3',{},t('Revenue overview','வருவாய் விவரம்')+' · '+rows.length+t(' bookings',' முன்பதிவுகள்')),
    note(t('Totals follow the filters and original visit month (IST). Earnings count completed, paid visits only.','வடிகட்டிய பயண மாதத்திற்கான மொத்தம். கட்டணம் பெற்ற முடிந்த பயணங்களுக்கு மட்டும் வருவாய்.')),
    el('div',{class:'commerce-grid'},metrics.map(([label,value])=>el('div',{},label,el('strong',{},money(value))))));
  const partners=new Map();
  for(const row of rows){
    if(!partners.has(row.partnerId))partners.set(row.partnerId,[]);
    partners.get(row.partnerId).push(row);
  }
  box.append(el('h3',{},t('Partner commissions','பங்காளி கமிஷன்')));
  for(const group of partners.values()){
    const a=totals(group);
    box.append(el('div',{class:'commission-line'},el('b',{},group[0].partner),
      el('span',{},t('Platform ','தளம் ')+money(a.commission)),
      el('span',{},t('Earned ','வருவாய் ')+money(a.earned)),
      el('span',{},t('Awaiting completion ','முடிக்க வேண்டியது ')+money(a.upcoming))));
  }
  box.append(el('h3',{},t('Bookings · Refunds first','முன்பதிவுகள் · திருப்பங்கள் முதலில்')));
  const list=el('div',{class:'case-desk'});
  for(const r of rows){
    const b=r.booking;
    const card=el('article',{class:'panel'},el('h4',{},r.partner+' · '+r.district),
      note(b.id),r.completed?note(t('Visit completed','பயணம் முடிந்தது')):null);
    for(const [label,value] of [[t('Paid','கட்டணம்'),b.paid_at],[t('Cancelled','ரத்து'),b.cancelled_at],[t('Refunded','திருப்பியது'),b.refunded_at]])
      if(value)card.append(note(label+' · '+time(value)));
    if(b.payment_id||b.refund_id)card.append(note([b.payment_id,b.refund_id].filter(Boolean).join(' · ')));
    card.append(bookingPanel(r,{role:'admin',db:preview?null:db,refresh,preview}));
    const action=(label,click)=>card.append(el('button',{type:'button',class:'btn',on:{click}},label));
    if(!preview)action(t('Open request','கோரிக்கையைத் திற'),()=>open(r.id));
    else if(['refund_due','refunding'].includes(b.state)){
      const start=b.state==='refund_due';
      action(start?t('Simulate refund','திருப்பத்தைச் சோதிக்க'):t('Simulate confirmation','உறுதியைச் சோதிக்க'),()=>{
        if(start)Object.assign(b,{state:'refunding',refund_id:'DEMO-RF-'+b.id});
        else Object.assign(b,{state:'refunded',refunded_at:new Date().toISOString()});
        refresh();
      });
    }
    list.append(card);
  }
  box.append(list);
  return box;
}
