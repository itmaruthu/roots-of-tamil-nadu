import {intent} from './modules/search-intent.js';
import { $, el, t } from './modules/dom.js';
import { rememberTrip } from './modules/homecoming.js';
import { memoryMatches, villageDirectory } from './modules/villages.js';

const form = $('#home-search'), input = $('#home-clue'), results = $('#home-results');
const how = $('#home-how'), steps = $('#home-steps');
how.onclick = () => {
  steps.hidden = !steps.hidden;
  how.setAttribute('aria-expanded',String(!steps.hidden));
  if (!steps.hidden) steps.scrollIntoView({block:'nearest'});
};
$('#home-example').onclick = () => {
  input.value = t('Kanadukathan','கானாடுகாத்தான்');
  form.requestSubmit();
};
let revision = 0;
input.oninput = () => { revision++; results.replaceChildren(); };
form.onsubmit = async event => {
  event.preventDefault();
  const id = ++revision;
  const clue = input.value.trim();
  if (!clue) { input.value = ''; input.reportValidity(); return; }
  results.textContent = t('Searching villages…','ஊர்களைத் தேடுகிறோம்…');
  const more = el('a',{href:'roots.html#village-finder'},t('Search by district or nearby town →','மாவட்டம் அல்லது அருகிலுள்ள ஊரால் தேடுங்கள் →'));
  try {
    const [directory,{districts}] = await Promise.all([villageDirectory(),
      fetch(new URL('../../data/districts.json',import.meta.url)).then(r=>r.json())]);
    if (id !== revision) return;
    const matches = memoryMatches(clue,directory,'');
    results.replaceChildren(el('p',{},matches.length ?
      t('Possible matches · Check with family before choosing.','சாத்தியமான ஊர்கள் · குடும்பத்துடன் சரிபார்க்கவும்.') :
      t('No close match. Try another spelling.','பொருத்தம் இல்லை. வேறு எழுத்தில் முயலுங்கள்.')));
    for (const m of matches.slice(0,3)) {
      const d = districts.find(item=>item.id===m.district);
      if (!d) continue;
      const choice = el('button',{type:'button'},el('strong',{},m.name),el('span',{},m.taluk+' · '+t(d.name,d.ta)+' →'));
      choice.onclick = () => {
        if (rememberTrip(d,m.name,m.taluk)) location.assign('roots.html#resume');
        else results.replaceChildren(t('Open the planner to enter your village manually.','திட்டத்தில் ஊரை நேரடியாக எழுதுங்கள்.'),more);
      };
      results.append(choice);
    }
    results.append(more);
  } catch {
    if (id !== revision) return;
    results.replaceChildren(t('Directory unavailable. Try again or open the planner.','பட்டியல் கிடைக்கவில்லை. மீண்டும் முயலுங்கள்.'),more);
  }
  results.focus({preventScroll:true});
  results.scrollIntoView({block:'nearest'});
};

