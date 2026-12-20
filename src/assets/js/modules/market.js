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
  const params=new URLSearchParams(location.search);
  const selected=params.get('category');
  if([...district.options].some(o=>o.value===params.get('district'))) district.value=params.get('district');
  if (Object.hasOwn(categories(),selected)) type.value=selected;
  let offers=[],loading=false,failed=false;
  function card(x,count) {
    const feedback=el('p',{role:'status'});
    const today=new Date(Date.now()+330*60000);
    const day=el('input',{type:'date',required:true,min:iso(today),max:iso(new Date(today.getTime()+365*86400000))});
    const send=el('button',{class:'btn',type:'submit'},t('Request a date','தேதி கோருங்கள்'));
    const request=el('form',{class:'market-enquiry'},field(t('Preferred date · India','விரும்பும் தேதி'),day),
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
      send.disabled=true;
      day.disabled=true;
      feedback.textContent=t('Sending…','அனுப்புகிறோம்…');
      try {
        const {data}=await db.rpc('market_request',{listing:x.id,visit_day:day.value,party:count}).throwOnError();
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
      } finally {send.disabled=day.disabled;}
    };
    return el('article',{class:'panel market-card'},
      el('small',{},categories()[x.category]+' · '+x.locality+' · '+x.district),
      el('h3',{},x.title),el('b',{},x.provider),
      note(t('Verified by M2P Nexus','M2P Nexus சரிபார்த்தது')+' · '+new Date(x.reviewed_at).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})),
      el('p',{},x.description),
      el('p',{},x.languages+' · '+x.minutes+t(' min · Up to ',' நிமி · அதிகபட்சம் ')+x.capacity),
      el('strong',{},money(x.price)+' × '+count+' = '+money(x.price*count)),request);
  }
  function render() {
    const count=Number(party.value);
    const matches=offers.filter(x=>(!type.value||type.value===x.category)&&(!district.value||x.district===district.value)
      &&x.capacity>=count&&(!price.value||x.price<=Number(price.value)));
    out.replaceChildren(...matches.map(x=>card(x,count)));
    status.textContent=loading?t('Checking verified listings…','பட்டியலைச் சரிபார்க்கிறோம்…'):
      failed?t('Listings unavailable. Reconnect and refresh.','பட்டியலைப் புதுப்பிக்கவும்.'):
      !offers.length?t('No verified sessions are open for requests yet. Explore the ideas below.','தற்போது சரிபார்க்கப்பட்ட அனுபவங்கள் இல்லை.'):
      !matches.length?t('No matches. Try clearing filters.','பொருத்தம் இல்லை. வடிகட்டிகளை மாற்றவும்.'):
      matches.length+t(' available for enquiries · Dates require confirmation.',' அனுபவங்கள் · தேதி உறுதி தேவை.');
    for(const idea of document.querySelectorAll('[data-idea]'))idea.hidden=!!type.value&&idea.dataset.idea!==type.value;
  }
  async function load() {
    if(loading)return;
    loading=true;failed=false;offers=[];render();
    try {offers=(await db.rpc('market_list').throwOnError()).data;}
    catch {failed=true;}
    finally {loading=false;render();}
  }
  form.onchange=render;
  form.onreset=()=>setTimeout(render,0);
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
