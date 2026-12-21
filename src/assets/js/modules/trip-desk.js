import {el,t} from './dom.js';
import {indiaDay,slotLabel} from './calendar.js';
import {formatHour} from './hours.js';
import {money} from './cost.js';

const field=(title,input)=>el('label',{class:'field'},title,input);
const button=(label,click)=>el('button',{class:'chip',type:'button',on:{click}},label);
const option=(value,text)=>el('option',{value:String(value)},text);
const note=text=>el('p',{},text);
const categories={
  cooking:/food|cook|eat|உணவு|சமையல்/,
  artisan:/craft|workshop|artis|weav|pottery|கைவினை/,
  village:/village|farm|கிராம/,
  culture:/music|dance|heritage|temple|cultur|கோயில்|இசை/
};

export function openings(offers,plan,index,guests,type,now=Date.now()){
  const date=plan.start;
  const stops=plan.schedule[index];
  const balance=plan.budget==null?Infinity:Math.floor(plan.budget/plan.days)-stops.reduce((n,s)=>n+s.cost,0);
  const results=[];
  for(const x of offers){
    if(!x.scheduled || !x.reviewed_at || !plan.sc.district?.id || x.district!==plan.sc.district.id ||
       x.capacity<guests || (type && type!==x.category)) continue;
    for(const slot of x.sessions||[]){
      const start=Date.parse(slot.starts_at);
      const midnight=Date.parse(date+'T00:00:00+05:30')+index*86400000;
      const hour=(start-midnight)/3600000;
      if(!(slot.remaining>=guests && start>now && hour>=0 && hour<24)) continue;
      const overlap=stops.some(s=>hour<s.hour+1 && hour+x.minutes/60>s.hour);
      const match=categories[x.category]?.test(plan.interests.toLowerCase());
      const over=x.price>balance;
      const pace=(plan.late && hour<12)||(plan.easy && (stops.length>=2 || x.minutes>90));
      const score=(match?2:0)-(over?4:0)-(overlap?8:0)-(pace?1:0);
      results.push({x,slot,start,score,match,overlap,over,pace});
    }
  }
  const seen=new Set();
  return results.sort((a,b)=>b.score-a.score||a.start-b.start)
    .filter(({x})=>!seen.has(x.id)&&seen.add(x.id)).slice(0,3);
}

