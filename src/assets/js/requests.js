import {familyRoom,joinRooms,milestones} from './modules/heritage.js';
import {partnerCalendar} from './modules/calendar.js';
import {loadBookings,bookingPanel} from './modules/bookings.js';
import {intake,loadServices,villageReport} from './modules/family-service.js';
// Only the publishable key ships to browsers. Database policies enforce permissions.
import { $, el, t } from './modules/dom.js';

import {visitControls} from './modules/visits.js';
import {hostDesk} from './modules/host-desk.js';
import {renderDemand} from './modules/demand.js';
import {progress,researchControls} from './modules/case-desk.js';
import {listenTamil} from './modules/nanbar-card.js';

import {connect,recoveryClient} from './modules/online.js';
import {showAccount} from './modules/profile-menu.js';
const db=connect();
const panel = $('#live-requests'), mode = panel.dataset.page;
const account = $('#account'), data = $('#request-data'), sync = $('#sync-state');
const notice = el('p', { role: 'status', class: 'note', hidden: true });
account.after(notice);
const districts = fetch(new URL('../../data/districts.json', import.meta.url))
  .then(r => r.json()).then(d => d.districts).catch(() => []);
let user, version = 0, subscribed = false, busy = false;
const note = text => el('p', { class: 'note' }, text);
function message(text) {
  notice.textContent = text;
  notice.hidden = !text;
}
function button(label, action, secondary = false) {
  return el('button', { type: 'button', class: secondary ? 'btn btn--ghost' : 'btn',
    on: { click: e => run(e.currentTarget, action) } }, label);
}
async function run(control, action) {
  if (busy) return;
  busy = true;
  control.disabled = true;
  message('');
  try { await action(); }
  catch (err) {
    message(err.status === 429 ? t('Too many attempts. Wait a few minutes before trying again.', 'சிறிது நேரம் கழித்து மீண்டும் முயலவும்.')
      : err.code === 'same_password' ? t('Choose a different password.', 'வேறு கடவுச்சொல்லைத் தேர்ந்தெடுக்கவும்.')
      : err.code === 'weak_password' ? t('Use a stronger password with at least 8 characters.', 'குறைந்தது 8 எழுத்துகளுடன் வலுவான கடவுச்சொல்லைத் தேர்ந்தெடுக்கவும்.')
      : ['email_address_not_authorized','email_address_invalid'].includes(err.code) ? t('Email delivery is unavailable for this address. Check the address or contact the project team.', 'இந்த முகவரிக்கு மின்னஞ்சல் அனுப்ப முடியவில்லை. முகவரியைச் சரிபார்க்கவும்.')
      : err.code === '23505' ? t('A matching request is already pending.', 'இந்தக் கோரிக்கை ஏற்கனவே உள்ளது.')
      : err.code === 'invalid_credentials' ? t('Check your email and password. New here? Create an account first, then confirm your email.', 'மின்னஞ்சல், கடவுச்சொல்லைச் சரிபார்க்கவும்.')
      : err.code === 'email_not_confirmed' ? t('Confirm your email before signing in. Use Resend confirmation if your link expired.', 'மின்னஞ்சலை உறுதிப்படுத்தவும்.')
      : t('Could not complete this action. Check your connection and try again.', 'இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'));
  } finally { busy = false; control.disabled = false; }
}
let recoveryId, resetSession;
const redirectTo = location.origin + location.pathname;
const expired = t('Link invalid or expired. Choose Forgot password? and open the newest email link once.', 'இணைப்பு செல்லாது. புதிய இணைப்பைக் கோரி ஒருமுறை திறக்கவும்.');
const emailHelp = t('Check your inbox and spam folder. Open the newest link in this browser.', 'மின்னஞ்சல் மற்றும் தேவையற்ற அஞ்சல் பெட்டியைச் சரிபார்க்கவும். புதிய இணைப்பை இதே உலாவியில் திறக்கவும்.');

