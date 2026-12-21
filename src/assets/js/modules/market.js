import {indiaDay,slotLabel} from './calendar.js';
import { $,el,t } from './dom.js';
import { money } from './cost.js';

const categories=()=>({
  artisan:t('Artisan workshop','கைவினை'),
  cooking:t('Traditional cooking','பாரம்பரிய சமையல்'),
  village:t('Village experience','கிராம அனுபவம்'),
  culture:t('Cultural activity','பண்பாடு')
});
const field=(label,input)=>el('label',{class:'field'},label,input);
const note=text=>el('p',{class:'note'},text);
const iso=date=>date.toISOString().slice(0,10);

export function marketplace(db,signedIn,refresh) {
  const form=$('#market-filters'),out=$('#market-results'),status=$('#market-status');
  const type=$('#market-type'),district=$('#market-region'),party=$('#market-party'),price=$('#market-price');
  const date=$('#market-date');
  date.min=indiaDay(Date.now());
  date.max=indiaDay(Date.now()+365*86400000);
  const eligible=(x,n)=>(x.sessions||[]).filter(s=>s.remaining>=n&&Date.parse(s.starts_at)>Date.now()&&(!date.value||date.value===indiaDay(s.starts_at)));
  const params=new URLSearchParams(location.search);
  const selected=params.get('category');
  if([...district.options].some(o=>o.value===params.get('district'))) district.value=params.get('district');
  if (Object.hasOwn(categories(),selected)) type.value=selected;
  let target=params.get('listing');
  const requested=params.get('slot');
  if(target && requested && [...party.options].some(o=>o.value===params.get('party'))) party.value=params.get('party');
  let offers=[],loading=false,failed=false;
  function card(x,count) {
    const feedback=el('p',{role:'status'});
    const today=new Date(Date.now()+330*60000);
    const day=el('input',{type:'date',required:true,min:iso(today),max:iso(new Date(today.getTime()+365*86400000))});
    const sessions=eligible(x,count);
    const slot=el('select',{required:true},el('option',{value:''},t('Choose a time','நேரம் தேர்வு')),
      ...sessions.map(s=>el('option',{value:s.id},slotLabel(s)+' · '+s.remaining+t(' left',' இடங்கள்'))));
    if(target===x.id && x.scheduled && sessions.some(s=>s.id===requested)) slot.value=requested;
    const send=el('button',{class:'btn',type:'submit'},t('Request a date','தேதி கோருங்கள்'));
    const request=el('form',{class:'market-enquiry'},
      x.scheduled?field(t('Available sessions · IST','நிகழ்வு நேரம்'),slot):field(t('Preferred date · India','விரும்பும் தேதி'),day),
      x.scheduled&&note(t('A request does not reserve seats. Your partner holds the places when proposing a time. Confirm before travel.','பங்காளி நேரத்தை அனுப்பும்போது இடங்கள் ஒதுக்கப்படும். பயணத்திற்கு முன் உறுதி செய்யவும்.')),
      note(t('M2P Nexus receives your account email. The assigned partner sees the activity, date and party size. No payment is taken.','உங்கள் மின்னஞ்சல் M2P Nexus குழுவிற்கு மட்டும். பங்காளிக்கு நிகழ்வு, தேதி, எண்ணிக்கை தெரியும். கட்டணம் இல்லை.')),
      send,feedback);
    request.onsubmit=async e=>{
      e.preventDefault();
      if(send.disabled)return;
      if (!signedIn()) {
        feedback.replaceChildren(el('a',{href:'#live-requests'},t('Sign in below, then return to send this request →','உள்நுழைந்து மீண்டும் கோருங்கள் →')));
        $('#live-requests').scrollIntoView();
        return;
      }
      const session=sessions.find(s=>s.id===slot.value);
      if(x.scheduled&&(!session||Date.parse(session.starts_at)<=Date.now())){
        feedback.textContent=t('Refresh for current sessions.','புதுப்பிக்கவும்.');return;
      }
      send.disabled=true;
      slot.disabled=true;
      day.disabled=true;
      feedback.textContent=t('Sending…','அனுப்புகிறோம்…');
      try {
        const args={listing:x.id,visit_day:session?indiaDay(session.starts_at):day.value,party:count};
        if(session)args.slot=session.id;
        const {data}=await db.rpc(session?'request_session':'market_request',args).throwOnError();
        if (!data) {
          day.disabled=false;
          feedback.textContent=t('Unavailable. Refresh listings and check the date and group size.','தேதி, எண்ணிக்கையைச் சரிபார்த்து பட்டியலைப் புதுப்பிக்கவும்.');
          return;
        }
        day.disabled=true;
        feedback.replaceChildren(el('a',{href:'#live-requests'},t('Received by M2P Nexus · Track request →','கோரிக்கை பெறப்பட்டது →')));
        refresh();
      } catch(error) {
        day.disabled=false;
        feedback.textContent=error.code==='23505'?t('A request is already pending for that day.','ஏற்கனவே கோரிக்கை உள்ளது.'):
          t('Could not confirm. Check My requests before retrying.','மீண்டும் அனுப்புமுன் கோரிக்கைகளைச் சரிபார்க்கவும்.');
      } finally {send.disabled=slot.disabled=day.disabled;}
    };
    return el('article',{class:'panel market-card'},
      el('small',{},categories()[x.category]+' · '+x.locality+' · '+x.district),
      el('h3',{},x.title),el('b',{},x.provider),
      note(t('Verified by M2P Nexus','M2P Nexus சரிபார்த்தது')+' · '+new Date(x.reviewed_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})),
      el('p',{},x.description),
      el('p',{},x.languages+' · '+x.minutes+t(' min · Up to ',' நிமி · அதிகபட்சம் ')+x.capacity),
      el('strong',{},money(x.price)+' × '+count+' = '+money(x.price*count)),
      x.scheduled&&!sessions.length?note(t('No open times for this group. Check another date or group size.','இந்தக் குழுவிற்கு நேரம் இல்லை. வேறு தேதியைத் தேர்ந்தெடுக்கவும்.')):request);
  }
  function render() {
    const count=Number(party.value);
    const matches=offers.filter(x=>(!type.value||type.value===x.category)&&(!district.value||x.district===district.value)
      &&(!date.value||eligible(x,count).length>0)&&x.capacity>=count&&(!price.value||x.price<=Number(price.value)));
    const preferred=matches.find(x=>x.id===target && x.scheduled && eligible(x,count).some(s=>s.id===requested));
    if(preferred) matches.unshift(...matches.splice(matches.indexOf(preferred),1));
    out.replaceChildren(...matches.map(x=>card(x,count)));
    status.textContent=loading?t('Checking verified listings…','பட்டியலைச் சரிபார்க்கிறோம்…'):
      failed?t('Listings unavailable. Reconnect and refresh.','பட்டியலைப் புதுப்பிக்கவும்.'):
      !offers.length?t('No verified sessions are open for requests yet. Explore the ideas below.','தற்போது சரிபார்க்கப்பட்ட அனுபவங்கள் இல்லை.'):
      !matches.length?t('No matches. Try clearing filters.','பொருத்தம் இல்லை. வடிகட்டிகளை மாற்றவும்.'):
      matches.length+t(' matching experiences · Check times below.',' அனுபவங்கள் · நேரத்தைச் சரிபார்க்கவும்.');
    if(target && requested && !loading && !failed) status.textContent=preferred?
      t('Your selected time is first. Review availability and price before requesting.','தேர்ந்த நேரம் முதலில் உள்ளது. விலையைச் சரிபார்க்கவும்.'):
      t('Your selected time is unavailable. Choose another session.','தேர்ந்த நேரம் கிடைக்கவில்லை. வேறு நேரம் தேர்வு செய்யவும்.');
    for(const idea of document.querySelectorAll('[data-idea]'))idea.hidden=!!type.value&&idea.dataset.idea!==type.value;
  }
  async function load() {
    if(loading)return;
    loading=true;failed=false;offers=[];render();
    try {offers=(await db.rpc('market_list').throwOnError()).data;}
    catch {failed=true;}
    finally {loading=false;render();}
  }
  form.onchange=()=>{target=null;render();};
  form.onreset=()=>{target=null;setTimeout(render,0);};
  form.onsubmit=e=>e.preventDefault();
  $('#market-refresh').onclick=load;
  load();
  return render;
}

