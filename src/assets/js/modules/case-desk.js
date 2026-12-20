import {evidenceForm,villageReport} from './family-service.js';
import {el,t} from './dom.js';
const note=text=>el('p',{class:'note'},text);
const label=(text,input)=>el('label',{class:'field'},text,input);
const stages=()=>({
  received:t('Received by M2P Nexus','M2P Nexus பெற்றது'),
  assigned:t('Assigned to an Ooru Nanbar','ஊர் நண்பரிடம் ஒப்படைக்கப்பட்டது'),
  research:t('Ooru Nanbar is gathering information','ஊர் நண்பர் தகவல் சேகரிக்கிறார்'),
  review:t('M2P Nexus is reviewing the findings','M2P Nexus தகவலைச் சரிபார்க்கிறது'),
  released:t('Response sent to family','குடும்பத்திற்குப் பதில் அனுப்பப்பட்டது')
});
export function progress(r) {
  if(r.stage==='released' && !r.reply) return note(t('Earlier host match · Visit planning','முந்தைய இணைப்பு · சந்திப்புத் திட்டம்'));
  const labels=stages(), step=Object.keys(labels).indexOf(r.stage)+1;
  if(r.question?.startsWith('Experience enquiry ·')) {
    labels.assigned=t('Assigned to the listed partner','பங்காளிக்கு அனுப்பப்பட்டது');
    labels.research=t('Partner checking availability','பங்காளி நேரத்தைச் சரிபார்க்கிறார்');
    labels.review=t('M2P Nexus reviewing the reply','M2P Nexus பதிலைச் சரிபார்க்கிறது');
    labels.released=t('Partner response reviewed and sent','சரிபார்த்த பதில் அனுப்பப்பட்டது');
  }
  return el('div',{class:'case-progress'},el('strong',{},step+'/5 · '+labels[r.stage]),
    el('progress',{max:5,value:step,'aria-label':labels[r.stage]}),
    r.question && el('p',{},r.question),r.reply && el('div',{class:'case-text'},
      el('b',{},t('Response from M2P Nexus','M2P Nexus பதில்')),el('p',{},r.reply)));
}
export function researchControls(r,button,act) {
  if(r.stage==='assigned')return button(r.question?.startsWith('Experience enquiry ·')?t('Check availability','நேரத்தைச் சரிபார்'):t('Start research','தகவல் சேகரிப்பைத் தொடங்கு'),()=>act(r,'start'));
  if(r.stage==='research' && r.premium)return evidenceForm(r,button,body=>act(r,'submit',null,body));
  if(r.stage==='research') {
    const answer=el('textarea',{rows:5,maxlength:2400,required:true,placeholder:t('What did you verify? What remains uncertain? Omit private contact details.','உறுதிப்படுத்திய தகவல்கள் மற்றும் சந்தேகங்களை எழுதுங்கள். தொடர்பு எண்கள் வேண்டாம்.')});
    return el('div',{},label(t('Findings for M2P Nexus only','M2P Nexus குழுவுக்கான அறிக்கை'),answer),
      button(t('Submit for admin review','ஆய்வுக்கு அனுப்பு'),()=>answer.value.trim()?act(r,'submit',null,answer.value):answer.focus()));
  }
  return note(t('Submitted to M2P Nexus. The family will receive the reviewed response.','M2P Nexus குழுவுக்கு அனுப்பப்பட்டது. சரிபார்த்த பிறகு குடும்பத்திற்குப் பதில் செல்லும்.'));
}
export function adminDesk({requests,hosts,partners={}},name,button,act,tracking) {
  const list=el('div',{class:'case-desk'});
  const hostInfo=h=>el('div',{class:'case-text'},el('b',{},h.display_name||t('Ooru Nanbar','ஊர் நண்பர்')),
    el('p',{},[h.email,name(h.district),h.languages].join(' · ')),note(h.introduction),
    note(!h.approved?t('Awaiting approval','அங்கீகாரம் தேவை'):h.available?t('Available','தயார்'):t('Paused','இடைநிறுத்தம்')));
  for(const r of requests) {
    const card=el('article',{class:'panel','data-ticket':r.id},
      el('h3',{},[r.village,name(r.district)].filter(Boolean).join(' · ')),
      note(new Date(r.created_at).toLocaleDateString('en-IN')+' · '+r.days+t(' days',' நாட்கள்')),
      el('b',{},t('Family account','குடும்பக் கணக்கு')),el('p',{},r.family),progress(r));
    if(partners[r.id])card.append(note(t('Experience request · Only the listed partner may receive this request.','அனுபவக் கோரிக்கை · குறிப்பிட்ட பங்காளிக்கு மட்டும்.')));
    const assigned=hosts.find(h=>h.user_id===r.researcher);
    if(assigned)card.append(hostInfo(assigned));
    if(r.stage==='received') {
      const eligible=hosts.filter(h=>(!partners[r.id]||h.user_id===partners[r.id]) && h.approved && h.available && h.district===r.district && h.user_id!==r.traveller_id && (!h.scope || h.scope===r.id));
      const select=el('select',{required:true},el('option',{value:''},t('Select a host','நண்பரைத் தேர்ந்தெடு')),
        ...eligible.map(h=>el('option',{value:h.user_id},[h.display_name,h.email].filter(Boolean).join(' · '))));
      if(eligible.length)card.append(label(t('Available district hosts','மாவட்ட ஊர் நண்பர்கள்'),select),
        button(t('Assign request','ஒப்படை'),()=>select.reportValidity() && act(r,'assign',select.value)));
      else card.append(note(t('No eligible host available in this district.','இந்த மாவட்டத்தில் தகுதியான நண்பர் தற்போது இல்லை.')));
    }
    if(r.findings)card.append(el('div',{class:'case-text'},el('b',{},t('Private host report','தனிப்பட்ட அறிக்கை')),el('p',{},r.findings)));
    if(r.premium?.report)card.append(villageReport(r,false));
    if(r.stage==='review' && r.premium) {
      card.append(evidenceForm(r,button,body=>act(r,'release',null,body),true));
    } else if(r.stage==='review') {
      const reply=el('textarea',{required:true,rows:5,maxlength:2400,placeholder:t('Write the verified response. Exclude internal notes and private contacts.','சரிபார்த்த பதிலை எழுதவும். தனிப்பட்ட விவரங்களைத் தவிர்க்கவும்.')});
      card.append(label(t('Reply visible to the family','குடும்பத்துக்கான பதில்'),reply),
        button(t('Send response to family','குடும்பத்திற்கு அனுப்பு'),()=>reply.value.trim()?act(r,'release',null,reply.value):reply.focus()));
    }
    card.append(tracking(r));
    list.append(card);
  }
  return list;
}