// Keep search local. Only download the compact catalogue on first use.
const where = $('#where'), matches = $('#matches');
function suggestions(query,data){
  const x=intent(query,data);
  const links=[];
  const add=(href,title,detail,click)=>links.push(el('a',{href,...(click?{on:{click}}:{})},
    el('strong',{},title+' →'),detail&&el('small',{},detail)));
  if(x.family){
    add('#family',t('Search family memories','குடும்ப நினைவுகளைத் தேடுங்கள்'),t('Start with a village name','ஊர் பெயரிலிருந்து தொடங்குங்கள்'));
    add('roots.html#heritage-service',t('Request ancestral research','ஊர் ஆய்வு உதவி'));
    return links;
  }
  if(x.duration>480)links.push(el('p',{},t('Nearby outings cover up to 8 hours. Choose a shorter visit or see a full guide.','அருகிலுள்ள பயணங்களுக்கு அதிகபட்சம் 8 மணி நேரம். குறைந்த நேரத்தைத் தேர்ந்தெடுக்கவும்.')));
  if(x.outing&&(!x.plan||x.duration||x.access)){
    const origin=data.cities.find(c=>c[0]===x.city);
    const label=origin?t(origin[1],origin[2]):t('Choose a starting point','தொடக்க இடத்தைத் தேர்ந்தெடுக்கவும்');
    if(!origin&&(x.district||x.guide))links.push(el('p',{},t('No city centre here yet. Choose a supported start or use your location.','இந்த ஊர் இன்னும் இல்லை. தொடக்க இடத்தைத் தேர்ந்தெடுக்கவும்.')));
    add('#nearby',t('Find a nearby outing','அருகில் தேடுங்கள்'),
      [label,x.duration&&x.duration<=480?x.duration/60+' h':'',x.gentle?t('Gentle pace','மெதுவாக'):''].filter(Boolean).join(' · '),()=>{
        const form=$('#near-form');
        // The city catalogue in app.js may still be loading on slow connections.
        if(form.dataset.ready)form.dispatchEvent(new CustomEvent('outing',{detail:x}));
        else form.addEventListener('ready',()=>form.dispatchEvent(new CustomEvent('outing',{detail:x})),{once:true});
      });
    if(x.access)links.push(el('p',{},$('#access-note').textContent));
  }
  if(x.category){
    const params=new URLSearchParams({category:x.category});
    if(x.district)params.set('district',x.district);
    const labels={artisan:t('Artisan workshops','கைவினை'),cooking:t('Traditional cooking','சமையல்'),
      village:t('Village experiences','கிராம அனுபவங்கள்'),culture:t('Cultural activities','கலை நிகழ்வுகள்')};
    const district=data.districts.find(row=>row[0]===x.district);
    add('experiences.html?'+params,labels[x.category],district?t(district[1],district[2]):t('Check availability','கிடைக்கும் தேதிகள்'));
  }
  if(!x.category&&/experiences?|அனுபவம்/.test(query))
    add('experiences.html'+(x.district?'?district='+x.district:''),t('Local experiences','உள்ளூர் அனுபவங்கள்'));
  const target=x.abroad?'#first-visit':'#domestic';
  const starter=$(target+' .trip-starter');
  const namedPlace=x.guide||x.district||x.city||x.anchor;
  const canPrefill=!namedPlace||[...starter.elements.namedItem('to').options].some(o=>o.value===x.anchor);
  if((x.abroad||x.plan)&&canPrefill){
    add(target,x.abroad?t('First visit to Tamil Nadu','தமிழ்நாட்டிற்கு முதல் பயணம்'):t('Plan a getaway','விடுமுறைத் திட்டம்'),null,()=>{
      const set=(key,value)=>{
        const select=starter.elements.namedItem(key);
        if([...select.options].some(o=>o.value===value))select.value=value;
      };
      set('to',x.anchor);
      set('days',x.days);
      set('interest',x.interest||(x.abroad?'heritage':''));
      set('pace',x.gentle?'gentle':'standard');
      starter.dispatchEvent(new Event('change'));
    });
  }
  if(x.guide&&(x.plan||x.abroad||x.outing||x.category)){
    const route=data.routes.find(row=>row[0]===x.guide);
    add('guides/'+x.guide+'.html',t(route[1]+' travel guide',route[2]+' பயண வழிகாட்டி'));
  }
  if(x.plan||x.abroad){
    const params=new URLSearchParams({who:x.who});
    if(x.anchor)params.set('to',x.anchor);
    if(x.days)params.set('days',x.days);
    if(x.gentle)params.set('pace','gentle');
    if(x.interest)params.set('interest',x.interest);
    if(x.anchor||!namedPlace)add('extend.html?'+params+(x.anchor?'#ext-result':''),t('Compare an extra day','கூடுதல் நாளை ஒப்பிடு'));
  }
  if(!canPrefill&&x.district&&!x.guide&&(x.plan||x.abroad)){
    const row=data.districts.find(d=>d[0]===x.district);
    if(row)add('districts.html#'+x.district,t(row[1]+' district',row[2]+' மாவட்டம்'));
  }
  if(/offline|driver card|இணையமில்லா/.test(query))add((x.guide?'guides/'+x.guide:'guides')+'.html#offline-packs',t('Offline guides and driver cards','இணையமில்லா வழிகாட்டிகள்'));
  if(/etiquette|dress code|temple rules|வழக்கங்கள்/.test(query))add('guides.html#etiquette',t('Cultural etiquette','உள்ளூர் வழக்கங்கள்'));
  if(/phrase|speak tamil|translation|தமிழில் பேச/.test(query))add('guides.html#phrasebook',t('Tamil phrasebook','தமிழ் சொற்றொடர்கள்'));
  if(/my trips|saved|passport|என் பயணம்/.test(query))add('extend.html#my-journey',t('My trips','என் பயணம்'));
  if(/booking|refund|my request|முன்பதிவு/.test(query))add('roots.html#live-requests',t('Track my requests','என் கோரிக்கைகள்'));
  if(/cab|taxi|வாடகை வண்டி/.test(query))add('#cabs',t('Transport and fares','வண்டிக் கட்டணங்கள்'));
  if(/festival|திருவிழா/.test(query))add('#festivals',t('Festival calendar','திருவிழாக்கள்'));
  return links;
}
let catalogue, searchVersion=0;
async function discover() {
  const version=++searchVersion;
  const query = where.value.trim().toLowerCase();
  matches.replaceChildren();
  if (!query) return;
  const directory = el('a',{href:'districts.html'},t('Browse all 38 districts →','38 மாவட்டங்கள் →'));
  try {
    catalogue ??= fetch('data/discover.json').then(r => {
      if (!r.ok) throw new Error('Catalogue unavailable');
      return r.json();
    });
    const data=await catalogue;
    if(version!==searchVersion)return;
    const {search: rows, districts, routes = []}=data;
    if (where.value.trim().toLowerCase() !== query) return;
    const terms = query.replace(/temples/g,'temple').split(/\s+/);
    const found = rows.filter(row => {
      const text = row.join(' ').toLowerCase();
      return terms.every(word => text.includes(word));
    });
    const links = found.slice(0,5).map(([id,name,district]) =>
      el('a',{href:'places/'+id+'.html'},el('strong',{},name),el('small',{},district)));
    for (const [id,name,ta] of routes.filter(row => terms.every(word =>
      (row.join(' ')+' travel guide itinerary').toLowerCase().includes(word))).slice(0,2)) {
      links.unshift(el('a',{href:'guides/'+id+'.html'},t(name+' travel guide →',ta+' பயண வழிகாட்டி →')));
    }
    for (const [id, name, ta] of districts.filter(d => d.join(' ').toLowerCase().includes(query)).slice(0,3)) {
      links.push(el('a',{href:'districts.html#'+id},t(name+' district',ta+' மாவட்டம்')));
    }
    const interests=[
      ['artisan','Artisan workshops','கைவினை','tiles pottery weaving crafts'],
      ['cooking','Traditional cooking','சமையல்','food idli kitchen'],
      ['village','Village experiences','கிராமம்','rural'],
      ['culture','Cultural activities','பண்பாடு','dance music garland']
    ];
    for (const [key,en,ta,extra] of interests) {
      if (terms.every(word=>[key,en,ta,extra].join(' ').toLowerCase().includes(word)))
        links.unshift(el('a',{href:'experiences.html?category='+key},t(en,ta)+' →'));
    }
    const smart=suggestions(query,data);
    const combined=[...smart,...links.filter(a=>!smart.some(b=>b.href===a.href))];
    if(!combined.length)combined.push(el('a',{href:'aatruppadai.html'},t('Ask the travel companion →','ஆற்றுப்படையிடம் கேளுங்கள் →')));
    matches.replaceChildren(...combined,directory);
    if (!links.length&&!smart.length) matches.prepend(el('p',{},t('No matching places. Try a district.','இடங்கள் இல்லை. மாவட்டத்தைத் தேடுங்கள்.')));
  } catch {
    catalogue = undefined;
    if (version !== searchVersion) return;
    matches.replaceChildren(el('p', {}, t(
      'Search couldn’t load. Try again or browse the district guide.',
      'தேடலை ஏற்ற முடியவில்லை. மீண்டும் முயலுங்கள் அல்லது மாவட்டப் பட்டியலைப் பாருங்கள்.'
    )), directory);
  }
}
where.addEventListener('input',discover);
$('#destination').onsubmit = async event => {
  event.preventDefault();
  if (!where.value.trim()) return location.assign('districts.html');
  const pending=discover(),current=searchVersion;
  await pending;
  if(current===searchVersion)matches.querySelector('a')?.focus();
};
$('#destination').addEventListener('keydown', event => {
  if (event.key === 'Escape' && (matches.childElementCount || where.value)) {
    event.preventDefault();
    searchVersion++;
    matches.replaceChildren();
    where.focus();
    return;
  }
  if (!['ArrowDown', 'ArrowUp'].includes(event.key) || event.isComposing) return;
  const links = [...matches.querySelectorAll('a')];
  if (!links.length) return;
  const index = links.indexOf(event.target);
  if (index < 0 && event.target !== where) return;
  event.preventDefault();
  if (event.key === 'ArrowDown') links[Math.min(index + 1, links.length - 1)].focus();
  else if (index === 0) where.focus();
  else links.at(index < 0 ? -1 : index - 1).focus();
});

