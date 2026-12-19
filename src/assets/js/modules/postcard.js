import {el,$,t} from './dom.js';
import {familyBook} from './family-book.js';
import {saveCard,shareCard} from './rootscard.js';

const palace=new URL('../../../assets/img/places/kanadukathan-chettinad-palace.webp',import.meta.url);
const sample={place:'Kanadukathan',family:'The Raman family',note:'“Paati used to draw this street in the air. Today I walked it holding her hand.”'};
const btn=(id,label,click)=>el('button',{type:'button',id,class:'btn btn--ghost',on:{click}},label);
const field=(label,input)=>el('label',{class:'field'},label,input);

function paint(canvas,card,image,illustration=false) {
  // Fit family photos between the masthead and caption without clipping either edge.
  const fullPhoto=image?.naturalWidth && !illustration;
  const photoHeight=fullPhoto ? Math.max(360,Math.min(1320,Math.round(1152*image.naturalHeight/image.naturalWidth))) : 0;
  const offset=fullPhoto ? photoHeight-229 : 0;
  if(canvas.height!==940+offset) canvas.height=940+offset;
  const c=canvas.getContext('2d');
  const font='"Hind Madurai", sans-serif';
  const display='"Bodoni Moda", "Noto Serif Tamil", Georgia, serif';
  c.fillStyle='#fff4d9';c.fillRect(0,0,1200,canvas.height);
  c.fillStyle='#492031';c.fillRect(24,24,1152,505+offset);
  if(fullPhoto) {
    const scale=Math.min(1152/image.naturalWidth,photoHeight/image.naturalHeight);
    const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
    c.drawImage(image,600-width/2,100+(photoHeight-height)/2,width,height);
  } else if(image?.naturalWidth) {
    const scale=Math.max(1152/image.width,505/image.height);
    const w=1152/scale,h=505/scale;
    c.drawImage(image,(image.width-w)/2,(image.height-h)/2,w,h,24,24,1152,505);
  } else {
    c.fillStyle='#f3bc70';c.beginPath();c.arc(831,221,130,0,Math.PI*2);c.fill();
    for(const [offset,color] of [[0,'#ae5642'],[80,'#742939']]){
      c.fillStyle=color;c.beginPath();c.moveTo(24,230+offset);
      c.bezierCurveTo(400,40+offset,640,450+offset,1176,166+offset);
      c.lineTo(1176,529);c.lineTo(24,529);c.fill();
    }
  }
  const shade=c.createLinearGradient(0,100,0,530);
  shade.addColorStop(0,'#21081033');shade.addColorStop(1,'#210810fa');
  if(!fullPhoto) {c.fillStyle=shade;c.fillRect(24,24,1152,505);}
  c.fillStyle='#411321';c.fillRect(24,24,420,76);
  c.fillStyle='#ffdb91';c.font='600 28px '+font;c.fillText('ROOTS OF TAMIL NADU',60,73);
  c.save();
  c.translate(0,offset);
  c.font=(fullPhoto?'500 68px ':'500 85px ')+display;c.fillStyle='#fff6df';
  c.fillText(card.place || t('Our village','நம் ஊர்'),66,fullPhoto?416:396,1060);
  c.font='500 40px '+font;c.fillText(card.family || t('Our family','நம் குடும்பம்'),70,fullPhoto?484:480,1055);
  c.fillStyle='#521c2c';
  const text=card.note || t('A memory for the next generation','அடுத்த தலைமுறைக்கு ஒரு நினைவு');
  let lines=[],size=52;
  for(;size>=22;size-=2){
    c.font='500 '+size+'px '+font;
    lines=[''];
    const words=text.trim().split(/\s+/);
    for(const word of words){
      const joined=(lines.at(-1)+' '+word).trim();
      if(lines.at(-1) && c.measureText(joined).width>1050) lines.push(word);
      else lines[lines.length-1]=joined;
    }
    if(lines.length*size*1.48<=248)break;
  }
  c.textAlign='center';
  lines.forEach((line,i)=>c.fillText(line,600,674+(i-(lines.length-1)/2)*size*1.48,1050));
  c.fillStyle='#b88945';c.fillRect(75,822,1050,2);
  c.font='500 32px '+font;c.fillStyle='#7a2a33';
  c.fillText('யாதும் ஊரே   ·   Every place is home',600,887);
  c.restore();
  canvas.setAttribute('aria-label',[card.place,card.family,text].filter(Boolean).join(' · '));
}

