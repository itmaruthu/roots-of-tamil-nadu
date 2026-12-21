// Phrase preference is separate from the site's English/Tamil interface.
const select=document.querySelector('#phrase-language');
if(select){
  const choose=()=>{
    for(const panel of document.querySelectorAll('[data-phrases]'))panel.hidden=panel.dataset.phrases!==select.value;
    for(const status of select.closest('details').querySelectorAll('[role=status]'))status.textContent='';
  };
  try{
    const saved=localStorage.getItem('roots-phrase-language')||navigator.language.split('-')[0];
    if([...select.options].some(o=>o.value===saved))select.value=saved;
  }catch{}
  choose();
  select.onchange=()=>{
    choose();
    try{localStorage.setItem('roots-phrase-language',select.value);}catch{}
  };
  const openSection=()=>{
    if(!['#phrasebook','#etiquette'].includes(location.hash))return;
    const section=document.querySelector(location.hash);
    section.open=true;
    section.scrollIntoView();
  };
  openSection();
  window.addEventListener('hashchange',openSection);
}
let active;
function stop(){
  if(active){active.onend=active.onerror=null;active=null;window.speechSynthesis.cancel();}
}
for(const button of document.querySelectorAll('.speak-tamil')){
  const status=button.parentElement.querySelector('[role=status]');
  const fallback='Tamil voice unavailable. Show the Tamil text instead.';
  button.onclick=()=>{
    try{
      stop();
      for(const previous of document.querySelectorAll('.visitor-panel [role=status]'))previous.textContent='';
      const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^ta(-|_|$)/i.test(v.lang));
      if(!voice){status.textContent=fallback;return;}
      const words=[...button.parentElement.querySelectorAll('[lang=ta]')].map(x=>x.textContent).join('. ');
      const utterance=new SpeechSynthesisUtterance(words);
      active=utterance;
      utterance.voice=voice;
      utterance.lang=voice.lang;
      utterance.rate=.85;
      status.textContent='Playing Tamil…';
      utterance.onend=()=>{active=null;status.textContent='';};
      utterance.onerror=()=>{active=null;status.textContent=fallback;};
      window.speechSynthesis.speak(utterance);
    }catch{status.textContent=fallback;}
  };
}
addEventListener('pagehide',stop);
