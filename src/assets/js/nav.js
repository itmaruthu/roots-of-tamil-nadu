// Language: pages that carry Tamil text (they set data-langs on <html>) offer a switch between English and Tamil.
// Only leaf labels carry translations. Never replace controls or live counters.
const root = document.documentElement;
const offersTamil = (root.dataset.langs || '').includes('ta');
let lang = 'en';
try { lang = offersTamil && localStorage.getItem('roots-lang') === 'ta' ? 'ta' : 'en'; } catch { /* storage unavailable: English */ }
root.dataset.lang = lang;
function applyLang() {
  if (lang !== 'ta') return;
  root.lang = 'ta';
  for (const n of document.querySelectorAll('[data-ta]:not(:has(*))')) { n.textContent = n.dataset.ta; if (!n.closest('[lang="en"]')) n.lang = 'ta'; }
  for (const n of document.querySelectorAll('[data-ta-ph]')) n.placeholder = n.dataset.taPh;
}
applyLang();
const langBtn = document.querySelector('#lang-btn');
if (langBtn && offersTamil) {
  langBtn.hidden = false;
  langBtn.textContent = lang === 'ta' ? 'English' : 'தமிழ்';
  langBtn.lang = lang === 'ta' ? 'en' : 'ta';
  langBtn.setAttribute('aria-label', lang === 'ta' ? 'Switch to English' : 'தமிழுக்கு மாற்று (switch to Tamil)');
  langBtn.addEventListener('click', () => {
    try { localStorage.setItem('roots-lang', lang === 'ta' ? 'en' : 'ta'); } catch { /* cannot remember the choice */ }
    location.reload(); // every label, list and message is redrawn in the chosen language
  });
}

// Mobile menu: close it after choosing a link, on Escape, or when tapping outside.
const shortcuts = document.querySelectorAll('.quick-nav a');
function markCurrent() {
  const page = location.pathname.replace(/\/$/, '/index.html');
  const shortcutHash = ['#explore','#my-journey','#journeys'].includes(location.hash) ? location.hash : '';
  // A section link takes precedence over the page link in the same menu.
  for (const nav of document.querySelectorAll('.site-header .nav, .site-header .nav-drop')) {
    const links = [...nav.querySelectorAll('a')].filter(link => link.pathname === page);
    const current = links.find(link => link.hash === location.hash) || links.find(link => !link.hash);
    nav.querySelectorAll('a[aria-current]').forEach(link => link.removeAttribute('aria-current'));
    if (current) current.setAttribute('aria-current', current.hash ? 'location' : 'page');
  }
  const planning=(['#domestic','#first-visit','#nearby'].includes(location.hash)&&page.endsWith('/index.html'))||
    (page.endsWith('/extend.html')&&!shortcutHash);
  for (const link of shortcuts) {
    const url = new URL(link.href);
    if (planning ? url.hash==='#journeys' : url.pathname === page && url.hash === shortcutHash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
markCurrent();
addEventListener('hashchange', markCurrent);

const menu = document.querySelector('.nav-menu');
if (menu) {
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
}

// Desktop groups: one open at a time; close after a choice, on Escape, or when clicking elsewhere.
const groups = [...document.querySelectorAll('.nav-group')];
for (const g of groups) {
  g.addEventListener('toggle', () => { if (g.open) for (const o of groups) if (o !== g) o.open = false; });
  g.addEventListener('click', (e) => { if (e.target.closest('a')) g.open = false; });
}
document.addEventListener('click', (e) => { for (const g of groups) if (g.open && !g.contains(e.target)) g.open = false; });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const g = groups.find((x) => x.open);
  if (g) { g.open = false; g.querySelector('summary').focus(); }
});

if (new URLSearchParams(location.search).has("pitch") || location.hash === "#pitch") import("./modules/pitch.js");

// Line drawings (the gopuram marks on temple and trip cards) draw themselves when they scroll into view.
// The class goes on <html> only when the browser can watch scrolling and the visitor allows motion,
// so without JavaScript, or with reduced motion, every drawing is simply there.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const marks = document.querySelectorAll('.feature-mark');
  if (marks.length) {
    root.classList.add('js-draw');
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-drawn'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -12% 0px' });
    marks.forEach((m) => io.observe(m));
  }
}

import {renderTrip} from './modules/homecoming.js';
renderTrip();
window.addEventListener('pageshow',event => { if (event.persisted) renderTrip(); });

const easy = document.getElementById('easy-read');
if (easy && !new URLSearchParams(location.search).has('pitch')) {
  const title = lang==='ta' ? 'எளிய வாசிப்பு' : 'Easy reading';
  easy.title=title;
  easy.setAttribute('aria-label','Aa · '+title);
  function changeReading(enabled) {
    root.classList.toggle('easy-reading',enabled);
    easy.setAttribute('aria-pressed',String(enabled));
    document.querySelector('#easy-links').hidden=!enabled;
  }
  try { changeReading(localStorage.getItem('roots-easy')==='1'); } catch {}
  easy.onclick=()=>{
    const enabled=!root.classList.contains('easy-reading');
    changeReading(enabled);
    try { localStorage.setItem('roots-easy',enabled?'1':'0'); } catch {}
  };
} else if(easy) easy.hidden=true;

const accountParams=new URLSearchParams(location.search);
if (!location.pathname.endsWith('/demo.html') && !document.body.classList.contains('team') && !document.querySelector('#live-requests') && !accountParams.has('pitch') && !accountParams.has('judge')) {
  let watching=false;
  const startAccount=()=>{
    try {
      if(watching || !localStorage.getItem('sb-rlyjyditckruurnqhnwo-auth-token')) return;
      watching=true;
      import('./modules/profile-menu.js').then(m=>m.watchAccount());
    } catch { /* storage disabled */ }
  };
  startAccount();
  window.addEventListener('storage',startAccount);
}

// Keep the registration form and partner inbox near the top on small screens.
const hostIntro = document.querySelector('.host-intro');
if (hostIntro && matchMedia('(max-width: 860px)').matches) hostIntro.open = false;
