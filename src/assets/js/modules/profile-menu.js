import {el,t} from './dom.js';
import {connect} from './online.js';

const anchor=document.querySelector('#easy-read');
const menu=el('details',{class:'profile-menu'});
const link=(file,label)=>el('a',{href:new URL('../../../'+file+'#live-requests',import.meta.url).href},label);

export function showAccount(db,user) {
  if(!anchor || !user?.email) {
    menu.remove();
    menu.open=false;
    return;
  }
  const title=t('My profile','என் சுயவிவரம்');
  const summary=el('summary',{'aria-label':title,title},
    el('span',{'aria-hidden':'true'},user.email[0].toUpperCase()),
    el('b',{},title));
  const status=el('small',{role:'status'});
  const logout=el('button',{class:'btn',type:'button'},t('Sign out','வெளியேறு'));
  logout.onclick=async()=>{
    logout.disabled=true;
    try {
      const {error}=await db.auth.signOut({scope:'local'});
      if(error) throw error;
      anchor.focus({preventScroll:true});
    } catch {
      status.textContent=t('Unable to sign out. Check your connection and retry.','இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.');
    } finally { logout.disabled=false; }
  };
  const name=el('strong',{},title);
  menu.replaceChildren(summary,el('div',{class:'profile-content'},name,el('span',{dir:'ltr'},user.email),
    link('roots.html',t('My requests','என் கோரிக்கைகள்')),
    link('nanbar.html',t('Host inbox','ஊர் நண்பர் கோரிக்கைகள்')),logout,status));
  anchor.before(menu);
  db.rpc('case_desk',{view_as:'role'}).then(({data})=>{
    if(data===true) logout.before(el('a',{href:new URL('../../../admin.html',import.meta.url).href},t('M2P Nexus admin','M2P Nexus நிர்வாகம்')));
  });
  menu.ontoggle=()=>{
    if(!menu.open || name.dataset.loaded) return;
    db.from('roots_hosts').select('display_name,district,approved').eq('user_id',user.id).maybeSingle()
      .then(({data})=>{
        if(!data?.approved) return;
        name.textContent=(data.display_name||t('Ooru Nanbar','ஊர் நண்பர்'))+' · '+data.district;
        name.dataset.loaded='1';
      });
  };
}
document.addEventListener('click',e=>{if(!menu.contains(e.target)) menu.open=false;});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menu.open) {
    menu.open=false;
    menu.querySelector('summary').focus();
  }
});

// Pages without request panels only load the auth SDK for a returning account.
export function watchAccount() {
  const sdk=el('script',{src:new URL('../vendor/supabase.js',import.meta.url).href});
  sdk.onload=()=>{
    const db=connect();
    db.auth.onAuthStateChange((event,session)=>{
      if(event!=='TOKEN_REFRESHED') showAccount(db,session?.user);
    });
  };
  document.head.append(sdk);
}
