import {indiaTime,slotLabel} from './calendar.js';
import {el,t} from './dom.js';

export const rupees = value => '₹'+Number(value).toLocaleString('en-IN');
const ist = date => new Date(date.getTime()+19800000).toISOString().slice(0,16);
export function visitControls(visit,host,button,commit,calendar) {
  const state = visit?.state || 'accepted';
  const label = {
    accepted:t('Waiting for a time','நேரம் காத்திருக்கிறது'),proposed:t('Time proposed','பரிந்துரைத்த நேரம்'),
    change:t('New time requested','புதிய நேரம் தேவை'),confirmed:t('Scheduled','உறுதியான நேரம்'),
    visited:t('Awaiting traveller confirmation','பயணியின் உறுதி தேவை'),completed:t('Visit completed','பயணம் முடிந்தது'),
    cancelled:t('Visit cancelled','பயணம் ரத்தானது')
  };
  const box=el('div',{class:'visit-flow','data-visit':state},el('strong',{},label[state]));
  const add=(name,fn,secondary=false)=>box.append(button(name,fn,secondary));
  const action=(name,next,secondary)=>add(name,()=>commit({state:next}),secondary);
  const date=visit && new Date(visit.visit_at);
  if(date) box.append(el('time',{datetime:visit.visit_at},date.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})+' IST'));
  if(state==='completed') {
    if(visit.local_inr!=null) box.append(el('span',{},t('Reported local spending · ','உள்ளூர் செலவு · ')+rupees(visit.local_inr)));
    return box;
  }
  if(host && ['accepted','change','proposed','confirmed'].includes(state)) {
    const when=calendar?el('select',{required:true},
      el('option',{value:''},t('Select an open session','காலி நேரம் தேர்வு')),
      ...calendar.times.map(s=>el('option',{value:indiaTime(s.starts_at),selected:s.id===calendar.selected},
        slotLabel(s)+(s.id===calendar.selected?t(' · Requested',' · கோரியது'):'')))):el('input',{type:'datetime-local',required:true,min:ist(new Date())});
    const edit=el('details',{open:state==='accepted'||state==='change'},el('summary',{},t('Propose a visit','நேரத்தைப் பரிந்துரைக்கவும்')),
      el('label',{class:'field'},t('Date and time in India · IST','இந்திய தேதி மற்றும் நேரம்'),when),
      el('small',{},t('Choose a future time within a year. Changes require fresh confirmation.','ஓராண்டுக்குள் நேரத்தைத் தேர்ந்தெடுக்கவும். மாற்றத்திற்கு மீண்டும் உறுதி தேவை.')),
      button(t('Send time','நேரத்தை அனுப்பு'),()=>{
        when.min=ist(new Date(Date.now()+60000));
        if (!when.reportValidity()) return;
        return commit({visit_at:new Date(when.value+'+05:30').toISOString(),...(visit?{state:'proposed'}:{})});
      }));
    box.append(calendar&&!calendar.times.length?el('p',{},t('No alternative sessions for this group. Check your calendar.','குழுவுக்கு மாற்று நேரம் இல்லை. நாட்காட்டியைப் பார்க்கவும்.')):edit);
  }
  if (!host && state==='proposed' && date>Date.now()) action(t('Confirm time','நேரத்தை உறுதிசெய்'),'confirmed');
  if(host && state==='confirmed') {
    if (date<=Date.now()) action(t('We met · request confirmation','சந்தித்தோம் · உறுதி கேள்'),'visited');
    else box.append(el('small',{},t('Confirm after the visit starts.','சந்திப்புக்குப் பின் உறுதிசெய்யவும்.')));
  }
  if (!host && state==='visited') {
    const spend=el('input',{type:'number',min:0,max:1000000,step:1,inputmode:'numeric'});
    box.append(el('label',{class:'field'},t('Local purchases · ₹ (optional)','உள்ளூர் செலவு · ₹ (விருப்பம்)'),spend),
      el('small',{},t('Include only local food, crafts, guides and transport for this visit. Your host sees this amount. Public totals require five accounts in a district month. Leave blank for privacy. Final once submitted.',
        'உணவு, கைவினை, வழிகாட்டி, போக்குவரத்து செலவு மட்டும். நண்பருக்குத் தெரியும். மாவட்ட மாத மொத்தத்திற்கு ஐந்து கணக்குகள் தேவை. வேண்டாவிட்டால் காலியாக விடுங்கள். பின்னர் மாற்ற முடியாது.')));
    add(t('Confirm completed visit','பயண நிறைவை உறுதிசெய்'),()=>{
      if(spend.reportValidity()) return commit({state:'completed',local_inr:spend.value===''?null:spend.valueAsNumber});
    });
  }
  if(!host && ['proposed','confirmed','visited'].includes(state)) action(t('Request another time','வேறு நேரம் கேள்'),'change',true);
  if(['proposed','confirmed','change'].includes(state)) box.append(el('details',{},el('summary',{},t('Cancel visit','பயணத்தை ரத்து செய்')),
    button(t('Confirm cancellation','ரத்தை உறுதிசெய்'),()=>commit({state:'cancelled'}),true)));
  return box;
}
