// Stay longer: for each place visitors usually leave after a day or two, the hour-away reasons to stay.
// Four kinds of visitor: Tamil families abroad (sent to Find your roots), visitors from abroad,
// visitors from other states, and people who live in Tamil Nadu (weekends from their own district).
import { el, $, $$, icon, store } from './modules/dom.js';
import { TIERS, money } from './modules/cost.js';

const EXT_URL = new URL('../../data/extend.json', import.meta.url);
const PLACES_URL = new URL('../../data/places.json', import.meta.url);
const DIST_URL = new URL('../../data/districts.json', import.meta.url);
const PLACE = (id) => new URL(`../../places/${id}.html`, import.meta.url).href;
const maps = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const R = 6371, RAD = Math.PI / 180;
const km = (a, b) => {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// Page wording in the six languages most visitors read. Place names and reasons stay in English for now.
const UI = {
  en: { stay: 'Stay one more day', where: 'Where are you going?', days: 'Days you planned', people: 'People', go: 'Show me what I would miss', usual: 'What most visitors do', plus: (n) => `+${n} day${n > 1 ? 's' : ''}`, why: 'Why stay', share: 'Send on WhatsApp', money: (x) => `One more day puts about ${x} into local hands`, home: 'Where do you live?', weekend: 'Weekends from your district', hidden: 'Less-visited districts near you' },
  ta: { stay: 'இன்னும் ஒரு நாள் தங்குங்கள்', where: 'எங்கே செல்கிறீர்கள்?', days: 'திட்டமிட்ட நாட்கள்', people: 'எத்தனை பேர்', go: 'தவறவிடுவதைப் பாருங்கள்', usual: 'பெரும்பாலான பயணிகள் செய்வது', plus: (n) => `+${n} நாள்`, why: 'ஏன் தங்க வேண்டும்', share: 'வாட்ஸ்அப்பில் அனுப்பு', money: (x) => `இன்னும் ஒரு நாள் தங்கினால் சுமார் ${x} உள்ளூர் மக்களுக்குச் செல்கிறது`, home: 'நீங்கள் வசிக்கும் மாவட்டம்', weekend: 'உங்கள் மாவட்டத்திலிருந்து வார இறுதிப் பயணங்கள்', hidden: 'அருகில் அதிகம் அறியப்படாத மாவட்டங்கள்' },
  hi: { stay: 'एक दिन और रुकिए', where: 'आप कहाँ जा रहे हैं?', days: 'आपने कितने दिन सोचे हैं', people: 'कितने लोग', go: 'देखिए, क्या छूट रहा है', usual: 'ज़्यादातर यात्री क्या करते हैं', plus: (n) => `+${n} दिन`, why: 'क्यों रुकें', share: 'व्हाट्सऐप पर भेजें', money: (x) => `एक और दिन रुकने से लगभग ${x} स्थानीय लोगों तक पहुँचता है`, home: 'आप कहाँ रहते हैं?', weekend: 'आपके ज़िले से सप्ताहांत यात्राएँ', hidden: 'पास के कम देखे गए ज़िले' },
  te: { stay: 'ఇంకో రోజు ఉండండి', where: 'మీరు ఎక్కడికి వెళ్తున్నారు?', days: 'మీరు అనుకున్న రోజులు', people: 'ఎంత మంది', go: 'ఏమి మిస్ అవుతున్నారో చూడండి', usual: 'చాలా మంది యాత్రికులు చేసేది', plus: (n) => `+${n} రోజు`, why: 'ఎందుకు ఉండాలి', share: 'వాట్సాప్‌లో పంపండి', money: (x) => `ఇంకో రోజు ఉంటే సుమారు ${x} స్థానికులకు చేరుతుంది`, home: 'మీరు ఎక్కడ ఉంటారు?', weekend: 'మీ జిల్లా నుండి వారాంతపు యాత్రలు', hidden: 'దగ్గర్లో తక్కువ మంది చూసే జిల్లాలు' },
  kn: { stay: 'ಇನ್ನೊಂದು ದಿನ ಇರಿ', where: 'ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತಿದ್ದೀರಿ?', days: 'ನೀವು ಯೋಜಿಸಿದ ದಿನಗಳು', people: 'ಎಷ್ಟು ಜನ', go: 'ನೀವು ಏನನ್ನು ತಪ್ಪಿಸಿಕೊಳ್ಳುತ್ತೀರಿ ನೋಡಿ', usual: 'ಹೆಚ್ಚಿನ ಯಾತ್ರಿಕರು ಮಾಡುವುದು', plus: (n) => `+${n} ದಿನ`, why: 'ಏಕೆ ಉಳಿಯಬೇಕು', share: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಕಳುಹಿಸಿ', money: (x) => `ಇನ್ನೊಂದು ದಿನ ಉಳಿದರೆ ಸುಮಾರು ${x} ಸ್ಥಳೀಯರಿಗೆ ತಲುಪುತ್ತದೆ`, home: 'ನೀವು ಎಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ?', weekend: 'ನಿಮ್ಮ ಜಿಲ್ಲೆಯಿಂದ ವಾರಾಂತ್ಯದ ಪ್ರವಾಸಗಳು', hidden: 'ಹತ್ತಿರದ ಕಡಿಮೆ ಜನ ನೋಡುವ ಜಿಲ್ಲೆಗಳು' },
  ml: { stay: 'ഒരു ദിവസം കൂടി താമസിക്കൂ', where: 'നിങ്ങൾ എവിടേക്കാണ് പോകുന്നത്?', days: 'നിങ്ങൾ പ്ലാൻ ചെയ്ത ദിവസങ്ങൾ', people: 'എത്ര പേർ', go: 'നിങ്ങൾക്ക് നഷ്ടമാകുന്നത് കാണൂ', usual: 'മിക്ക യാത്രക്കാരും ചെയ്യുന്നത്', plus: (n) => `+${n} ദിവസം`, why: 'എന്തിന് താമസിക്കണം', share: 'വാട്ട്സ്ആപ്പിൽ അയയ്ക്കൂ', money: (x) => `ഒരു ദിവസം കൂടി താമസിച്ചാൽ ഏകദേശം ${x} നാട്ടുകാർക്ക് ലഭിക്കും`, home: 'നിങ്ങൾ എവിടെയാണ് താമസിക്കുന്നത്?', weekend: 'നിങ്ങളുടെ ജില്ലയിൽ നിന്നുള്ള വാരാന്ത്യ യാത്രകൾ', hidden: 'അടുത്തുള്ള അധികം അറിയപ്പെടാത്ത ജില്ലകൾ' }
};
const LANGS = [['en', 'English'], ['ta', 'தமிழ்'], ['hi', 'हिन्दी'], ['te', 'తెలుగు'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം']];

// Advice that differs by who is travelling.
const TIPS = {
  abroad: ['Tamil Nadu has international airports at Chennai, Tiruchirappalli, Madurai and Coimbatore; most nationalities can use the Indian e-Visa.', 'UNESCO World Heritage here: the Great Living Chola Temples, Mamallapuram, the Nilgiri Mountain Railway and Gingee Fort.', 'Book state-run stays and coach tours through TTDC; monument tickets through the ASI.'],
  state: ['Overnight trains and SETC / KSRTC / APSRTC buses link Bengaluru, Hyderabad, Tirupati and Thiruvananthapuram to every place here.', 'TTDC runs package tours and Hotel Tamil Nadu stays in most temple towns.', 'Most extra-day trips are an hour or two by road: hire a government-permitted taxi.'],
  tn: ['Most of these are a long weekend or less from home.', 'TNSTC and SETC buses reach every district; TTDC runs weekend packages.', 'Off-season weekdays are quietest and cheapest.']
};

let anchors = [], places = {}, districts = [];
let seeOnce = new URLSearchParams(location.search).get('see');
const state = { who: 'state', anchor: '', home: '', days: 2, people: 4, lang: 'en' };

function stop(s) {
  const p = places[s];
  return p ? el('li', {}, el('a', { href: PLACE(p.id) }, p.short || p.name), p.area ? el('span', { class: 'note' }, ` · ${p.area.replace(/,?\s*\d+\s*km.*$/, '')}`) : '')
    : el('li', {}, el('a', { href: maps(`${s}, Tamil Nadu`), target: '_blank', rel: 'noopener noreferrer' }, s));
}

// Local spend for one more day: rooms, a taxi with driver, meals, tickets and small purchases.
function perDay(people) {
  const t = TIERS.comfortable;
  return Math.ceil(people / 2) * t.room + (people <= 4 ? 3000 : people <= 7 ? 4000 : 6000) + t.meal * people + 200 * people;
}

function extCard(x, n, ui) {
  const unesco = /UNESCO/.test(`${x.why} ${x.stops.join(' ')}`);
  return el('li', { class: 'ext-card' },
    el('p', { class: 'ext-plus' }, ui.plus(n), ' · ', `${x.km} km`, unesco ? el('span', { class: 'badge badge--ok' }, 'UNESCO') : ''),
    el('h3', {}, x.title),
    el('p', { class: 'ext-why' }, el('b', {}, `${ui.why}: `), x.why),
    el('ul', { class: 'ext-stops' }, ...x.stops.map(stop)));
}

function renderAnchor(a) {
  const ui = UI[state.lang];
  const pd = perDay(state.people);
  const url = `${location.origin}${location.pathname}?who=${state.who}&to=${a.id}&days=${state.days}`;
  const msg = `${a.name}: ${a.ext.map((x, i) => `${ui.plus(i + 1)} ${x.title}`).join(' · ')}. ${url}`;
  return el('div', { class: 'ext-out' },
    el('div', { class: 'ext-head' },
      el('p', { class: 'eyebrow' }, a.name, ' · ', el('span', { lang: 'ta' }, a.ta)),
      el('h2', {}, `${state.days} ${state.days === 1 ? 'day' : 'days'} → ${state.days + 3} days`),
      el('p', { class: 'ext-usual' }, el('b', {}, `${ui.usual}: `), a.usual, ' ', el('span', { class: 'ext-core' }, ...a.core.map((c, i) => [i ? ', ' : '', places[c] ? el('a', { href: PLACE(c) }, places[c].short || places[c].name) : c])))),
    el('ol', { class: 'ext-list' }, ...a.ext.map((x, i) => extCard(x, i + 1, ui))),
    el('div', { class: 'ext-money panel' },
      el('p', { class: 'ext-money-big' }, ui.money(money(pd))),
      el('p', { class: 'note' }, `For ${state.people} people (comfortable): rooms, a taxi with driver, meals, tickets and small buys, all spent locally. Three more days: about ${money(pd * 3)}.`),
      el('a', { class: 'btn', href: `https://wa.me/?text=${encodeURIComponent(msg)}`, target: '_blank', rel: 'noopener noreferrer' }, icon('phone'), ui.share)),
    el('ul', { class: 'ext-tips' }, ...(TIPS[state.who] || TIPS.state).map((t) => el('li', {}, t))));
}

function renderHome(d) {
  const ui = UI[state.lang];
  const near = anchors.map((a) => ({ a, k: Math.round(km(d, a) * 1.3) })).filter((x) => x.k < 330).sort((x, y) => x.k - y.k);
  const anchorDistricts = new Set(anchors.map((a) => a.district));
  const hidden = districts.filter((x) => x.id !== d.id && !anchorDistricts.has(x.id)).map((x) => ({ x, k: Math.round(km(d, x) * 1.3) }))
    .filter((y) => y.k < 200).sort((p, q) => p.k - q.k).slice(0, 6);
  return el('div', { class: 'ext-out' },
    el('div', { class: 'ext-head' }, el('p', { class: 'eyebrow' }, `${d.name} · `, el('span', { lang: 'ta' }, d.ta)), el('h2', {}, ui.weekend)),
    el('ol', { class: 'ext-list' }, ...near.slice(0, 6).map(({ a, k }) => el('li', { class: 'ext-card' },
      el('p', { class: 'ext-plus' }, `${k} km · ${k < 120 ? 'a day trip' : k < 220 ? 'one night' : 'a long weekend'}`),
      el('h3', {}, a.name),
      el('p', { class: 'ext-why' }, el('b', {}, 'Go beyond the usual: '), a.ext[0].title, '. ', a.ext[0].why),
      el('p', {}, el('a', { class: 'btn btn--sm btn--ghost', href: `?who=tn&to=${d.id}&see=${a.id}&days=2#ext-result` }, 'See all three extensions'))))),
    el('h2', { class: 'ext-sub' }, ui.hidden),
    el('ul', { class: 'ext-hidden' }, ...hidden.map(({ x, k }) => el('li', {},
      el('a', { href: new URL(`../../districts.html#${x.id}`, import.meta.url).href }, el('b', {}, x.name), ' ', el('span', { lang: 'ta' }, x.ta)),
      el('span', { class: 'note' }, ` · ${k} km`), el('p', {}, x.known.join(' · '))))),
    el('ul', { class: 'ext-tips' }, ...TIPS.tn.map((t) => el('li', {}, t))));
}

function labels() {
  const ui = UI[state.lang];
  $('#ext-title').textContent = ui.stay;
  $('#ext-where-l').textContent = state.who === 'tn' ? ui.home : ui.where;
  $('#ext-days-l').textContent = ui.days;
  $('#ext-people-l').textContent = ui.people;
  $('#ext-go').textContent = ui.go;
  document.documentElement.lang = state.lang === 'en' ? 'en-IN' : state.lang;
}

function fillWhere() {
  const sel = $('#ext-where');
  const opts = state.who === 'tn'
    ? districts.map((d) => [d.id, `${d.name} · ${d.ta}`])
    : anchors.filter((a) => a.who.includes(state.who)).map((a) => [a.id, a.name]);
  const cur = state.who === 'tn' ? state.home : state.anchor;
  sel.replaceChildren(...opts.map(([v, t]) => el('option', { value: v, selected: v === cur }, t)));
  if (!opts.some(([v]) => v === cur)) sel.value = opts[0][0];
  $('#ext-days-f').hidden = state.who === 'tn';
}

function show(scroll) {
  const v = $('#ext-where').value;
  if (state.who === 'tn') state.home = v; else state.anchor = v;
  const out = $('#ext-result');
  const see = state.who === 'tn' && anchors.find((a) => a.id === seeOnce);
  seeOnce = null;
  out.replaceChildren(see ? renderAnchor(see) : state.who === 'tn' ? renderHome(districts.find((d) => d.id === v)) : renderAnchor(anchors.find((a) => a.id === v)));
  out.hidden = false;
  store.set('ext-state', { who: state.who, lang: state.lang });
  if (scroll) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setWho(who) {
  state.who = who;
  for (const b of $$('.ext-who button')) b.setAttribute('aria-pressed', String(b.dataset.who === who));
  $('#ext-roots').hidden = who !== 'roots';
  $('#ext-form').hidden = who === 'roots';
  $('#ext-result').hidden = true;
  if (who === 'roots') return;
  state.people = who === 'abroad' ? 2 : 4;
  $('#ext-people').value = String(state.people);
  fillWhere();
}

Promise.all([fetch(EXT_URL).then((r) => r.json()), fetch(PLACES_URL).then((r) => r.json()), fetch(DIST_URL).then((r) => r.json())]).then(([e, p, d]) => {
  anchors = e.anchors; districts = d.districts;
  for (const x of p.places) places[x.id] = x;
  const qs = new URLSearchParams(location.search);
  const saved = store.get('ext-state', {}) || {};
  const langSel = $('#ext-lang');
  langSel.replaceChildren(...LANGS.map(([v, t]) => el('option', { value: v }, t)));
  state.lang = UI[qs.get('lang')] ? qs.get('lang') : UI[saved.lang] ? saved.lang : (document.documentElement.dataset.lang === 'ta' ? 'ta' : 'en');
  langSel.value = state.lang;
  langSel.addEventListener('change', () => { state.lang = langSel.value; labels(); if (!$('#ext-result').hidden) show(false); });
  for (const b of $$('.ext-who button')) b.addEventListener('click', () => setWho(b.dataset.who));
  $('#ext-days').addEventListener('change', (ev) => { state.days = Number(ev.target.value); });
  $('#ext-people').addEventListener('change', (ev) => { state.people = Number(ev.target.value); });
  $('#ext-form').addEventListener('submit', (ev) => { ev.preventDefault(); state.days = Number($('#ext-days').value); state.people = Number($('#ext-people').value); show(true); });
  const who = ['roots', 'abroad', 'state', 'tn'].includes(qs.get('who')) ? qs.get('who') : saved.who && saved.who !== 'roots' ? saved.who : 'state';
  if (qs.get('to')) { if (who === 'tn' && districts.some((x) => x.id === qs.get('to'))) state.home = qs.get('to'); else state.anchor = qs.get('to'); }
  if (/^[123]$/.test(qs.get('days') || '')) { state.days = Number(qs.get('days')); $('#ext-days').value = qs.get('days'); }
  setWho(who);
  labels();
  if (qs.get('to') && who !== 'roots') show(location.hash === '#ext-result');
}).catch((err) => { console.error(err); $('#ext-result').hidden = false; $('#ext-result').textContent = 'The planner could not load. Please refresh.'; });
