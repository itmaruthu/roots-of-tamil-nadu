import { $,el,t } from './dom.js';

// Only ask for records for tickets in the current inbox. The database authorizes
// each ticket independently. A question prefix alone never confers privileges.
export async function loadServices(db,rows) {
  const candidates=rows.filter(r=>r.question?.startsWith('Family service ·'));
  if(!candidates.length)return;
  const {data}=await db.rpc('family_records',{tickets:candidates.map(r=>r.id)}).throwOnError();
  for(const r of candidates) r.premium=data[r.id]||null;
}

const field=(label,input)=>el('label',{class:'field'},label,input);
const note=text=>el('p',{class:'note'},text);
const option=(value,label)=>el('option',{value},label);
const check=(name,label)=>el('label',{class:'service-check'},el('input',{type:'checkbox',name,required:true}),label);
const area=(name,max,placeholder='')=>el('textarea',{name,rows:3,minlength:5,maxlength:max,required:true,placeholder});
const count=(name,max)=>el('select',{name},...Array.from({length:max},(_,i)=>option(String(i+1),String(i+1))));
const outcomes=()=>({supported:t('Village match supported','ஆதாரமுள்ள ஊர் பொருத்தம்'),possible:t('Possible match','சாத்தியமான பொருத்தம்'),unresolved:t('Unresolved','உறுதியாகவில்லை')});