export function tripDesk(plan,page,apply){
  const root=el('div',{id:'trip-desk'});
  const body=el('div',{class:'desk-body',tabindex:'-1',hidden:true});
  const days=()=>el('select',{},...plan.schedule.map((_,i)=>option(i,indiaDay(Date.parse(plan.start)+86400000*i))));
  const open=(...nodes)=>{
    body.hidden=false;
    body.replaceChildren(...nodes,button(t('Close','மூடு'),()=>{body.hidden=true;body.replaceChildren();}));
    body.focus({preventScroll:true});
    body.scrollIntoView({block:'nearest'});
  };
  function contact(){
    const address='hello@m2pnexus.com';
    const draft=el('textarea',{rows:5,maxlength:600});
    draft.value=t('Vanakkam, please help me plan my trip to ','வணக்கம், பயண உதவி தேவை. ')+
      (plan.sc.located?'Tamil Nadu':plan.sc.name)+' · '+plan.days+t(' day(s).',' நாட்கள்.')+
      (plan.easy?t(' I prefer a slower pace.',' மெதுவான பயணம் விருப்பம்.'):'')+'\n';
    const mail=el('a',{class:'btn'},t('Open email app','மின்னஞ்சலைத் திற'));
    draft.oninput=()=>mail.href='mailto:'+address+'?subject=Trip%20assistance&body='+encodeURIComponent(draft.value);
    draft.oninput();
    open(el('strong',{},'M2P Nexus · '+address),field(t('Edit your message','செய்தியை மாற்றவும்'),draft),
      note(t('Leave out private details. Send from your email app or copy the message to the address above. Replies come by email.','தனிப்பட்ட விவரங்களைத் தவிர்த்து உங்கள் மின்னஞ்சலில் அனுப்புங்கள். பதில் மின்னஞ்சலில் வரும்.')),mail);
  }
  function recover(){
    const day=days(),time=el('select',{},...[10,12,14,16,18].map(h=>option(h,formatHour(h))));
    time.value='12';
    const stop=el('select');
    const update=()=>stop.replaceChildren(...plan.schedule[+day.value].map(s=>option(s.place.id,formatHour(s.hour)+' · '+s.place.name)));
    day.onchange=update;
    update();
    const status=el('p',{role:'status'});
    const delay=()=>{
      const slots=plan.schedule[+day.value].filter(s=>s.hour<+time.value).map(s=>day.value+'-'+s.hour);
      if(!slots.length){status.textContent=t('No earlier visits to move.','முன்னதாக இடங்கள் இல்லை.');return;}
      apply({...plan,freeSlots:[...(plan.freeSlots||[]),...slots]});
    };
    open(note(t('Rebuild your route and compare changes. Undo restores the previous plan. Bookings stay unchanged.','திட்டத்தை மாற்றி ஒப்பிடலாம். முன்பதிவுகள் மாறாது.')),
      field(t('Travel day','பயண நாள்'),day),field(t('Delayed? Start after · IST','தாமதமா? தொடக்க நேரம்'),time),
      button(t('Free earlier hours','முந்தைய நேரங்களை விடு'),delay),
      field(t('Closed or inaccessible stop','மூடிய இடம்'),stop),
      button(t('Find a replacement','மாற்று இடம் தேடு'),()=>{
        const selected=plan.schedule[+day.value].find(s=>String(s.place.id)===stop.value);
        if(selected)apply({...plan,excluded:[...(plan.excluded||[]),selected.place.id]});
        else status.textContent=t('Choose a day with visits.','இடங்கள் உள்ள நாளைத் தேர்வு செய்யவும்.');
      }),status);
  }
  function check(query=''){
    const day=days(),guests=el('select',{},...Array.from({length:30},(_,i)=>option(i+1,i+1)));
    const type=el('select',{},option('',t('All experiences','அனைத்தும்')),option('artisan',t('Crafts','கைவினை')),
      option('cooking',t('Cooking','சமையல்')),option('village',t('Village','கிராமம்')),option('culture',t('Culture','பண்பாடு')));
    type.value=Object.keys(categories).find(k=>categories[k].test(query))||'';
    const output=el('div',{role:'status'});
    let request;
    const clear=()=>{request?.abort();output.replaceChildren();};
    day.onchange=guests.onchange=type.onchange=clear;
    async function refresh(){
      clear();
      const controller=request=new AbortController();
      const timer=setTimeout(()=>controller.abort(),9000);
      output.append(note(t('Checking partner sessions…','நேரங்களைத் தேடுகிறோம்…')));
      try{
        if(!navigator.onLine)throw new Error('offline');
        const {publicSessions}=await import('./online.js');
        const offers=await publicSessions(controller.signal);
        if(request!==controller || !output.isConnected)return;
        const rows=openings(offers,plan,+day.value,+guests.value,type.value);
        output.replaceChildren(note(rows.length?t('Open when checked. Allow travel time. A request does not reserve seats.','பயண நேரம் சேர்க்கவும். கோரிக்கை இடத்தை உறுதி செய்யாது.'):
          t('No matching verified times. Try another day or ask our team.','பொருந்தும் நேரம் இல்லை. வேறு நாளை முயலவும்.')));
        for(const {x,slot,match,overlap,over,pace} of rows){
          const params=new URLSearchParams({district:x.district,category:x.category,listing:x.id,slot:slot.id,party:guests.value});
          output.append(el('article',{},el('strong',{},x.title+' · '+x.provider),
            note(x.locality+' · '+slotLabel(slot)+' · '+x.minutes+t(' min',' நிமி')),
            note(money(x.price*+guests.value)+t(' total · ',' மொத்தம் · ')+slot.remaining+t(' seats left',' இடங்கள்')),
            note([match&&t('Matches your interests','விருப்பத்திற்கு ஏற்றது'),overlap?t('Overlaps a planned stop','நேரம் மோதுகிறது'):t('No stop overlaps','நேரம் மோதவில்லை'),
              over&&t('Above daily allowance','தினசரி வரம்புக்கு மேல்'),pace&&t('Adjust your pace','வேகத்தை மாற்றவும்')].filter(Boolean).join(' · ')),
            el('a',{href:page('experiences.html?'+params+'#market')},t('Review session →','நேரம் பார்க்க →'))));
        }
      }catch{
        if(request===controller)output.replaceChildren(note(t('Cannot verify times. Reconnect and check again. Your itinerary still works.','நேரத்தை உறுதி செய்ய முடியவில்லை. இணையத்தில் மீண்டும் முயலவும்.')));
      }finally{clearTimeout(timer);}
    }
    open(el('strong',{},(plan.sc.district?.name||plan.sc.name)+t(' · Verified partners',' · சரிபார்த்த பங்காளிகள்')),
      field(t('Day · IST','நாள்'),day),field(t('Guests','பயணிகள்'),guests),field(t('Activity','அனுபவம்'),type),
      button(t('Check times','நேரம் தேடு'),refresh),output,button(t('Ask our team','குழு உதவி'),contact));
    refresh();
  }
  root.append(el('div',{class:'chips'},button(t('Partner times','பங்காளர் நேரம்'),()=>check()),
    button(t('Fix my day','திட்டம் மாற்று'),recover),button(t('Human help','மனித உதவி'),contact)),body);
  return {root,handle(q){
    if(/human (help|support|assistance)|talk to (a |an )?(human|person|agent)|contact (the )?team|மனித உதவி/.test(q))contact();
    else if(/delayed|running late|missed my|is closed|fix my day|தாமதம்|மூடப்பட்டது/.test(q))recover();
    else if(/partner times|availability|available sessions|cooking class|artisan workshop|பங்காளர் நேரம்/.test(q))check(q);
    else return false;
    return true;
  }};
}
