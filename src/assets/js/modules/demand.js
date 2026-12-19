import {el,t} from './dom.js';

export function summary(rows) {
  const total=k=>rows.reduce((n,r)=>n+(r[k]||0),0);
  const accepted=total('accepted'), pending=total('pending');
  return {accepted,pending,available:total('available_hosts'),
    rate:accepted+pending ? Math.round(100*accepted/(accepted+pending))+'%' : '—',
    gaps:rows.filter(r=>r.pending && !r.available_hosts).sort((a,b)=>b.pending-a.pending)};
}

const inr = value => '₹'+Number(value).toLocaleString('en-IN');
let selected='',filter='active';
export function renderDemand(data,rows,name) {
  const {pending,accepted,rate,gaps,available}=summary(rows);
  const tile=(id,label,n)=>el('div',{},el('strong',{'data-metric':id},String(n)),el('span',{},label));
  const list=el('ul',{class:'district-board'});
  const options=el('select',{'aria-label':t('District','மாவட்டம்')},
    el('option',{value:''},t('All districts','அனைத்து மாவட்டங்கள்')),
    ...rows.map(r=>el('option',{value:r.district},name(r.district))));
  const view=el('select',{'aria-label':t('View','பார்வை')},
    el('option',{value:'active'},t('Active districts','செயலில் உள்ளவை')),
    el('option',{value:'gap'},t('Needs host coverage','நண்பர்கள் தேவை')),
    el('option',{value:'all'},t('All districts','அனைத்து மாவட்டங்கள்')));
  options.value=selected;view.value=filter;
  const impact=el('div',{class:'visit-impact'});
  function draw() {
    const visible=rows.filter(r=>selected?r.district===selected:filter==='all'||(filter==='gap'?gaps.includes(r):r.pending+r.accepted+r.available_hosts>0))
      .sort((a,b)=>b.pending-a.pending||b.accepted-a.accepted);
    const sum=key=>visible.reduce((n,row)=>n+Number(row[key]||0),0);
    impact.replaceChildren(
      tile('scheduled',t('Scheduled','உறுதியானவை'),sum('scheduled')),
      tile('completed',t('Completed visits','முடிந்த பயணங்கள்'),sum('completed')),
      tile('spend',t('Published local spend','உள்ளூர் செலவு'),sum('spend_reports')?inr(sum('local_inr')):'—'),
      tile('reports',t('Published reports','செலவு விவரங்கள்'),sum('spend_reports')));
    list.replaceChildren(...visible.map(r=>el('li',{'data-area':r.district},
      el('b',{},name(r.district)),
      el('span',{},t(`${r.pending} pending · ${r.accepted} replies or earlier matches`,`காத்திருப்பு ${r.pending} · பதில் ${r.accepted}`)),
      el('progress',{max:r.pending+r.accepted||1,value:r.accepted,'aria-label':t('Resolved share','பதில் விகிதம்')}),
      el('small',{},t(`${r.available_hosts} hosts available`,`தயார் நிலையில் ${r.available_hosts} பேர்`)))));
    if (!visible.length) list.append(el('li',{},t('No matching districts yet.','பொருந்தும் மாவட்டங்கள் இல்லை.')));
  }
  options.onchange=()=>{selected=options.value;draw();};
  view.onchange=()=>{filter=view.value;selected=options.value='';draw();};
  draw();
  data.replaceChildren(el('div',{class:'demand-grid'},
    tile('pending',t('Pending','காத்திருப்பு'),pending),tile('accepted',t('Replies & earlier matches','பதில்களும் பழைய இணைப்புகளும்'),accepted),
    tile('rate',t('Resolved share','பதில் விகிதம்'),rate),tile('hosts',t('Available hosts','தயார் நிலையில்'),available),
    tile('gaps',t('Districts needing hosts','நண்பர்கள் தேவை'),gaps.length)),
    el('p',{class:'coverage-tip'},gaps.length?t('Review host availability first in ','முதலில் நண்பர்களைச் சரிபார்க்கவும் · ')+name(gaps[0].district)+
      t(' · pending visits and no available hosts.',' · கோரிக்கைகள் உள்ளன. நண்பர்கள் இல்லை.'):
      t('No pending district currently lacks host coverage.','காத்திருப்பில் உள்ள மாவட்டங்களில் நண்பர் பற்றாக்குறை இல்லை.')),
    el('div',{class:'district-tools'},options,view),impact,
    el('p',{class:'note'},t('Selected districts · Both sides confirm completion. Optional, unverified spend is published manually after month end for groups of 5+ traveller accounts per district. A dash means no published data.',
      'தேர்ந்தெடுத்த மாவட்டங்கள் · இருவரும் உறுதிசெய்த பயணங்கள். மாதம் முடிந்தபின் மாவட்டத்தில் குறைந்தது 5 கணக்குகள் பகிர்ந்தால் மட்டுமே செலவு வெளியாகும். சரிபார்க்கப்படவில்லை.')),list,
    el('p',{class:'note'},t('Online requests only. Pending includes research and review. Totals include earlier host matches and replies sent by M2P Nexus. Sample and local figures below are separate.',
      'இணையக் கோரிக்கைகள் மட்டும். முந்தைய இணைப்புகளும் அனுப்பிய பதில்களும் மொத்தத்தில் சேரும். கீழே தனி மாதிரிகள்.')));
}