export function intake(db,refresh) {
  const services = [...document.querySelectorAll('.service-options [data-package]')];
  const kind = el('select', {name:'kind'}, ...services.map(link =>
    option(link.dataset.package, link.dataset.label)));
  const region=$('#village-area').cloneNode(true);
  region.removeAttribute('id');
  region.name='region';
  region.required=true;
  region.options[0].text=t('Choose district','மாவட்டம் தேர்வு');
  region.value='';
  const hint=el('input',{name:'place_hint',minlength:2,maxlength:80,required:true,placeholder:t('e.g. near Karaikudi','எ.கா. காரைக்குடி அருகில்')});
  const month=el('input',{name:'travel_month',type:'month',required:true,pattern:'[0-9]{4}-[0-9]{2}',placeholder:'YYYY-MM',
    min:new Date(Date.now()+19800000).toISOString().slice(0,7)});
  const travel=el('fieldset',{class:'service-fields'},el('legend',{},t('Preferred visit','விருப்பப் பயணம்')),
    field(t('Month','மாதம்'),month),field(t('Days','நாட்கள்'),count('trip_days',7)),field(t('Guests','பயணிகள்'),count('guests',20)));
  const feedback = el('p',{role:'status',tabindex:'-1'});
  const copy = el('button',{type:'button',class:'chip'},t('Use my planned village','என் திட்டத்திலுள்ள ஊரைச் சேர்க்கவும்'));
  const noteCopy = el('button',{type:'button',class:'chip'},t('Use my landmark note','என் குறிப்பைச் சேர்க்கவும்'));
  const fromArea = () => !$('#area-selection').hidden;
  const updateCopy = () => {
    const district = fromArea() ? $('#village-area').value : $('#r-district').value;
    copy.hidden = !district || Boolean(region.value || hint.value.trim());
    copy.textContent = fromArea() ? t('Use my selected town','தேர்ந்தெடுத்த ஊரைச் சேர்க்கவும்') : t('Use my planned village','என் திட்டத்திலுள்ள ஊரைச் சேர்க்கவும்');
    noteCopy.hidden = !$('#clue-note').value.trim() || Boolean(clues.value.trim());
  };
  copy.onclick = () => {
    region.value = fromArea() ? $('#village-area').value : $('#r-district').value;
    hint.value = fromArea() ? $('#village-near').value.trim() : $('#r-village').value.slice(0,80);
    hint.setCustomValidity('');
    updateCopy();
    hint.focus();
  };
  const change = () => {
    travel.hidden = travel.disabled = kind.value !== 'assisted';
    updateCopy();
  };
  kind.onchange = change;
  const clues = area('clues',240,t('Paati remembers walking past a pond on the way to school.','பள்ளிக்குச் செல்லும் வழியில் ஒரு குளம் இருந்ததாகப் பாட்டி சொன்னார்.'));
  const goal = area('goal',160,t('Is there a school near that pond?','அந்தக் குளத்திற்கு அருகில் பள்ளி உள்ளதா?'));
  change();
  noteCopy.onclick = () => {
    clues.value = $('#clue-note').value.trim();
    clues.setCustomValidity('');
    updateCopy();
    clues.focus();
  };
  for (const input of [hint, clues, goal]) {
    input.addEventListener('input', () => input.setCustomValidity(''));
  }
  const send=el('button',{class:'btn',type:'submit'},t('Send research enquiry','ஆய்வுக் கோரிக்கை அனுப்பு'));
  const form=el('form',{class:'service-form',autocomplete:'off'},
    field(t('Service','சேவை'),kind),
    note(t('Enquiring is free. Agree the fee with M2P Nexus before research begins.','விசாரணை இலவசம். ஆய்வுக்கு முன் M2P Nexus உடன் கட்டணத்தை உறுதிப்படுத்துங்கள்.')),
    el('h3',{},t('Where should we look?','எங்கு தேட வேண்டும்?')),copy,
    field(t('Likely district','மாவட்டம்'),region),field(t('Village or nearest known town','ஊர் அல்லது அருகிலுள்ள நகரம்'),hint),
    el('h3',{},t('Your family’s clues','குடும்ப நினைவுகள்')),
    note(t('Describe public places only. Leave out names of living people, contact details, home addresses and ID numbers.','பொது இடங்களை மட்டும் குறிப்பிடுங்கள். உயிருடன் உள்ளவர்களின் பெயர், தொடர்பு விவரங்கள், வீட்டு முகவரி, அடையாள எண்கள் வேண்டாம்.')),
    noteCopy,field(t('What do you remember?','நினைவில் உள்ளது என்ன?'),clues),
    field(t('What question should the researcher answer?','ஊர் நண்பர் எந்தக் கேள்விக்கு விடை தேட வேண்டும்?'),goal),
    travel,
    check('consent',t('I agree to share these clues and visit preferences with M2P Nexus and the assigned local researcher.','M2P Nexus மற்றும் நியமித்த ஊர் நண்பருடன் விவரங்களைப் பகிர ஒப்புக்கொள்கிறேன்.')),send,feedback);
  form.addEventListener('input', updateCopy);
  kind.addEventListener('change', () => { form.elements.consent.checked = false; });
  form.addEventListener('focusin', updateCopy);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(send.disabled)return;
    for (const input of [hint, clues, goal]) {
      const valid = input.value.trim().length >= input.minLength;
      input.setCustomValidity(valid ? '' : t(
        'Enter at least '+input.minLength+' characters without surrounding spaces.',
        'குறைந்தது '+input.minLength+' எழுத்துகளை உள்ளிடுங்கள்.'));
      if (!input.reportValidity()) return;
    }
    const values=Object.fromEntries(new FormData(form));
    send.disabled=true;
    feedback.textContent=t('Sending…','அனுப்புகிறோம்…');
    try {
      const {data}=await db.rpc('family_intake',{...values,consent:values.consent==='on',
        travel_month:values.travel_month?values.travel_month+'-01':null,
        trip_days:Number(values.trip_days||1),guests:Number(values.guests||1)}).throwOnError();
      if(!data){feedback.textContent=t('Check your clues, district and dates.','விவரங்களையும் தேதிகளையும் சரிபார்க்கவும்.');return;}
      if(!form.isConnected)return;
      delete $('#service-start').dataset.choice;
      form.reset();
      change();
      feedback.replaceChildren(el('a',{href:'#request-data'},t('M2P Nexus received your enquiry. Track its progress →','கோரிக்கை பெறப்பட்டது →')));
      refresh();
    } catch(error) {
      feedback.textContent=error.code==='23505'?t('A request for this place is pending. Check your requests below.','இந்த ஊருக்கான கோரிக்கை ஏற்கனவே உள்ளது.'):
        t('Unable to confirm. Check your requests before retrying.','மீண்டும் அனுப்பும் முன் கோரிக்கைகளைப் பார்க்கவும்.');
    } finally {
      send.disabled=false;
      if (form.isConnected) (feedback.querySelector('a') || feedback).focus();
    }
  };
  const details = el('details',{class:'service-intake'},el('summary',{},t('Start a private research enquiry','தனிப்பட்ட ஆய்வுக் கோரிக்கை')),form);
  details.open = location.hash === '#research-enquiry';
  details.addEventListener('toggle',updateCopy);
  return details;
}