function passwordForm() {
  const field=()=>el('input',{type:'password',required:true,minlength:8,autocomplete:'new-password'});
  const first=field(), repeat=field();
  const submit=el('button',{type:'submit',class:'btn'},t('Save new password','புதிய கடவுச்சொல்லைச் சேமி'));
  const form=el('form',{class:'request-auth'},
    el('label',{class:'field'},t('New password · 8+ characters','புதிய கடவுச்சொல் · 8+ எழுத்துகள்'),first),
    el('label',{class:'field'},t('Repeat password','மீண்டும் உள்ளிடவும்'),repeat),submit);
  form.onsubmit=e=>{
    e.preventDefault();
    if(first.value!==repeat.value) {
      message(t('Passwords do not match.', 'கடவுச்சொற்கள் பொருந்தவில்லை.'));
      repeat.focus();
      return;
    }
    run(submit,async()=>{
      if(!recoveryId || (!resetSession && user?.id!==recoveryId)) return message(expired);
      const {error}=await (resetSession?.auth || db.auth).updateUser({password:first.value});
      if(error) throw error;
      form.reset();
      const temporary=resetSession;
      recoveryId=null;
      resetSession=null;
      if(temporary) await temporary.auth.signOut({scope:'local'}).catch(()=>{});
      renderAccount();
      message(temporary ? t('Password saved. Use your new password next time you sign in.', 'கடவுச்சொல் சேமிக்கப்பட்டது. அடுத்த முறை புதிய கடவுச்சொல்லுடன் உள்நுழையவும்.')
        : t('Password changed. You are signed in.', 'கடவுச்சொல் மாற்றப்பட்டது. உள்நுழைந்துள்ளீர்கள்.'));
      await refresh();
    });
  };
  return form;
}

function choosePackage(){
  const packageChoice=$('#service-start')?.dataset.choice;
  const select=$('.service-intake select[name=kind]');
  if(!packageChoice||!select)return;
  select.value=packageChoice;
  select.dispatchEvent(new Event('change'));
  select.closest('details').open=true;
}
for(const link of document.querySelectorAll('[data-package]'))link.addEventListener('click',choosePackage);
function renderAccount() {
  account.replaceChildren();
  const start=$('#service-start');
  if(start) {
    start.replaceChildren();
    $('#track-cases').hidden = !user || Boolean(recoveryId || resetSession);
    const shared=$('#family-collaboration');
    shared.replaceChildren();
    if(user&&!recoveryId&&!resetSession){
      $('#service-choice').hidden = true;
      start.append(intake(db,refresh));
      shared.append(joinRooms(db));
      choosePackage();
    }
  }

  showAccount(db,resetSession || recoveryId ? null : user);
  if (mode === 'dept') return;
  if(resetSession) {
    account.append(el('h3',{},t('Reset your password','கடவுச்சொல்லை மாற்றவும்')),
      note(resetSession.email),passwordForm());
    return;
  }
  if (user) {
    if(recoveryId) account.append(passwordForm());
    account.append(el('div', { class: 'row-between' }, el('span', {}, user.email),
      button(t('Sign out', 'வெளியேறு'), async () => {
        const { error } = await db.auth.signOut({ scope: 'local' });
        if (error) throw error;
      }, true)));
    return;
  }
  const email = el('input', { type: 'email', required: true, autocomplete: 'email' });
  const password = el('input', { type: 'password', required: true, autocomplete: 'current-password' });
  const signin = el('button', { type: 'submit', class: 'btn' }, t('Sign in', 'உள்நுழை'));
  const signup = el('button', { type: 'submit', class: 'btn btn--ghost' }, t('Create account', 'கணக்கை உருவாக்கு'));
  const form = el('form', { class: 'request-auth' },
    el('label', { class: 'field' }, t('Email','மின்னஞ்சல்'), email),
    el('label', { class: 'field' }, t('Password','கடவுச்சொல்'), password),
    signin, signup);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const create = e.submitter === signup;
    run(e.submitter || signin, async () => {
      if(create && password.value.length<8) return message(t('New passwords need at least 8 characters.', 'புதிய கடவுச்சொல்லுக்கு குறைந்தது 8 எழுத்துகள் தேவை.'));
      const credentials = { email: email.value.trim(), password: password.value };
      const result = await (create ? db.auth.signUp({ ...credentials, options: { emailRedirectTo: redirectTo } })
        : db.auth.signInWithPassword(credentials));
      password.value = '';
      if (result.error) throw result.error;
      if (!result.data.session) message(emailHelp);
    });
  });
  function emailAction(reset) {
    return button(reset ? t('Forgot password?', 'கடவுச்சொல் மறந்துவிட்டதா?') : t('Resend confirmation','உறுதி மின்னஞ்சலை மீண்டும் அனுப்பு'),async()=>{
      if(!email.reportValidity()) return;
      const address=email.value.trim();
      const {error}=reset
        ? await recoveryClient().auth.resetPasswordForEmail(address,{redirectTo})
        : await db.auth.resend({type:'signup',email:address,options:{emailRedirectTo:redirectTo}});
      if(error) throw error;
      password.value='';
      if(reset) {
        account.replaceChildren(el('h3',{},t('Check your email','மின்னஞ்சலைப் பார்க்கவும்')),
          note(t('If this account exists, open the newest reset email and select Reset Password. Your new password form opens there. Check spam too.',
            'கணக்கு இருந்தால், சமீபத்திய மின்னஞ்சலில் Reset Password என்பதைத் தேர்ந்தெடுக்கவும். அங்கே புதிய கடவுச்சொல் படிவம் திறக்கும்.')),
          button(t('Back to sign in','உள்நுழையத் திரும்பு'),()=>renderAccount(),true));
      } else message(t('If confirmation is pending, look for a confirmation email. ', 'உறுதி மின்னஞ்சலைப் பார்க்கவும். ')+emailHelp);
    },true);
  }
  account.append(form,el('div',{class:'auth-help'},emailAction(true),emailAction(false)));
}

