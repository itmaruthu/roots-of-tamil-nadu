import {inventory} from './modules/calendar.js';
import {bookingFilters,commerceDesk} from './modules/commerce-desk.js';
import {loadBookings,bookingPanel} from './modules/bookings.js';
import {loadServices} from './modules/family-service.js';
import {hostOffers} from './modules/market.js';
import {$,el,t} from './modules/dom.js';
import {teamClient} from './modules/online.js';
import {adminDesk} from './modules/case-desk.js';

const db=teamClient(), root=$('#team-body'), message=$('#team-message'), exit=$('#exit-team');
const login=location.pathname.endsWith('admin-login.html');
const note=value=>el('p',{class:'note'},value);
const field=(title,node)=>el('label',{class:'field'},title,node);
const title=text=>el('h1',{},text);
const date=value=>new Date(value).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'});
const name=id=>id.charAt(0).toUpperCase()+id.slice(1);
const button=(label,click,ghost=false)=>el('button',{type:'button',class:'btn'+(ghost?' btn--ghost':''),on:{click}},label);
const prompt=t('Only designated M2P Nexus staff can access this workspace.','M2P Nexus நிர்வாகிகளுக்கு மட்டுமே அனுமதி.');
let stopped=false, busy=false, revision=0, model, dirty=false;
const notify=text=>{message.textContent=text;};
function leave(){
  stopped=true;
  revision++;
  model=null;
  root.replaceChildren();
  location.replace('admin-login.html');
}
async function signOut(){
  exit.disabled=true;
  try {
    const {error}=await db.auth.signOut({scope:'local'});
    if(error) throw error;
    leave();
  } catch {
    exit.disabled=false;
    notify(t('Unable to sign out. Reconnect and try again.','இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.'));
  }
}
exit.onclick=signOut;
function signIn(){
  const email=el('input',{type:'email',autocomplete:'username',required:true});
  const password=el('input',{type:'password',autocomplete:'current-password',required:true});
  const submit=el('button',{class:'btn',type:'submit'},t('Sign in to dashboard','நிர்வாகப் பக்கத்தில் உள்நுழை'));
  const form=el('form',{class:'team-login panel'},el('span',{class:'eyebrow'},'M2P Nexus'),
    title(t('Team sign in','நிர்வாக உள்நுழைவு')),note(prompt),
    field(t('Work email','மின்னஞ்சல்'),email),field(t('Password','கடவுச்சொல்'),password),submit,
    el('a',{href:'roots.html#live-requests'},t('Family sign in','குடும்ப உள்நுழைவு')),
    el('a',{href:'nanbar.html#live-requests'},t('Ooru Nanbar sign in','ஊர் நண்பர் உள்நுழைவு')));
  root.replaceChildren(form);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;
    notify(t('Checking access…','சரிபார்க்கிறோம்…'));
    try {
      const {error}=await db.auth.signInWithPassword({email:email.value.trim(),password:password.value});
      password.value='';
      if(error) return notify(error.status===429?t('Please wait before trying again.','சிறிது நேரம் கழித்து முயலவும்.'):t('Check your work email and password.','மின்னஞ்சல் மற்றும் கடவுச்சொல்லைச் சரிபார்க்கவும்.'));
      const role=await db.rpc('case_desk',{view_as:'role'}).throwOnError();
      if(role.data!==true){
        await db.auth.signOut({scope:'local'});
        return notify(prompt);
      }
      location.replace('admin.html');
    }catch{notify(t('Could not verify access. Please retry.','மீண்டும் முயலவும்.'));}
    finally{submit.disabled=false;}
  };
}

