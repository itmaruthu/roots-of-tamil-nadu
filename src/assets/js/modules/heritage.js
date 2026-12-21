import {el,t} from './dom.js';
import {villageReport} from './family-service.js';

const note=text=>el('p',{class:'note'},text);
const btn=(text,click)=>el('button',{type:'button',class:'chip',on:{click}},text);
const field=(text,input)=>el('label',{class:'field'},text,input);
const date=value=>new Date(value).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium'});
const title=t('Family heritage book','குடும்ப மரபு நூல்');

export function milestones(r){
  const names=[t('Enquiry received','கோரிக்கை பெறப்பட்டது'),t('Researcher assigned','ஆய்வாளர் நியமனம்'),
    t('Local research started','ஊர் ஆய்வு தொடக்கம்'),t('Submitted for review','சரிபார்ப்புக்கு அனுப்பப்பட்டது'),
    t('Report released','அறிக்கை வெளியிடப்பட்டது')];
  const dates=r.premium.milestones||[r.created_at];
  const current=['received','assigned','research','review','released'].indexOf(r.stage);
  return el('details',{class:'heritage-panel'},el('summary',{},t('Research milestones','ஆய்வு நிலைகள்')+' · '+(current+1)+'/5'),
    r.premium.indicative_inr&&note(t('Proposed service fee ','முன்மொழியப்பட்ட கட்டணம் ')+'₹'+r.premium.indicative_inr.toLocaleString('en-IN')),
    el('ol',{class:'milestone-list'},names.map((name,i)=>el('li',{'aria-current':current===i?'step':null},
      (i<=current?'✓ ':'')+name,dates[i]&&el('small',{},date(dates[i]))))));
}