export function evidenceForm(r,button,submit,review=false) {
  const assisted=review&&r.premium.service==='assisted';
  const form=el('form',{class:'service-form',autocomplete:'off'},
    el('h4',{},review?t('Prepare the family’s report','குடும்ப அறிக்கை'):t('Field notes for M2P Nexus only','M2P Nexus குழுவுக்கான குறிப்புகள்')),
    note(review?t('Write a separate family summary. Remove private contacts, home addresses and internal notes.','தனிப்பட்ட தகவல்கள் இல்லாமல் குடும்பத்திற்கான சுருக்கம் எழுதுங்கள்.'):
      t('Use public evidence. Do not include personal contact details.','பொது ஆதாரங்களைப் பயன்படுத்தவும். தனிப்பட்ட விவரங்கள் வேண்டாம்.')),
    review&&field(t('Village identification','ஊர் அடையாளம்'),el('select',{name:'outcome',required:true},option('',t('Select conclusion','முடிவு தேர்வு')),...Object.entries(outcomes()).map(([v,label])=>option(v,label)))),
    field(t('Findings','கண்டறிந்தவை'),area('finding',400)),
    field(t('Source, method and date checked','ஆதாரம், முறை, தேதி'),area('source',400,t('Public register, map or site visit and date','பொதுப் பதிவு, வரைபடம் அல்லது நேரடி ஆய்வு மற்றும் தேதி'))),
    field(t('Uncertainty or conflicting clues','உறுதியாகாத தகவல்'),area('uncertain',400)),
    review&&field(t('Recommended next step','அடுத்த படி'),area('next',250)),
    assisted&&note(t('Plan one day at a time. Include meeting points, rest breaks and what needs permission.','ஒவ்வொரு நாளுக்கும் சந்திப்பு இடம், ஓய்வு, அனுமதி விவரம் எழுதுங்கள்.')),
    ...(assisted?Array.from({length:r.days},(_,i)=>field(t('Day ','நாள் ')+(i+1),area('day',120))):[]),
    review&&check('checked',t('I reviewed the sources, uncertainties and privacy of this report.','ஆதாரங்கள், சந்தேகங்கள் மற்றும் தனியுரிமையைச் சரிபார்த்தேன்.')));
  const status=el('p',{role:'status'});
  const send=button(review?t('Release reviewed report','அறிக்கை அனுப்பு'):t('Submit evidence for review','ஆதாரங்களை அனுப்பு'),async()=>{
    if(!form.reportValidity())return;
    const data=new FormData(form);
    const payload=Object.fromEntries(data);
    delete payload.day;
    if(review){payload.checked=data.has('checked');payload.journey=data.getAll('day');}
    const body=JSON.stringify(payload);
    if(body.length>2400||[...form.querySelectorAll('textarea')].some(input=>input.value.trim().length<5)){
      status.textContent=t('Use at least five characters per note. Shorten the report if it exceeds 2,400 characters.','ஒவ்வொரு குறிப்பிலும் குறைந்தது ஐந்து எழுத்துகள் தேவை.');return;
    }
    status.textContent='';
    await submit(body);
  });
  form.onsubmit=e=>e.preventDefault();
  form.append(send,status);
  return form;
}

export function villageReport(r,download=true) {
  const {report,reviewed_at}=r.premium;
  const date=new Date(reviewed_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium'});
  const title=t('Village report','ஊர் அறிக்கை')+' · '+r.village+' · '+r.district;
  const sections=[
    [t('Reviewed by M2P Nexus','M2P Nexus ஆய்வு'),date],
    [t('Conclusion','முடிவு'),outcomes()[report.outcome]],
    [t('Findings','கண்டறிந்தவை'),report.finding],
    [t('Sources checked','ஆதாரங்கள்'),report.source],
    [t('Still uncertain','உறுதியாகாதவை'),report.uncertain],
    [t('Next step','அடுத்த படி'),report.next],
    ...report.journey.map((text,i)=>[t('Day ','நாள் ')+(i+1),text])
  ];
  const disclaimer=t('Village evidence cannot establish lineage. Visit dates and access require separate confirmation.','ஊர் பொருத்தம் வம்சாவளிக்கான சான்றல்ல. பயணத்திற்கு தனி உறுதி தேவை.');
  const save=el('button',{type:'button',class:'btn btn--ghost'},t('Download private report (.txt)','தனிப்பட்ட அறிக்கை பதிவிறக்கம்'));
  save.onclick=()=>{
    const text=[title,...sections.map(pair=>pair.join('\n')),disclaimer].join('\n\n');
    const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const link=el('a',{href:url,download:'private-village-report.txt'});
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  return el('article',{class:'village-report'},el('h3',{},title),
    ...sections.map(([key,value])=>el('div',{},el('strong',{},key),el('p',{},value))),
    note(disclaimer),download&&note(t('Download only on a private device.','தனிப்பட்ட சாதனத்தில் மட்டும் சேமிக்கவும்.')),download&&save);
}