const stages={
  received:t('Awaiting assignment','ஒப்படைக்க வேண்டும்'),assigned:t('Assigned','ஒப்படைத்தது'),
  research:t('Research','தகவல் சேகரிப்பு'),review:t('Needs review','ஆய்வு தேவை'),released:t('Replied','பதில் அனுப்பியது'),
  proposed:t('Time proposed','நேரம் பரிந்துரைத்தது'),change:t('New time requested','நேர மாற்றம்'),
  confirmed:t('Scheduled','திட்டமிடப்பட்டது'),visited:t('Visit awaiting confirmation','உறுதி தேவை'),
  completed:t('Completed','முடிந்தது'),cancelled:t('Cancelled','ரத்தானது')
};
const tabs={requests:t('Requests','கோரிக்கைகள்'),families:t('Tamil families','தமிழ்க் குடும்பங்கள்'),hosts:t('Ooru Nanbars','ஊர் நண்பர்கள்'),inventory:t('Inventory','இருப்பு'),bookings:t('Bookings & revenue','முன்பதிவு மற்றும் வருவாய்')};
let view='requests';
const metrics=el('div',{class:'team-metrics'}),nav=el('nav',{'aria-label':t('Workspace','நிர்வாகம்'),class:'team-tabs'});
const heading=el('h2',{class:'team-heading'});
const results=el('section',{class:'team-results'}),search=el('input',{type:'search',placeholder:t('Search by email, place or request ID','மின்னஞ்சல், ஊர் அல்லது எண்')});
const filter=el('select',{}),updated=el('small',{});
function discard(){return !dirty || confirm(t('Discard unsaved changes?','சேமிக்காத மாற்றங்களை அழிக்கவா?'));}
function switchTo(section,stage='',query=''){
  if(!discard())return;
  view=section;
  dirty=false;
  search.value=query;
  controls.hidden=view==='inventory';
  finance.hidden=view!=='bookings';
  source.value='ledger';
  month.value='';
  search.placeholder=view==='bookings'?t('Partner, place, booking or refund ID','பங்காளி, ஊர் அல்லது எண்'):usualHint;
  const options=view==='bookings'?bookingFilters():view==='requests'?stages:view==='hosts'?{
    pending:t('Awaiting approval','அனுமதி தேவை'),approved:t('Approved','அங்கீகரிக்கப்பட்டது'),paused:t('Paused','இடைநிறுத்தம்')
  }:{followup:t('Follow-up due','தொடர்பு தேவை')};
  filter.replaceChildren(el('option',{value:''},t('All','அனைத்தும்')),
    ...Object.entries(options).map(([value,label])=>el('option',{value},label)));
  filter.value=stage;
  render();
}
const usualHint=search.placeholder;
const source=el('select',{},el('option',{value:'ledger'},t('Supabase · Test mode','Supabase · சோதனை')),
  el('option',{value:'sample'},t('Fictional examples','மாதிரித் தரவு')));
const month=el('select',{});
const finance=el('div',{class:'team-filters',hidden:true},field(t('Booking source','முன்பதிவு மூலம்'),source),
  field(t('Visit month · IST','பயண மாதம்'),month));
source.onchange=()=>{month.value=search.value=filter.value='';render();};
month.onchange=()=>render();
const controls=el('div',{class:'team-filters'},field(t('Search','தேடல்'),search),field(t('Status','நிலை'),filter),
  button(t('Refresh','புதுப்பி'),()=>{if(discard()){dirty=false;load(true);}},true));