export function hostOffers(host,offers,perform) {
  const box=el('div',{class:'market-editor'},el('h4',{},t('Local experiences','உள்ளூர் அனுபவங்கள்')));
  if(host.scope) return null;
  for(const x of offers.filter(x=>x.partner===host.user_id)) {
    const remove=el('button',{class:'chip',type:'button'},t('Unpublish','வெளியீட்டை நிறுத்து'));
    remove.onclick=()=>{
      if(confirm(t('Stop new requests? Existing enquiries stay in your queue.','புதிய கோரிக்கைகளை நிறுத்தவா?')))
        perform('market_manage',{retire_id:x.id,partner_id:null,details:null});
    };
    box.append(el('strong',{},x.title+' · '+money(x.price)),note(x.provider+' · '+x.locality+' · '+x.languages),note(x.description),remove);
  }
  if(!host.approved||!host.available) {
    box.append(note(t('Listings are hidden until this partner is approved and available.','அனுமதியும் தயார் நிலையும் தேவை.')));
    return box;
  }
  const text=(name,minlength,maxlength)=>el('input',{name,minlength,maxlength,required:true});
  const number=(name,min,max)=>el('input',{type:'number',name,min,max,required:true});
  const form=el('form',{class:'market-enquiry'},
    note(t('All fields will be public. Exclude private addresses and contact details.','பொதுவில் தெரியும். தனிப்பட்ட தகவலைச் சேர்க்க வேண்டாம்.')),
    field(t('Category','வகை'),el('select',{name:'category'},...Object.entries(categories()).map(([value,label])=>el('option',{value},label)))),
    field(t('Experience name','பெயர்'),text('title',3,60)),
    field(t('Public partner name','பங்காளி பெயர்'),text('provider',2,60)),
    field(t('Town or village','ஊர்'),text('locality',2,48)),
    field(t('Languages','மொழிகள்'),text('languages',2,80)),
    field(t('Activity, inclusions and restrictions','விவரங்கள்'),el('textarea',{name:'description',required:true,minlength:12,maxlength:400})),
    field(t('Duration in minutes','நிமிடங்கள்'),number('minutes',15,480)),
    field(t('Maximum guests','அதிகபட்ச நபர்கள்'),number('capacity',1,30)),
    field(t('Price per guest ₹','ஒருவர் கட்டணம் ₹'),number('price',0,100000)),
    el('label',{},el('input',{type:'checkbox',required:true,name:'confirmed',value:'true'}),t(' I verified this activity, pricing, safety arrangements and permission to publish.',' விவரங்கள், விலை, பாதுகாப்பு, வெளியீட்டு அனுமதி சரிபார்க்கப்பட்டது.')),
    el('button',{type:'submit',class:'btn'},t('Publish experience','வெளியிடு')));
  form.onsubmit=e=>{
    e.preventDefault();
    perform('market_manage',{partner_id:host.user_id,details:Object.fromEntries(new FormData(form)),retire_id:null});
  };
  box.append(el('details',{},el('summary',{},t('Add verified experience','அனுபவம் சேர்க்க')),form));
  return box;
}