const management=el('div',{id:'host-management'});
data.before(management);
let desk, tab='pending', lastRows;
function showDesk(host,name) {
  if (desk) { desk.update(host); return; }
  const update=values=>db.from('roots_hosts').update(values).eq('user_id',host.user_id);
  desk=hostDesk({host,name,
    saveProfile:(submit,values)=>run(submit,async()=>{
      const {error}=await update(values).select().single();
      if(error) throw error;
      if (!desk || user?.id!==host.user_id) return;
      desk.editor.open=false;
      message(t('Profile saved.','விவரம் சேமிக்கப்பட்டது.'));
      await refresh();
    }),
    toggle:row=>button(row.available?t('இடைநிறுத்து · Pause requests','கோரிக்கைகளை இடைநிறுத்து'):
      t('தொடங்கு · Resume requests','கோரிக்கைகளை மீண்டும் தொடங்கு'),
      ()=>save(update({available:!row.available}).eq('available',row.available),
        row.available?t('New requests paused.','புதிய கோரிக்கைகள் நிறுத்தப்பட்டன.'):t('Available for requests.','கோரிக்கைகள் தொடங்கின.')),true)
  });
  management.replaceChildren(desk.heading,desk.editor,partnerCalendar(db));
}
async function act(r,action_name,chosen=null,body=null) {
  const {data:ok,error}=await db.rpc('case_action',{ticket:r.id,action_name,chosen,body});
  if(error) throw error;
  message(ok?t('Request updated.','கோரிக்கை புதுப்பிக்கப்பட்டது.'):t('Unable to update. Check the current stage and permissions.','நிலையையும் அனுமதியையும் சரிபார்க்கவும்.'));
  await refresh();
}
function renderInbox(name,rows,host) {
  const signature=JSON.stringify([host?.available,rows,tab,rows.map(r=>Date.parse(r.roots_visits?.visit_at)<=Date.now())]);
  if (mode==='nanbar' && lastRows===signature && data.querySelector('.inbox-tabs')) return;
  if (host) {
    lastRows=signature;
    const tabs=el('div',{class:'inbox-tabs'});
    for (const [id,label] of [['pending',t('Assignments','ஒப்படைப்புகள்')],['accepted',t('Visits','சந்திப்புகள்')]]) {
      const group=rows.filter(r=>Boolean(r.host_id)===(id==='accepted'));
      tabs.append(el('button',{type:'button',class:'chip','data-tab':id,'aria-pressed':String(id===tab),
        on:{click:()=>{tab=id;renderInbox(name,rows,host);data.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});}}},label+' · '+group.length));
    }
    data.replaceChildren(tabs);
    rows=rows.filter(r=>Boolean(r.host_id)===(tab==='accepted'));
    if (!host.available && tab==='pending' && !rows.length) {
      data.append(note(t('Paused. Accepted visits remain in your inbox.','இடைநிறுத்தப்பட்டது. ஏற்ற பயணங்கள் தொடரும்.')));
      return;
    }
  }
  const list=el('ul',{class:'request-list'});
  for (const r of rows) {
    const title=r.village || name(r.district);
    const summary=[name(r.district),r.premium?.service==='report'?t('Report only','அறிக்கை மட்டும்'):t(r.days+' days',r.days+' நாட்கள்'),new Date(r.created_at).toLocaleDateString('en-IN')].join(' · ');
    const card=el('li',{'data-request':r.id},el('div',{},el('b',{},title),note(summary)));
    card.append(progress(r));
    if(!r.host_id && host) card.append(listenTamil(title+' · '+r.days+' நாட்கள்'),researchControls(r,button,act));
    if(!host && r.host_card) card.append(el('div',{class:'host-preview'},
      el('b',{},r.host_card.name||t('Ooru Nanbar','ஊர் நண்பர்')),el('small',{},r.host_card.languages),el('p',{},r.host_card.introduction)));
    if(r.premium&&!host&&$('#family-collaboration'))card.append(milestones(r),familyRoom(db,r.id,r));
    if(r.premium?.report && !host)card.append(villageReport(r));
    if (r.host_id && r.premium?.service!=='report') {
      const visit = r.roots_visits;
      card.append(visitControls(visit,!!host,button,async values=>{
        const table=db.from('roots_visits');
        const query=visit ? table.update(values).eq('request_id',r.id).eq('revision',visit.revision)
          : table.insert({...values,request_id:r.id,district:r.district});
        const result=await query.select('revision').maybeSingle();
        if(result.error && !['23505','P0001'].includes(result.error.code)) throw result.error;
        message(result.data ? t('Visit updated.','சந்திப்பு புதுப்பிக்கப்பட்டது.') :
          t('Visit changed or time unavailable. Check the latest status.','நேரம் அல்லது நிலையை மீண்டும் சரிபார்க்கவும்.'));
        await refresh();
      },r.calendar));
      const booking=bookingPanel(r,{db,role:host?'partner':'buyer',refresh});
      if(booking)card.append(booking);
      card.append(safetyPanel(r.id));
    }
    list.append(card);
  }
  data.append(rows.length?list:note(host && tab==='pending'
    ? t('No assignments yet. Only requests assigned to you by M2P Nexus appear here.', 'M2P Nexus உங்களுக்கு ஒப்படைக்கும் கோரிக்கைகள் இங்கே தெரியும்.')
    : t('No requests here yet.','கோரிக்கைகள் இல்லை.')));
}