function book(r,notes,name){
  const cover=el('header',{},el('p',{},'M2P Nexus · Roots of Tamil Nadu'),el('h2',{},name||title),
    el('p',{},r.village+' · '+r.district),note(t('Private family edition','தனிப்பட்ட குடும்பப் பதிப்பு')));
  const memories=el('section',{},el('h3',{},t('In our own words','எங்கள் நினைவுகள்')),
    note(t('Shared recollections · Unverified','குடும்ப நினைவுகள் · சரிபார்க்கப்படாதவை')),
    notes.map(n=>el('article',{},el('small',{},date(n.at)),el('p',{},n.body))));
  return el('main',{class:'heritage-pages'},cover,notes.length>0&&memories,villageReport(r,false));
}
function download(pages){
  const doc=document.implementation.createHTMLDocument(title);
  doc.head.prepend(el('meta',{charset:'utf-8'}),el('meta',{name:'viewport',content:'width=device-width,initial-scale=1'}));
  doc.head.append(el('style',{},`
    body{margin:auto;max-width:43rem;padding:5%;color:#382329;background:#fffbf2;font:1.1rem/1.65 Georgia,serif;overflow-wrap:anywhere}
    header{padding:12% 5%;text-align:center;border:double 6px #ad7733}
    h2,h3,strong{color:#782335}h2{font-size:2rem}h3{font-size:1.6rem}
    p{white-space:pre-wrap}section,article{margin:2rem 0}article div,section article{border-top:1px solid #ad7733;padding-top:1rem;break-inside:avoid}
    @media print{section,.village-report{break-before:page}body{background:white}}
  `));
  doc.body.append(pages);
  const url=URL.createObjectURL(new Blob(['<!doctype html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
  el('a',{href:url,download:'private-family-heritage.html'}).click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function call(db,operation,room_id=null,entry=null){
  const {data,error}=await db.rpc('family_room',{operation,room_id,entry});
  if(error||!data)throw Error();
  return data;
}
const failure=()=>t('Unable to confirm access or save. Check the account, invitation and connection, then refresh.','அனுமதி, அழைப்பு மற்றும் இணைய இணைப்பைச் சரிபார்த்து புதுப்பிக்கவும்.');
const privacy=()=>note(t('Everyone in this room can read the memories. The organiser can save them in a book. Share only with permission. Leave out private addresses, contact details and names of living people.','அறையில் உள்ள அனைவரும் நினைவுகளைப் படிக்கலாம். ஏற்பாட்டாளர் நூலில் சேமிக்கலாம். அனுமதியுடன் பகிரவும். முகவரி, தொடர்பு, உயிருடன் இருப்போரின் பெயர் வேண்டாம்.'));

export function familyRoom(db,id,r=null){
  const panel=el('details',{class:'heritage-panel family-room'});
  const status=el('p',{role:'status',tabindex:'-1'});
  const body=el('div',{class:'heritage-body'});
  panel.append(el('summary',{},r?t('Private family room & heritage book','குடும்ப அறை மற்றும் மரபு நூல்'):t('Shared room · ','பகிர்ந்த அறை · ')+id.slice(0,8)),status,body);
  let busy=false;
  async function refresh(operation='read',value=null){
    if(busy)return;
    busy=true;body.inert=true;
    status.textContent=t('Checking access…','சரிபார்க்கிறது…');
    try{
      if(operation!=='read')await call(db,operation,id,value);
      if(operation==='leave'){panel.remove();return;}
      const data=await call(db,'read',id);
      if(!panel.isConnected||!panel.open)return;
      if(!Array.isArray(data.notes))throw Error();
      draw(data);
      status.textContent=operation==='read'?'':t('Updated','புதுப்பிக்கப்பட்டது');
      if(operation!=='read'){
        status.focus({preventScroll:true});
        status.scrollIntoView({block:'start',behavior:'instant'});
      }
    }catch{body.replaceChildren(btn(t('Retry','மீண்டும்'),()=>refresh()));status.textContent=failure();}
    finally{busy=false;body.inert=false;}
  }
  panel.ontoggle=()=>{if(panel.open)refresh();else body.replaceChildren();};
  function draw({owner,members,notes}){
    const actions=el('div',{class:'memory-actions'},btn(t('Refresh memories','புதுப்பி'),()=>refresh()));
    body.replaceChildren(note(t('Only shared memories appear here. Your research request and report stay separate.','பகிர்ந்த நினைவுகள் மட்டும். ஆய்வு மற்றும் அறிக்கை தனியாக இருக்கும்.')),actions);
    const revoke=()=>confirm(t('Remove access and all their notes? Previously saved copies cannot be recalled.','அனுமதி மற்றும் நினைவுகளை நீக்கவா? சேமித்த பிரதிகளை மீட்க இயலாது.'));
    if(owner){
      const email=el('input',{type:'email',required:true,maxlength:254,autocomplete:'off',placeholder:'relative@example.com'});
      const invite=el('form',{class:'heritage-body'},field(t('Relative’s verified account email','உறவினரின் உறுதியான மின்னஞ்சல்'),email),
        el('button',{class:'btn',type:'submit'},t('Create private invitation','தனிப்பட்ட அழைப்பு உருவாக்கு')));
      invite.onsubmit=e=>{e.preventDefault();refresh('invite',email.value.trim());};
      body.append(invite,note(t('Send the code privately yourself. No email is sent. The recipient signs in on Find your roots and selects Join a family room. Codes expire after seven days. Up to 12 invitations or members.','குறியீட்டைத் தனியாக அனுப்புங்கள். தானியங்கி மின்னஞ்சல் இல்லை. ஏழு நாட்களில் காலாவதி. 12 பேர் வரை.')));
      for(const m of members){
        const line=el('div',{class:'room-entry'},el('strong',{},m.email));
        if(m.accepted)line.append(note(t('Joined','இணைந்தார்')));
        else if(Date.parse(m.expires)<=Date.now())line.append(note(t('Expired','காலாவதியானது')));
        else line.append(field(t('Invitation code · expires ','அழைப்புக் குறியீடு · முடிவு ')+date(m.expires),
          el('input',{readonly:true,value:m.id,on:{focus:e=>e.target.select()}})));
        line.append(btn(t('Revoke access','அனுமதி நீக்கு'),()=>{if(revoke())refresh('remove',m.id);}));
        body.append(line);
      }
    }else actions.append(btn(t('Leave and delete my memories','நினைவுகளை அழித்து வெளியேறு'),()=>{
      if(confirm(t('Leave and remove your contributions?','வெளியேறி நினைவுகளை நீக்கவா?')))refresh('leave');
    }));
    const input=el('textarea',{required:true,maxlength:800,rows:3,placeholder:t('I remember the jasmine stalls by the tank…','குளத்தருகில் மல்லிகைக் கடைகள்…')});
    const writer=el('form',{class:'heritage-body',autocomplete:'off'},privacy(),field(t('Share a memory','நினைவைப் பகிருங்கள்'),input),
      el('button',{type:'submit',class:'btn'},t('Add to room','அறையில் சேர்')));
    writer.onsubmit=e=>{e.preventDefault();if(input.value.trim())refresh('write',input.value.trim());};
    body.append(writer);
    const selected=new Set();
    const preview=el('div',{class:'book-preview'});
    const include=owner&&r?.premium.report;
    for(const n of notes){
      const check=el('input',{type:'checkbox',on:{change:e=>{
        if(e.target.checked)selected.add(n.id);else selected.delete(n.id);
        preview.replaceChildren();
      }}});
      body.append(el('article',{class:'room-entry'},el('small',{},date(n.at)+' · '+(n.mine?t('You','நீங்கள்'):n.byOwner?t('Organiser','ஏற்பாட்டாளர்'):t('Relative','உறவினர்'))),
        el('p',{},n.body),include&&el('label',{class:'service-check'},check,t('Include in book','நூலில் சேர்')),
        (owner||n.mine)&&btn(t('Delete memory','நினைவை நீக்கு'),()=>{if(confirm(t('Delete this memory?','நீக்கவா?')))refresh('delete',n.id);})));
    }
    if(!owner)return;
    if(!include){body.append(note(t('Your book becomes available when M2P Nexus releases the report.','அறிக்கை வெளியானதும் நூலை உருவாக்கலாம்.')));return;}
    const name=el('input',{maxlength:80,placeholder:title,on:{input:()=>preview.replaceChildren()}});
    const build=async save=>{
      if(busy)return;
      busy=true;body.inert=true;
      try{
        const fresh=await call(db,'read',id);
        if(!body.isConnected||!panel.open||!fresh.owner)return;
        const pages=book(r,fresh.notes.filter(n=>selected.has(n.id)),name.value.trim());
        if(save)download(pages);
        else {const content=el('div',{class:'heritage-pages'});content.append(...pages.children);preview.replaceChildren(content);}
      }catch{status.textContent=failure();body.replaceChildren();}
      finally{busy=false;body.inert=false;}
    };
    body.append(el('h3',{},title),field(t('Book title','நூலின் தலைப்பு'),name),
      note(t('Includes the reviewed report and only the memories you tick. Save on a private device. Open the HTML file and print to PDF.','அறிக்கையும் தேர்ந்தெடுத்த நினைவுகளும் மட்டும். தனிப்பட்ட சாதனத்தில் சேமித்து PDF ஆக அச்சிடலாம்.')),
      btn(t('Preview book','முன்னோட்டம்'),()=>build(false)),btn(t('Download heritage book','மரபு நூலைப் பதிவிறக்கு'),()=>build(true)),preview);
  }
  return panel;
}

export function joinRooms(db){
  const code=el('input',{required:true,maxlength:36,autocomplete:'off',autocapitalize:'none'});
  const feedback=el('p',{role:'status'}),rooms=el('div',{class:'heritage-body'});
  const send=el('button',{type:'submit',class:'btn'},t('Join room','இணைக'));
  const form=el('form',{class:'heritage-body'},field(t('Invitation code','அழைப்புக் குறியீடு'),code),send,feedback);
  const panel=el('details',{class:'heritage-panel join-room'},el('summary',{},t('Join a family room or view shared memories','குடும்ப அறையில் இணைய அல்லது நினைவுகளைப் பார்க்க')),form,rooms);
  async function load(join){
    send.disabled=true;
    try{
      if(join)await call(db,'join',code.value.trim());
      const list=await call(db,'list');
      if(!panel.isConnected||!panel.open)return;
      rooms.replaceChildren(...list.map(x=>familyRoom(db,x.id)));
      feedback.textContent=list.length?'':t('No shared rooms yet.','பகிர்ந்த அறைகள் இல்லை.');
      if(join)code.value='';
    }catch{feedback.textContent=failure();}
    finally{send.disabled=false;}
  }
  panel.ontoggle=()=>{if(panel.open)load(false);else{rooms.replaceChildren();code.value='';}};
  form.onsubmit=e=>{e.preventDefault();load(true);};
  return panel;
}