export function initPostcard() {
  const root=$('#living-card');
  const params=new URLSearchParams(location.search);
  if(params.has('pitch')) {
    if(params.get('pitch')==='9') finale(root);
    return;
  }
  const place=el('input',{id:'card-place',placeholder:t('e.g. Kanadukathan','எ.கா. கானாடுகாத்தான்'),maxlength:60,autocomplete:'off'});
  const family=el('input',{id:'card-family',placeholder:t('e.g. With love, Amma and Appa','எ.கா. அன்புடன், அம்மாவும் அப்பாவும்'),maxlength:60,autocomplete:'off'});
  const note=el('textarea',{id:'card-note',
    placeholder:t('Remember how Paati taught us to draw our first kolam on the doorstep before sunrise?',
      'விடியும் முன் வாசலில் பாட்டி நமக்கு முதன்முதலாகக் கோலம் போடக் கற்றுத் தந்தது நினைவிருக்கிறதா?'),
    maxlength:160,rows:4,required:true,autocomplete:'off',spellcheck:'false'});
  const photo=el('input',{type:'file',id:'card-photo',accept:'image/jpeg,image/png,image/webp'});
  const voice=el('input',{type:'file',id:'card-voice',accept:'audio/*'});
  const player=el('audio',{controls:true,hidden:true,preload:'metadata'});
  const preview=el('canvas',{width:1200,height:940,role:'img',class:'family-print'});
  const status=el('p',{class:'note',role:'status'});
  const consent=el('input',{type:'checkbox',id:'card-permission'});
  let image,voiceUrl,version=0;
  function draft() {
    return {place:place.value.trim(),family:family.value.trim(),note:note.value.trim(),date:new Date().toLocaleDateString('en-IN')};
  }
  function refresh() {
    note.setCustomValidity(note.value && !note.value.trim()?t('Write a memory first.','நினைவை எழுதுங்கள்.'):'');
    consent.checked=false;
    status.textContent='';
    paint(preview,draft(),image);
  }
  function clearMedia(){
    version++;image=null;photo.value='';voice.value='';
    player.pause();player.removeAttribute('src');player.hidden=true;
    if(voiceUrl)URL.revokeObjectURL(voiceUrl);
    voiceUrl=null;
  }
  function load(entry={}) {
    clearMedia();
    place.value=entry.place||'';family.value=entry.family||'';note.value=entry.note||'';
    refresh();
  }
  for(const input of [place,family,note])input.oninput=refresh;
  photo.onchange=()=>{
    const id=++version;
    const file=photo.files[0];
    image=null;refresh();
    if(!file)return;
    const fail=()=>{if(id===version)status.textContent=t('Choose a JPG, PNG or WebP under 10 MB.','10 MB வரை JPG, PNG, WebP படம் தேவை.');};
    if(file.size>10000000||!['image/jpeg','image/png','image/webp'].includes(file.type))return fail();
    const reader=new FileReader();
    reader.onerror=fail;
    reader.onload=()=>{
      const img=new Image();
      img.onerror=fail;
      img.onload=()=>{if(id===version){image=img;refresh();}};
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  };
  voice.onchange=()=>{
    player.pause();
    if(voiceUrl)URL.revokeObjectURL(voiceUrl);
    const file=voice.files[0];
    player.hidden=!file;
    if(file)player.src=voiceUrl=URL.createObjectURL(file);
  };
  async function send(share) {
    if(!note.value.trim()){note.focus();note.reportValidity();return;}
    if(!consent.checked){
      status.textContent=t('Review the postcard and tick the permission box first.','அட்டையைச் சரிபார்த்து அனுமதி அளிக்கவும்.');
      consent.focus();return;
    }
    try {
      const result=share?await shareCard(preview,'our-homecoming',''):await saveCard(preview,'our-homecoming');
      status.textContent=result==='cancelled'?t('Cancelled','ரத்து செய்யப்பட்டது'):result==='shared'?t('Shared','பகிரப்பட்டது'):t('Image download requested.','படம் பதிவிறக்கப்படுகிறது.');
    }catch{status.textContent=t('Unable to export this image.','படத்தைச் சேமிக்க இயலவில்லை.');}
  }
  const moment=el('dialog',{id:'family-moment','aria-label':t('Family postcard','குடும்ப அட்டை')});
  const close=btn('close-moment',t('Close','மூடு'),()=>moment.close());
  const together=btn('show-moment',t('View together','சேர்ந்து பாருங்கள்'),()=>{
    moment.replaceChildren(close,preview,player);
    moment.showModal();
    close.focus();
  });
  moment.onclose=()=>{
    player.pause();
    print.prepend(preview);
    editor.querySelector('.card-media').append(player);
    together.focus();
  };
  window.addEventListener('pagehide',()=>moment.close());
  const editor=el('div',{class:'card-editor'},
    field(t('Village or town','ஊர்'),place),field(t('Signature · optional','கையொப்பம் · விருப்பம்'),family),
    field(t('What should the children remember? · 160 characters','குழந்தைகள் நினைவில் கொள்ள வேண்டியது · 160 எழுத்துகள்'),note),
    el('details',{class:'card-media'},el('summary',{},t('Add a photo or voice clip','படம் அல்லது குரல் சேர்க்க')),
      el('p',{class:'note'},t('Ask permission first. Media stays in this draft. Only the photo appears in the image.','முதலில் அனுமதி பெறுங்கள். அட்டையில் படம் மட்டும் வரும்.')),
      field(t('Family photo','குடும்பப் படம்'),photo),field(t('Listen together · local audio','குரல் பதிவு'),voice),player),
    familyBook(()=>{if(!note.value.trim()){note.focus();note.reportValidity();}return draft();},load,load),
    btn('card-clear',t('Clear draft','வரைவை அழி'),()=>load()));
  const print=el('div',{class:'card-print'},preview,together,
    field(t('I have permission to export the visible text and photo. The image is unencrypted.','உரை, படத்தைப் பகிர அனுமதி உள்ளது. படம் மறையாக்கப்படவில்லை.'),consent),
    el('div',{class:'memory-actions'},btn('card-save',t('Save image','படத்தை சேமி'),()=>send(false)),
      btn('card-share',t('Share image','பகிரவும்'),()=>send(true))),status);
  root.append(el('h2',{},t('Living Family Postcard','குடும்ப நினைவு அட்டை')),
    el('p',{},t('Write a few words in Tamil or English. Nothing is uploaded.','தமிழிலோ ஆங்கிலத்திலோ எழுதுங்கள். எதுவும் பதிவேற்றப்படாது.')),
    el('div',{class:'postcard-layout'},editor,print),moment);
  root.hidden=false;
  refresh();
  document.fonts.ready.then(()=>paint(preview,draft(),image));
  return destination=>{
    if(!place.value) {place.value=destination;refresh();}
    root.scrollIntoView({block:'start'});
    note.focus({preventScroll:true});
  };
}

async function finale(root){
  const canvas=el('canvas',{width:1200,height:940,role:'img',class:'family-print'});
  const photo=new Image();
  photo.src=palace.href;
  await Promise.all([photo.decode().catch(()=>{}),document.fonts.ready]);
  paint(canvas,sample,photo,true);
  root.classList.add('family-ending');
  root.replaceChildren(canvas,el('div',{},
    el('span',{},'Singapore → Kanadukathan · A fictional family story'),
    el('h2',{},'“Paati, show me the way home.”'),
    el('p',{lang:'ta'},'பாட்டி, நம் ஊருக்குப் போகலாமா?'),
    el('p',{},'A pilot in Sivaganga · 10 hosts · 30 families'),
    el('small',{},'Measure completed visits and spending with local businesses.')));
  root.hidden=false;
  root.dataset.ready='true';
}