async function save(query, success) {
  const { data: row, error } = await query.select().maybeSingle();
  if (error) throw error;
  if (row && mode === 'roots') delete panel.plan;
  message(row ? success : t('This request is no longer available.', 'இந்தக் கோரிக்கை இனி கிடைக்காது.'));
  await refresh();
}

function renderTraveller(name, rows) {
  const draft = panel.plan;
  if (!draft) {
    data.append(el('a', { href: '#roots-form' }, t('Plan a homecoming to request a host →', 'முதலில் பயணத்தைத் திட்டமிடுங்கள் →')));
    return;
  }
  if (rows.some(r => !r.host_id && r.district === draft.district && r.village.trim().toLowerCase() === draft.village.trim().toLowerCase())) {
    data.append(note(t('You already have a pending request for this destination.', 'இங்கு உங்கள் கோரிக்கை ஏற்கனவே உள்ளது.')));
    return;
  }
  const question=el('textarea',{rows:3,maxlength:600,placeholder:t('Can you check the old street name near the village temple?','ஊர்க் கோயில் அருகே இருந்த தெருவின் பழைய பெயரைக் கண்டறிய முடியுமா?')});
  data.append(note(t('M2P Nexus sees your account email and request. Only the assigned host receives the village, travel days and question. Leave out private names, addresses and phone numbers.',
    'M2P Nexus குழுவிற்கு உங்கள் மின்னஞ்சலும் கோரிக்கையும் தெரியும். நியமித்த நண்பருக்கு ஊர், நாட்கள், கேள்வி தெரியும். தனிப்பட்ட தகவல்களைத் தவிர்க்கவும்.')),
    el('b', {}, [name(draft.district), draft.village, t(draft.days+' days',draft.days+' நாட்கள்')].filter(Boolean).join(' · ')),
    el('label',{class:'field'},t('What should we find out? · Optional','என்ன தெரிந்துகொள்ள வேண்டும்? · விருப்பம்'),question),
    button(t('Send to M2P Nexus', 'M2P Nexus குழுவுக்கு அனுப்பு'), () => save(db.from('roots_requests').insert({...draft,question:question.value.trim()}),
      t('Request received by M2P Nexus.', 'M2P Nexus கோரிக்கையைப் பெற்றது.'))));
}

