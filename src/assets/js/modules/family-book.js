// Only an encrypted notebook goes into local storage. Never put the key in browser storage.
import {el,t} from './dom.js';
const slot='roots-family-book-v1';
const bytes=new TextEncoder();
const encode=a=>Array.from(new Uint8Array(a));
async function derive(password,salt) {
  const base=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}

export function familyBook(readDraft,loadDraft,clearDraft) {
  const body=el('div',{class:'book-controls'});
  const status=el('p',{role:'status',class:'note'});
  let key,salt,entries=[],snapshot,busy=false,epoch=0;
  const random=n=>crypto.getRandomValues(new Uint8Array(n));
  async function commit(list,version) {
    const iv=random(12);
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes.encode(JSON.stringify(list)));
    if(version!==epoch)return;
    if(localStorage.getItem(slot)!==snapshot) throw Error('changed');
    const text=JSON.stringify({salt:encode(salt),iv:encode(iv),data:encode(data)});
    localStorage.setItem(slot,text);
    snapshot=text;
    entries=list;
    draw();
    status.textContent=t('Encrypted on this browser.','இந்த உலாவியில் மறையாக்கப்பட்டது.');
  }
  function action(id,label,fn) {
    return el('button',{id,type:'button',class:'btn btn--ghost',on:{click:async e=>{
      if(busy)return;
      const version=epoch;
      busy=true;
      const button=e.currentTarget;
      button.disabled=true;
      status.textContent='';
      try {await fn(version);}
      catch(error) {
        if(epoch===version) status.textContent=error.message==='changed' ?
          t('Another tab changed this book. Lock and reopen it.','வேறு தாவலில் மாற்றம். பூட்டி மீண்டும் திறக்கவும்.') :
          t('Could not open or save. Check your passphrase and browser storage.','கடவுச்சொல் மற்றும் உலாவி சேமிப்பை சரிபார்க்கவும்.');
      } finally {button.disabled=false;busy=false;}
    }}},label);
  }
  function lock() {
    epoch++;
    key=salt=snapshot=null;
    entries=[];
    clearDraft();
    draw();
    status.textContent=t('Locked. The postcard draft was cleared.','பூட்டப்பட்டது. அட்டை வரைவு அழிக்கப்பட்டது.');
  }
  function draw() {
    body.replaceChildren();
    if(!window.crypto?.subtle){
      body.append(t('Encrypted saving requires HTTPS or localhost.','சேமிக்க HTTPS தேவை.'));
      return;
    }
    if(!key) {
      const pass=el('input',{id:'book-pass',type:'password',autocomplete:'off',minlength:12,required:true,maxlength:200});
      body.append(el('label',{class:'field'},t('Passphrase · 12+ characters','கடவுச்சொல் · 12+ எழுத்துகள்'),pass),
        action('book-open',t('Create or unlock','உருவாக்கு அல்லது திற'),async version=>{
          if(!pass.reportValidity())return;
          const raw=localStorage.getItem(slot);
          const record=raw ? JSON.parse(raw) : null;
          const seed=record?new Uint8Array(record.salt):random(16);
          const secret=await derive(pass.value,seed);
          const list=record?JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(
            {name:'AES-GCM',iv:new Uint8Array(record.iv)},secret,new Uint8Array(record.data)))):[];
          if(version!==epoch)return;
          pass.value='';
          key=secret;salt=seed;entries=list;snapshot=raw;
          draw();
          status.textContent=t('Unlocked. Save a draft to keep it on this device.','திறக்கப்பட்டது. நினைவைச் சேமிக்கவும்.');
        }));
      return;
    }
    body.append(action('book-save',t('Save this memory','நினைவைச் சேமி'),async version=>{
      const draft=readDraft();
      if(!draft.note)return;
      await commit([draft,...entries],version);
    }),el('button',{class:'btn',type:'button',id:'book-lock',on:{click:lock}},t('Lock & clear draft','பூட்டி வரைவை அழி')));
    entries.forEach((entry,i)=>{
      body.append(el('details',{},el('summary',{},entry.place+' · '+entry.date),el('p',{},entry.note),
        action('use-note-'+i,t('Use on postcard','அட்டையில் சேர்'),()=>loadDraft(entry)),
        action('delete-note-'+i,t('Delete','அழி'),async version=>{
          if(!confirm(t('Permanently delete this memory?','இந்த நினைவை அழிக்கவா?')))return;
          await commit(entries.filter((_,index)=>index!==i),version);
          clearDraft();
        })));
    });
    body.append(action('erase-book',t('Erase notebook','குறிப்பேட்டை அழி'),()=>{
      if(!confirm(t('Erase every saved memory on this browser?','அனைத்து நினைவுகளையும் அழிக்கவா?')))return;
      if(localStorage.getItem(slot)!==snapshot)throw Error('changed');
      localStorage.removeItem(slot);
      lock();
    }));
  }
  draw();
  const panel=el('details',{id:'family-book'},el('summary',{},t('Private family notebook','தனிப்பட்ட குடும்பக் குறிப்பேடு')),
    el('p',{class:'note'},t('Only text is saved, encrypted in this browser. Photos stay in the draft. Losing your passphrase or clearing browser data loses your memories. Closing this notebook locks it and clears the unlocked draft.',
      'உரை மட்டும் இந்த உலாவியில் மறையாக்கப்படும். படம் சேமிக்கப்படாது. கடவுச்சொல் மறந்தால் அல்லது உலாவித் தரவை அழித்தால் மீட்க முடியாது. மூடினால் பூட்டப்படும்.')),body,status);
  panel.ontoggle=()=>{
    if(!panel.open) {
      if(key||busy)lock();
      else draw();
    }
  };
  window.addEventListener('pagehide',lock);
  return panel;
}