// Use the actual choices, without inferring nationality or storing the visitor's profile.
for(const starter of document.querySelectorAll('.trip-starter')){
  const hint=el('div',{class:'starter-hint','aria-live':'polite'});
  starter.after(hint);
  function recommend(){
    const {to,pace,interest,who}=Object.fromEntries(new FormData(starter));
    const name=starter.elements.namedItem('to').selectedOptions[0].textContent;
    const guides=['madurai','chennai','ooty','rameswaram'];
    const tips={
      madurai:t('Agree on one temple tower as a meeting point. The outer streets and palace are alternatives to entering the shrine.','ஒரு கோபுரத்தைச் சந்திப்பிடமாகத் தேர்ந்தெடுங்கள். வெளி வீதிகளையும் அரண்மனையையும் காணலாம்.'),
      chennai:t('Pair a morning on the coast with an indoor museum stop.','காலையில் கடற்கரை, பிறகு அருங்காட்சியகம்.'),
      ooty:t('Allow time for winding hill roads. Check railway tickets before planning around a train.','மலைப்பாதைக்கு நேரம் ஒதுக்குங்கள். மலை ரயில் பயணச்சீட்டை முன்பே சரிபார்க்கவும்.'),
      rameswaram:t('Keep a change of clothes handy if you plan to visit the bathing wells.','தீர்த்தக் கிணறுகளில் நீராட மாற்று உடை எடுத்துச் செல்லுங்கள்.'),
      kanyakumari:t('Plan a shore walk as a backup if ferries are unavailable.','படகு இல்லாவிட்டால் கடற்கரையில் நடைப்பயணம் செய்யலாம்.'),
      kanchipuram:t('Confirm workshop hours with a weaver before making the trip.','நெசவாளரிடம் நேரத்தை உறுதி செய்தபின் செல்லுங்கள்.')
    };
    const tip=pace==='gentle'?t('Allow seated breaks and confirm step-free access.','ஓய்வு நேரமும் படியற்ற வழியும் உறுதி செய்யுங்கள்.'):
      who==='abroad'?t('Save the destination pin for your driver.','ஓட்டுநருக்கு இடத்தைக் காட்ட வரைபடத்தில் சேமிக்கவும்.'):
      t('Allow a buffer before your return train or bus.','திரும்பும் ரயில் அல்லது பேருந்துக்குக் கூடுதல் நேரம் ஒதுக்குங்கள்.');
    const links=el('div',{class:'path-links'});
    if(guides.includes(to))links.append(el('a',{href:'guides/'+to+'.html'},name+t(' guide →',' வழிகாட்டி →')));
    if(interest==='culture'){
      const district=({ooty:'nilgiris',kanyakumari:'kanniyakumari',rameswaram:'ramanathapuram',kanchipuram:'kancheepuram'})[to]||to;
      links.append(el('a',{href:'experiences.html?district='+district},t('Check local experiences →','உள்ளூர் அனுபவங்கள் →')));
    }
    hint.replaceChildren(el('strong',{},name),el('p',{},tips[to]+' '+tip),links);
  }
  starter.onchange=recommend;
  recommend();
}