async function refresh() {
  const seq = ++version;
  if(recoveryId) {
    sync.textContent=t('Choose a new password to continue.', 'தொடர புதிய கடவுச்சொல்லைத் தேர்ந்தெடுக்கவும்.');
    return;
  }
  if (mode !== 'dept' && !user) {
    sync.textContent = market ? t('Sign in to request an experience or track enquiries.','அனுபவத்தைக் கோர உள்நுழையவும்.') : mode === 'roots' ? t('Sign in to request a host or track your trips. Planning is available without an account.', 'கோரிக்கைகளைப் பார்க்க உள்நுழையுங்கள்.')
      : t('Sign in to apply or manage district requests.', 'ஊர் நண்பராக உள்நுழையுங்கள்.');
    return;
  }
  try {
    const places = await districts;
    if (seq !== version) return;
    const name = id => {
      const d = places.find(x => x.id === id);
      return d ? t(d.name, d.ta) : id;
    };
    let query = db.from('roots_requests').select('*,roots_visits(*)').order('created_at', { ascending: false });
    let host;
    if (mode === 'nanbar') {
      host = (await db.from('roots_hosts').select().maybeSingle().throwOnError()).data;
      if (seq !== version) return;
      query = query.neq('traveller_id', user.id);
    } else if (mode === 'roots') query = query.eq('traveller_id', user.id);
    else query = db.from('roots_demand').select().order('district');
    const rows = host || mode !== 'nanbar' ? (await query.throwOnError()).data : [];
    if (seq !== version) return;
    if(host?.approved) {
      const pending=(await db.rpc('case_desk',{view_as:'host'}).throwOnError()).data;
      if(seq!==version)return;
      if(rows.length){
        const times=await db.rpc('partner_times');
        if(seq!==version)return;
        for(const r of rows)r.calendar=times.data?.[r.id];
      }
      rows.push(...pending);
    }
    if(mode!=='dept') {
      await loadServices(db,rows);
      await loadBookings(db,rows);
      if(seq!==version)return;
    }
    sync.textContent = subscribed ? t('Live updates connected', 'நேரடி இணைப்பு') : t('Checking for updates every 6 seconds', '6 விநாடிக்கு ஒருமுறை புதுப்பிக்கப்படும்');
    if (mode==='dept') return renderDemand(data,rows,name);
    if (mode==='nanbar') {
      if (host) {
        showDesk(host,name(host.district));
        if (host.approved) return renderInbox(name,rows,host);
      } else {desk=null;management.replaceChildren();}
    }
    if (mode==='roots') {
      const signature=JSON.stringify([rows,panel.plan,rows.map(r=>Date.parse(r.roots_visits?.visit_at)<=Date.now())]);
      if (lastRows===signature && data.querySelector('.request-list')) return;
      lastRows=signature;
    }
    if (mode === 'nanbar' && !host && data.contains(document.activeElement)) return;
    data.replaceChildren();
    if (mode === 'roots') { if(!market) renderTraveller(name, rows); }
    else if (!host) {
      const select = el('select', {}, ...places.map(d => el('option', { value: d.id }, name(d.id))));
      const requested = new URLSearchParams(location.search).get('district');
      select.value = panel.area || (places.some(d => d.id === requested) ? requested : 'sivaganga');
      select.onchange = () => { panel.area = select.value; };
      data.append(note(t('An operator must verify your application before you can receive requests.', 'ஒப்புதலுக்குப் பிறகு கோரிக்கைகளைப் பார்க்கலாம்.')),
        el('label', { class: 'field' }, t('Your district','மாவட்டம்'), select),
        button(t('Apply as Ooru Nanbar','ஊர் நண்பராக விண்ணப்பி'), () => save(db.from('roots_hosts').insert({ district: select.value }), t('Application submitted.', 'விண்ணப்பம் அனுப்பப்பட்டது.'))));
      return;
    } else if (!host.approved) {
      data.append(note(name(host.district) + t(' · Awaiting host verification', ' · ஒப்புதலுக்காகக் காத்திருக்கிறது')));
      return;
    }
    renderInbox(name,rows,null);
  } catch {
    if (seq !== version) return;
    lastRows=null;
    data.replaceChildren(button(t('Try again','மீண்டும் முயற்சி'), refresh));
    sync.textContent = t('Unable to load online requests.', 'கோரிக்கைகளை ஏற்ற முடியவில்லை.');
  }
}

