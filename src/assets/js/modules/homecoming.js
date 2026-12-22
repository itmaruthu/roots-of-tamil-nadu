import {el,t} from './dom.js';

const key = 'roots-homecoming-v1';
const demo = new URLSearchParams(location.search).has('pitch') || location.hash === '#pitch';
export function currentTrip() {
  try {
    const trip = JSON.parse(sessionStorage.getItem(key));
    if (!demo && trip && ['district','label','taluk','village'].every(k => typeof trip[k] === 'string')
        && Number.isInteger(trip.days) && trip.days >= 0 && trip.days <= 30) return trip;
  } catch { /* A private window can disable storage. */ }
}

export function rememberTrip(d, village, taluk, days = 0, {kids,tamil} = {}) {
  if (demo) return false;
  try {
    sessionStorage.setItem(key, JSON.stringify({district:d.id, label:d.name, village, taluk, days:Number(days),kids,tamil}));
  } catch { return false; }
  renderTrip();
  return true;
}

export function renderTrip() {
  document.querySelector('#homecoming-strip')?.remove();
  const trip = currentTrip();
  if (!trip || /\/(dept|nanbar|join)\.html$/.test(location.pathname)) return;
  const base = new URL('../../../',import.meta.url);
  const link = (path,label) => el('a',{href:new URL(path,base).href},label);
  const clear = el('button',{type:'button'},t('Forget trip','பயணத்தை மறக்க'));
  const resume = link('roots.html#resume',trip.days ? t('View plan','திட்டம்') : t('Continue','தொடரவும்'));
  if (location.pathname.endsWith('/roots.html') && !location.search) {
    resume.href = trip.days ? '#roots-plan' : '#origin-step';
    if (!document.querySelector('#welcome-home')?.hasChildNodes() && !document.querySelector('.roots-days')) {
      resume.href = new URL('roots.html#resume',base).href;
    }
  }
  const strip = el('aside',{id:'homecoming-strip','aria-label':t('Trip in this tab','இந்தத் தாவலில் பயணம்')},
    el('strong',{},[trip.village,trip.label,trip.days ? trip.days+t(' days',' நாட்கள்') : ''].filter(Boolean).join(' · ')),
    resume,clear);
  if (trip.days && !location.pathname.endsWith('/aatruppadai.html')) {
    const guide = link('aatruppadai.html',t('Ask the guide','வழிகாட்டியிடம் கேள்'));
    guide.onclick = () => {
      try { sessionStorage.setItem('roots-guide-handoff',JSON.stringify({district:trip.label,days:trip.days})); } catch {}
    };
    clear.before(guide);
  }
  clear.onclick = () => {
    try { sessionStorage.removeItem(key); sessionStorage.removeItem('roots-guide-handoff'); } catch {}
    strip.remove();
    document.querySelector('.brand')?.focus();
  };
  const family = document.getElementById('family');
  if (family) family.prepend(strip);
  else document.querySelector('.site-header')?.after(strip);
}
