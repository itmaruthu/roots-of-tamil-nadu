import {el,t} from './dom.js';
import {money} from './cost.js';

// ISO date inputs represent local India dates regardless of the visitor's browser zone.
export const indiaTime=value=>new Date(new Date(value).getTime()+19800000).toISOString().slice(0,16);
export const indiaDay=value=>indiaTime(value).slice(0,10);
export const slotLabel=s=>new Date(s.starts_at).toLocaleString('en-IN',{
  day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'
})+' IST';
const field=(label,input)=>el('label',{class:'field'},label,input);
const note=text=>el('p',{class:'note'},text);
const button=(label,fn)=>el('button',{type:'button',class:'chip',on:{click:fn}},label);

export function inventory(db){
  const list=el('div',{class:'slot-grid'});
  const status=el('p',{role:'status'});
  const reload=button(t('Refresh calendar','நாட்காட்டியைப் புதுப்பி'),()=>load());
  const day=el('input',{type:'date',min:indiaDay(Date.now()),max:indiaDay(Date.now()+365*86400000)});
  const schedule=el('div',{class:'slot-day','aria-live':'polite'});
  let listings=[];
  function viewDay(){
    schedule.replaceChildren();
    if(!day.value)return;
    const items=listings.flatMap(x=>x.sessions.filter(s=>indiaDay(s.starts_at)===day.value)
      .map(s=>({s,x}))).sort((a,b)=>Date.parse(a.s.starts_at)-Date.parse(b.s.starts_at));
    if(!items.length)schedule.append(note(t('No upcoming sessions on this day.','இந்த நாளில் நிகழ்வு இல்லை.')));
    for(const {s,x} of items){
      const open=!x.available||s.paused?0:s.seats-s.held;
      schedule.append(el('div',{},el('strong',{},indiaTime(s.starts_at).slice(11)+' IST · '+x.title),
        note(x.provider+' · '+open+t(' open · ',' காலி · ')+s.held+t(' reserved',' முன்பதிவு'))));
    }
  }
  day.onchange=viewDay;
  const box=el('section',{class:'inventory'},el('h3',{},t('Session inventory','நிகழ்வு இருப்பு')),
    note(t('All times are in India. Publishing the first session switches this listing from flexible enquiries to scheduled times. Pausing keeps existing reservations.','இந்திய நேரம். முதல் நிகழ்வைச் சேர்த்த பின் பட்டியலிட்ட நேரங்களை மட்டுமே கோரலாம். இடைநிறுத்தினாலும் முன்பதிவுகள் தொடரும்.')),
    el('div',{class:'slot-toolbar'},field(t('Daily schedule · IST','தினசரி அட்டவணை'),day),reload),schedule,status,list);
  let busy=false;
  async function load(change){
    if(busy)return;
    busy=true;
    reload.disabled=true;
    list.inert=true;
    status.textContent=t('Checking calendar…','சரிபார்க்கிறது…');
    let saved=false;
    try{
      if(change){
        const {data}=await db.rpc('market_schedule',change).throwOnError();
        if(!data){
          status.textContent=t('Could not save. Check approval, overlapping times, reserved seats and the one-year limit.','அனுமதி, நேரம், இருப்பு மற்றும் ஓராண்டு வரம்பைச் சரிபார்க்கவும்.');
          return;
        }
        saved=true;
      }
      const {data}=await db.rpc('market_inventory').throwOnError();
      if(!Array.isArray(data))throw Error();
      const all=data.flatMap(x=>x.sessions);
      listings=data;
      viewDay();
      const held=all.reduce((n,s)=>n+s.held,0);
      const available=data.filter(x=>x.available).flatMap(x=>x.sessions).reduce((n,s)=>n+(s.paused?0:s.seats-s.held),0);
      status.textContent=data.length?(saved?t('Saved · ','சேமிக்கப்பட்டது · '):'')+
        data.length+t(' listings · ',' பட்டியல்கள் · ')+available+t(' seats open · ',' காலி இடங்கள் · ')+held+t(' reserved',' முன்பதிவு'):
        t('No published listings. M2P Nexus must review and publish an experience first.','முதலில் M2P Nexus அனுமதி அளித்து வெளியிட வேண்டும்.');
      list.replaceChildren(...data.map(editor));
    }catch{
      if(saved){listings=[];list.replaceChildren();viewDay();}
      status.textContent=t('Refresh to verify the latest availability before editing again.','புதுப்பித்து இருப்பைச் சரிபார்க்கவும்.');
    }finally{busy=false;reload.disabled=false;list.inert=false;}
  }
  function editor(x){
    const when=el('input',{type:'datetime-local',required:true,min:indiaTime(Date.now()+60000),max:indiaTime(Date.now()+365*86400000)});
    if(day.value)when.value=day.value+'T10:00';
    const seats=el('input',{type:'number',required:true,min:1,max:x.capacity,value:x.capacity});
    const save=(starts,n,paused)=>{
      day.value=indiaDay(starts);
      viewDay();
      return load({listing:x.id,starts,capacity_limit:n,stop_sales:paused});
    };
    const create=el('form',{class:'slot-editor'},field(t('Start · IST','தொடக்கம் · இந்திய நேரம்'),when),
      field(t('Seats','இடங்கள்'),seats),el('button',{type:'submit',class:'btn'},t('Add session','நேரம் சேர்')));
    create.onsubmit=e=>{
      e.preventDefault();
      if(x.sessions.some(s=>indiaTime(s.starts_at)===when.value)){
        status.textContent=t('Time already listed. Edit its seats below.','நேரம் உள்ளது. கீழே மாற்றவும்.');return;
      }
      save(when.value+'+05:30',seats.valueAsNumber,false);
    };
    const card=el('article',{class:'panel'},el('h4',{},x.title),note(x.provider+' · '+x.minutes+t(' min · ',' நிமி · ')+money(x.price)+t(' per guest',' ஒரு நபருக்கு')),
      !x.available&&note(t('Hidden while partner unavailable','பங்காளி தயாராகும் வரை மறைக்கப்பட்டது')),create);
    for(const s of x.sessions){
      const limit=el('input',{type:'number',min:Math.max(1,s.held),max:x.capacity,required:true,value:s.seats});
      const row=el('form',{class:'slot-editor'},
        el('strong',{},slotLabel(s)),note((s.paused?t('Paused','இடைநிறுத்தம்'):s.held===s.seats?t('Full','நிறைந்தது'):t('Scheduled','திட்டமிட்டது'))+' · '+s.held+'/'+s.seats+t(' reserved',' முன்பதிவு')),
        field(t('Total seats','மொத்த இடங்கள்'),limit),el('button',{class:'chip',type:'submit'},t('Save seats','சேமி')),
        button(s.paused?t('Reopen','மீண்டும் திற'):t('Pause','இடைநிறுத்து'),()=>save(s.starts_at,s.seats,!s.paused)));
      row.onsubmit=e=>{e.preventDefault();save(s.starts_at,limit.valueAsNumber,s.paused);};
      card.append(row);
    }
    return card;
  }
  load();
  return box;
}

export function partnerCalendar(db){
  const panel=el('details',{class:'slot-partner'},el('summary',{},t('Manage experience calendar','நிகழ்வு நாட்காட்டி')));
  panel.ontoggle=()=>{if(panel.open&&panel.childElementCount===1)panel.append(inventory(db));};
  return panel;
}