search.oninput=filter.onchange=()=>{if(discard()){dirty=false;render();}else{search.value=search.defaultValue;filter.value=filter.dataset.last;}};
results.oninput=()=>{if(view!=='inventory')dirty=true;};
window.addEventListener('beforeunload',e=>{if(dirty&&!stopped){e.preventDefault();e.returnValue='';}});
async function perform(method,args){
  if(busy || stopped)return;
  busy=true;
  revision++;
  notify(t('Saving…','சேமிக்கிறது…'));
  try{
    const result=await db.rpc(method,args).throwOnError();
    if(!result.data)return notify(t('This action is unavailable. Check approval, availability and current status.','அனுமதி மற்றும் தற்போதைய நிலையைச் சரிபார்க்கவும்.'));
    dirty=false;
    notify(t('Changes saved.','மாற்றங்கள் சேமிக்கப்பட்டன.'));
    await load(true);
  }catch(error){
    if(error.code==='42501')return signOut();
    notify(t('Could not save. Check your connection and try again.','சேமிக்க முடியவில்லை. மீண்டும் முயலவும்.'));
  }finally{busy=false;}
}
const decide=(id,decision_name,memo='',followup=false)=>perform('team_decision',{subject_id:id,decision_name,memo,followup});
function action(r,action_name,chosen=null,body=null){
  if(action_name==='release' && !confirm(t('Send this reply to ','பதில் அனுப்பவா? ')+r.family+'?'))return;
  return perform('case_action',{ticket:r.id,action_name,chosen,body});
}
function timeline(r){
  const v=model.tracking[r.id]||{};
  const events=[[t('Received','பெற்றது'),r.created_at],[stages.assigned,r.assigned_at],
    [stages.research,v.started_at],[stages.review,r.submitted_at],[stages.released,v.released_at],
    [t('Visit time','சந்திப்பு நேரம்'),v.visit_at],[stages.completed,v.completed_at]];
  const panel=el('details',{class:'team-history'},el('summary',{},t('Request history','கோரிக்கை வரலாறு')+' · '+(stages[v.visit_state]||stages[r.stage])),
    note(r.id),el('ol',{},...events.filter(([,at])=>at).map(([label,at])=>el('li',{},label+' · '+date(at)+' IST'))));
  if(['assigned','research'].includes(r.stage))panel.append(button(t('Return to assignment queue','மீண்டும் ஒப்படைக்க'),()=>{
    if(confirm(t('Remove the current host and return this request to the queue?','தற்போதைய நண்பரை நீக்கவா?')))decide(r.id,'unassign');
  },true));
  if(!r.booking?.id&&model.hosts.some(h=>h.user_id===r.researcher&&((h.scope&&h.scope!==r.id)||!h.approved)))return panel;
  const booking=bookingPanel(r,{db,role:'admin',perform,refresh:()=>load(true)});
  return booking?el('div',{class:'booking-admin'},panel,booking):panel;
}
function linked(requests,email){
  return button(t('View requests','கோரிக்கைகள்')+' · '+requests.length,()=>switchTo('requests','',email),true);
}
function familyCard(f){
  const records=model.requests.filter(r=>r.traveller_id===f.id);
  const memo=el('textarea',{rows:3,maxlength:600,placeholder:t('Next step for the team. Avoid sensitive personal details.','அடுத்த நடவடிக்கை. தனிப்பட்ட தகவல் வேண்டாம்.')},f.note||'');
  const check=el('input',{type:'checkbox',checked:f.needs_call});
  return el('article',{class:'panel'},el('h3',{},f.email),note(t('Joined ','சேர்ந்த நாள் ')+date(f.joined)+' IST'),
    linked(records,f.email),field(t('Private team note','நிர்வாகக் குறிப்பு'),memo),
    el('label',{class:'team-check'},check,t('Needs follow-up','தொடர்பு தேவை')),
    button(t('Save follow-up','சேமி'),()=>decide(f.id,'family',memo.value,check.checked)));
}
function hostCard(h){
  const records=model.requests.filter(r=>r.researcher===h.user_id);
  const approve=t('Approve host','அங்கீகரி'),suspend=t('Suspend access','அனுமதியை நிறுத்து');
  return el('article',{class:'panel'},el('h3',{},h.display_name||name(h.district)),el('p',{},h.email),
    note([name(h.district),h.languages,h.scope?t('Test host','மாதிரி'):null].filter(Boolean).join(' · ')),
    el('strong',{},!h.approved?t('Approval required','அனுமதி தேவை'):h.available?t('Approved · Available','அனுமதி · தயார்'):t('Approved · Paused','இடைநிறுத்தம்')),
    note(h.introduction),linked(records,h.email),
    button(h.approved?suspend:approve,()=>{
      const warning=h.approved?t('Suspend this host? Review active assignments for reassignment.','அனுமதியை நிறுத்தவா?'):
        t('Confirm you have checked identity, references and training before approving this host.','அடையாளம், பரிந்துரை மற்றும் பயிற்சியைச் சரிபார்த்தீர்களா?');
      if(confirm(h.email+'\n'+warning))decide(h.user_id,h.approved?'suspend':'approve');
    },h.approved),hostOffers(h,model.offers,perform));
}
function render(){
  const {requests,hosts,families,tracking}=model;
  const q=search.value.trim().toLowerCase(),stage=filter.value;
  search.defaultValue=search.value;filter.dataset.last=stage;
  const match=(...parts)=>parts.join(' ').toLowerCase().includes(q);
  heading.textContent=tabs[view];
  const counts={inventory:model.offers?.length||0,bookings:requests.filter(r=>r.booking?.id).length,requests:requests.length,hosts:hosts.length,families:families.length};
  nav.replaceChildren(...Object.entries(tabs).map(([key,label])=>{
    const item=button(label+' · '+counts[key],()=>switchTo(key),true);
    item.setAttribute('aria-pressed',String(key===view));return item;
  }));
  const kpi=(n,label,section,status)=>el('button',{type:'button',on:{click:()=>switchTo(section,status)}},el('strong',{},n),label);
  metrics.replaceChildren(kpi(requests.filter(r=>r.stage==='received').length,stages.received,'requests','received'),
    kpi(requests.filter(r=>r.stage==='review').length,stages.review,'requests','review'),
    kpi(hosts.filter(h=>!h.approved).length,t('Host applications','விண்ணப்பங்கள்'),'hosts','pending'),
    kpi(families.filter(f=>f.needs_call).length,t('Family follow-ups','தொடர்பு தேவை'),'families','followup'));
  let cards;
  if(view==='inventory'){
    cards=[inventory(db)];
  }else if(view==='bookings'){
    const preview=source.value==='sample';
    cards=[commerceDesk({model,db,match,stage,preview,month,refresh:preview?render:()=>load(true),
      open:id=>{switchTo('requests','',id);search.focus();}})];
  }else if(view==='requests'){
    const rows=requests.filter(r=>{
      const host=hosts.find(h=>h.user_id===r.researcher);
      return (!stage||r.stage===stage||tracking[r.id]?.visit_state===stage) &&
        match(r.id,r.booking?.state,r.village,r.family,r.district,r.premium?.service,host?.email,host?.display_name);
    });
    cards=rows.length?[adminDesk({requests:rows,hosts,partners:model.partners},name,button,action,timeline)]:[];
  }else if(view==='hosts'){
    cards=hosts.filter(h=>match(h.email,h.display_name,h.district,h.languages) &&
      (!stage|| (stage==='pending'?!h.approved:stage==='paused'?h.approved&&!h.available:h.approved))).map(hostCard);
  }else cards=families.filter(f=>match(f.email)&&(!stage||f.needs_call)).map(familyCard);
  results.replaceChildren(...(cards.length?cards:[note(t('No matching records.','பொருத்தம் இல்லை.'))]));
}
async function load(force=false){
  if(stopped || (!force && busy))return;
  const id=++revision;
  try{
    const response=await db.rpc('market_workspace').throwOnError();
    if(id!==revision||stopped)return;
    if(!response.data)throw Error('No data');
    await loadServices(db,response.data.requests);
    await loadBookings(db,response.data.requests);
    if(id!==revision||stopped)return;
    updated.textContent=t('Checked at ','சரிபார்த்த நேரம் ')+date(Date.now())+' IST';
    if(!model){model=response.data;switchTo('requests');}
    else if(force || JSON.stringify(model)!==JSON.stringify(response.data)){
      if(dirty&&!force)return;
      model=response.data;
      if(view!=='inventory'||force)render();
    }
  }catch(e){
    if(stopped||id!==revision)return;
    if(e.code==='42501'||e.code==='PGRST301'){root.replaceChildren();return signOut();}
    notify(t('Unable to refresh. Check your connection and retry.','புதுப்பிக்க முடியவில்லை. மீண்டும் முயலவும்.'));
  }
}
async function start(){
  if(login){signIn();return;}
  const {data:{session}}=await db.auth.getSession();
  if(!session)return leave();
  const role=await db.rpc('case_desk',{view_as:'role'});
  if(role.data!==true)return leave();
  exit.hidden=false;
  root.replaceChildren(el('div',{class:'team-intro'},el('div',{},el('span',{class:'eyebrow'},'M2P Nexus'),
    title(t('Homecoming desk','தாயகப் பயண நிர்வாகம்')),note(session.user.email)),updated),metrics,nav,heading,finance,controls,results);
  db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT')leave();});
  await load();
  if(stopped)return;
  db.channel('team-updates').on('postgres_changes',{event:'UPDATE',schema:'public',table:'roots_demand'},()=>load()).subscribe();
  setInterval(()=>{if(!document.hidden)load();},15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
}
start().catch(()=>notify(t('Unable to open dashboard. Reload to retry.','மீண்டும் முயலவும்.')));
