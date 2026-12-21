import {el,$,t} from './dom.js';
import {nowInMadurai} from './hours.js';
import {nearbyOptions} from './time-fit.js';
import {timelineButton} from './travel-book.js';

const clock=m=>[Math.floor(m/60)%24,m%60].map(x=>String(x).padStart(2,'0')).join(':')+
  (m>=1440?t(' next day',' மறுநாள்'):'');
const locate=()=>new Promise((resolve,reject)=>{
  if (!navigator.geolocation) return reject();
  navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lng:p.coords.longitude}),reject,{timeout:9000,maximumAge:60000});
});

export function initNearby(regions,city,current) {
  const form=$('#near-form'), out=$('#near-out'), origin=$('#near-origin');
  const time=$('#near-time'), day=$('#near-day');
  const cache=new Map([[city.id,current]]);
  const now=()=>{
    const ist=nowInMadurai();
    time.value=clock(Math.round(ist.hour*60));
    day.value=String(ist.day);
  };
  for (const r of regions) origin.add(new Option(t(r.name,r.ta),r.id));
  origin.value=city.id;
  now();
  let revision=0;
  function clear() { revision++; out.replaceChildren(); }
  form.oninput=clear;
  form.addEventListener('outing',({detail:x})=>{
    clear();
    if(x.city)origin.value=x.city;
    else if(x.district||x.guide){
      if(!origin.querySelector('option[value=""]')){
        const choose=new Option(t('Select a starting point','தொடக்க இடம் தேர்வு'),'');
        choose.disabled=true;
        origin.prepend(choose);
        origin.required=true;
      }
      origin.value='';
    }
    const duration=$('#near-duration');
    if(x.duration>480)duration.value="480";
    if(x.duration>0&&x.duration<=480){
      if(![...duration.options].some(o=>Number(o.value)===x.duration))
        duration.add(new Option(x.duration/60+' h',String(x.duration)));
      duration.value=String(x.duration);
    }
    $('#near-pace').value=x.gentle?'gentle':'standard';
    $('#near-interest').value=x.interest;
    $('#access-note').hidden=!x.access;
  });
  form.dataset.ready='true';
  form.dispatchEvent(new Event('ready'));
  $('#near-now').onclick=()=>{clear(); now(); form.requestSubmit();};
  form.onsubmit=async event=>{
    event.preventDefault();
    const version=++revision;
    const id=origin.value;
    const gps=id==='gps';
    const interest=$('#near-interest').value;
    const start=time.valueAsNumber/60000;
    const minutes=Number($('#near-duration').value);
    const gentle=$('#near-pace').value==='gentle';
    const mode=$('#near-mode').value;
    const weekday=Number(day.value);
    let centre=regions.find(r=>r.id===id);
    out.textContent=t('Checking travel time and opening hours…','நேரத்தைச் சரிபார்க்கிறோம்…');
    try {
      if (gps) centre=await locate();
      if (version!==revision) return;
      if (!cache.has(id)) {
        const url=gps?'data/places.json':'data/cities/'+id+'.json';
        const response=await fetch(url);
        if (!response.ok) throw Error();
        cache.set(id,(await response.json()).places);
      }
      if (version!==revision) return;
      const list=nearbyOptions(cache.get(id),{origin:centre,day:weekday,start,minutes,mode,interest,gentle});
      // When no theme is preferred, show a mix before repeating a category.
      const themes=new Set();
      const varied=list.filter(r=>{
        if (themes.has(r.theme)) return false;
        themes.add(r.theme);
        return true;
      });
      const top=interest ? list.slice(0,3) : [...new Set([...varied,...list])].slice(0,3);
      const cards=top.map(r=>{
        const title=r.place.name;
        const schedule=clock(r.arrival)+' – '+clock(r.arrival+r.dwell);
        const trip=timelineButton('Nearby',[{title,detail:day.selectedOptions[0].text+' · '+schedule+' IST · '+r.place.area}]);
        trip.querySelector('button').textContent=t('Save outing','சேமி');
        return el('article',{class:'route-card'},
          el('small',{},r.match?t('Matches your interest','விருப்பத்திற்கேற்ப'):t('Nearby option','அருகில்'), ' · '+r.km.toFixed(1)+' km'),
          el('h3',{},el('a',{href:'places/'+r.place.id+'.html'},title)),
          el('b',{},schedule+' IST'),
          el('p',{class:'note'},r.place.hours),
          el('p',{},t(r.leg+' min each way · '+r.dwell+' min here', 'ஒரு வழி '+r.leg+' நிமி · இங்கே '+r.dwell+' நிமி')),
          el('p',{},t('Back by about ','திரும்பும் நேரம் ')+clock(start+r.total)+t(' including a '+r.buffer+' min buffer',' · '+r.buffer+' நிமி இடைவெளியுடன்')),
          trip);
      });
      const message=!top.length ? t('No listed stop fits. Try more time, a different start or another location.','நேரம் போதவில்லை. நேரத்தை அல்லது இடத்தை மாற்றவும்.') :
        interest && !top[0].match ? t('No exact interest match fits. Other options nearby','வேறு அருகிலுள்ள இடங்கள்') :
        t('Choose one outing · return by ','ஒரு இடம் தேர்ந்தெடுங்கள் · திரும்ப வேண்டிய நேரம் ')+clock(start+minutes);
      const params=new URLSearchParams({who:'state',interest,pace:gentle?'gentle':'standard'});
      if (!gps && ['madurai','rameswaram','kumbakonam','chennai','ooty','kanyakumari','coimbatore'].includes(id)) params.set('to',id);
      out.replaceChildren(el('h3',{},message),el('div',{class:'route-grid'},...cards),
        el('a',{class:'btn btn--ghost',href:'extend.html?'+params+(params.has('to')?'#ext-result':'')},
          t('Compare one more day →','மேலும் ஒரு நாள் →')));
      out.focus({preventScroll:true});
      out.scrollIntoView({block:'start'});
    } catch {
      if (version===revision) out.textContent=gps&&!centre ?
        t('Location unavailable. Choose a city centre instead.','இருப்பிடம் கிடைக்கவில்லை. நகரத்தைத் தேர்வு செய்யவும்.') :
        t('Could not load places. Check your connection and try again.','இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.');
    }
  };
}