// Keep the normal client on PKCE, including previously issued links.
async function emailCallback() {
  if(mode==='dept') return;
  const url=new URL(location.href);
  const hash=new URLSearchParams(url.hash.slice(1));
  const code=url.searchParams.get('code');
  if(!code && !url.searchParams.has('error') && !hash.has('error') && !hash.has('access_token')) return;
  if(hash.get('type')==='recovery' && hash.has('access_token') && !code) {
    try {
      const recovery=recoveryClient(true);
      // The SDK validates the callback against Auth before exposing its user.
      const {data:{session},error}=await recovery.auth.getSession();
      if(error || !session?.user?.email) return expired;
      recoveryId=session.user.id;
      resetSession={auth:recovery.auth,email:session.user.email};
      return;
    } catch { return expired; }
    finally {
      history.replaceState(history.state,'',url.pathname+'#live-requests');
      panel.scrollIntoView({block:'start'});
    }
  }
  history.replaceState(history.state,'',url.pathname+'#live-requests');
  panel.scrollIntoView({block:'start'});
  if(!code) return hash.get('type')==='signup' && hash.has('access_token')
    ? t('Sign in with your confirmed email.', 'உறுதிசெய்த மின்னஞ்சலுடன் உள்நுழையவும்.') : expired;
  try {
    const {data,error}=await db.auth.exchangeCodeForSession(code);
    if(error || !data?.session) return expired;
    if(data.redirectType==='recovery') {
      recoveryId=data.session.user.id;
      return;
    }
    return t('Email confirmed. You are signed in.', 'மின்னஞ்சல் உறுதிசெய்யப்பட்டது. உள்நுழைந்துள்ளீர்கள்.');
  } catch { return expired; }
}
const callbackMessage=await emailCallback();
const market=$('#market') ? (await import('./modules/market.js')).marketplace(db,()=>!!user&&!recoveryId&&!resetSession,refresh) : null;
db.auth.onAuthStateChange((event, session) => {
  if (event !== 'INITIAL_SESSION' && user?.id === session?.user.id) return;
  if (user && user.id !== session?.user?.id) {
    delete panel.plan;
    const start = $('#service-start');
    if (start) {
      delete start.dataset.choice;
      $('#clue-note').value = '';
      $('#service-choice').textContent = '';
    }
  }
  if(user && user.id!==session?.user?.id)market?.();
  user = session?.user;
  if(!resetSession && user?.id!==recoveryId) recoveryId=null;
  desk=null;tab='pending';lastRows=null;
  management.replaceChildren();
  delete panel.area;
  data.replaceChildren();
  message(event==='INITIAL_SESSION' ? callbackMessage || '' : '');
  renderAccount();
  setTimeout(refresh, 0);
});
document.addEventListener('roots:plan', refresh);
window.addEventListener('online',refresh);
window.addEventListener('offline',()=>{
  subscribed=false;
  sync.textContent=t('Offline · reconnect to confirm updates','இணையம் இல்லை. மீண்டும் இணைக்கவும்.');
});
db.channel('district-demand').on('postgres_changes', {
  event: 'UPDATE', schema: 'public', table: 'roots_demand'
}, () => { if (mode==='dept'||user) refresh(); }).subscribe(status => {
  subscribed = status === 'SUBSCRIBED';
  refresh();
});
setInterval(() => { if (!document.hidden && (user || mode==='dept') && !busy) refresh(); }, 6000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
function safetyPanel(id) {
  const panel=el('details',{class:'visit-safety'});
  const choice=el('select',{},...[
    ['conduct',t('Unsafe behaviour','பாதுகாப்பற்ற நடத்தை')],
    ['money',t('Payment pressure','பணம் கேட்டு வற்புறுத்தல்')],
    ['privacy',t('Privacy concern','தனியுரிமை சிக்கல்')],
    ['other',t('Other concern','பிற சிக்கல்')]
  ].map(([value,name])=>el('option',{value},name)));
  const status=el('p',{role:'status'});
  const send=button(t('Submit private report','தனிப்பட்ட புகார் அனுப்பு'),async()=>{
    const {error}=await db.from('roots_safety_reports').insert({request_id:id,category:choice.value});
    if(error && error.code!=='23505') {
      status.textContent=t('Report failed. Try again.','மீண்டும் முயலவும்.');
      return;
    }
    status.textContent=error?t('Already reported.','ஏற்கனவே பதிவாகியது.'):t('Saved for manual review.','ஆய்வுக்காக சேமிக்கப்பட்டது.');
    send.hidden=true;
    choice.disabled=true;
  },true);
  panel.append(el('summary',{},t('Meet in public · Report a concern','பொது இடத்தில் சந்திக்கவும் · புகார்')),
    note(t('Bring a companion. Never send advance payments. Ask permission before recording. Leave if uncomfortable.',
      'துணையுடன் செல்லுங்கள். முன்பணம் அனுப்பாதீர். பதிவு செய்ய அனுமதி கேளுங்கள். அச்சமாக இருந்தால் வெளியேறுங்கள்.')),
    note(t('One report per person per visit. Operators receive your account ID, visit and category for manual review. For immediate danger contact local emergency services.',
      'ஒருவருக்கு ஒரு சந்திப்புக்கு ஒரு புகார். கணக்கு எண், சந்திப்பு, புகார் வகை நிர்வாகிகளுக்குத் தெரியும். ஆபத்தில் உள்ளூர் அவசர உதவியை அழைக்கவும்.')),
    el('label',{class:'field'},t('Concern','புகார் வகை'),choice),send,status);
  return panel;
}
