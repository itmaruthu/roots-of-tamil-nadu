// Stay longer: for each place visitors usually leave after a day or two, the hour-away reasons to stay.
// Four kinds of visitor: Tamil families abroad (sent to Find your roots), visitors from abroad,
// visitors from other states, and people who live in Tamil Nadu (weekends from their own district).
import { el, $, $$, icon, store } from './modules/dom.js';
import { TIERS, money } from './modules/cost.js';

const EXT_URL = new URL('../../data/extend.json', import.meta.url);
const PLACES_URL = new URL('../../data/places.json', import.meta.url);
const DIST_URL = new URL('../../data/districts.json', import.meta.url);
const I18N_URL = new URL('../../data/extend-i18n.json', import.meta.url);
const TTDC = 'https://www.ttdconline.com/';
export const EXT_KEY = 'roots-extensions';
const PASS_KEY = 'roots-passport';
const PLACE = (id) => new URL(`../../places/${id}.html`, import.meta.url).href;
const maps = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const R = 6371, RAD = Math.PI / 180;
const km = (a, b) => {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// Page wording in the six languages most visitors read. Place names and reasons stay in English for now.
const UI = {
  en: { stay: 'Stay one more day', where: 'Where are you going?', days: 'Days you planned', people: 'People', go: 'Show me what I would miss', usual: 'What most visitors do', plus: (n) => `+${n} day${n > 1 ? 's' : ''}`, why: 'Why stay', share: 'Send on WhatsApp', money: (x) => `One more day puts about ${x} into local hands`, home: 'Where do you live?', weekend: 'Weekends from your district', hidden: 'Less-visited districts near you', month: 'Month of travel', inSeason: 'Good time to go', best: (m) => `Best ${m}`, stayAt: 'Stay', ttdc: 'Book with TTDC', findStay: 'Find a stay', add: 'Add to my trip', added: 'In my trip', plan: 'My trip', planEmpty: 'Tick the extra days you like and your trip builds here.', save: 'Save my trip and stamps', saved: 'Saved on this device', passport: 'Tamil Nadu passport', reward: 'Proposed reward: 3 stamps = 10% off one TTDC stay', dayN: (n) => `Day ${n}` },
  ta: { stay: 'இன்னும் ஒரு நாள் தங்குங்கள்', where: 'எங்கே செல்கிறீர்கள்?', days: 'திட்டமிட்ட நாட்கள்', people: 'எத்தனை பேர்', go: 'தவறவிடுவதைப் பாருங்கள்', usual: 'பெரும்பாலான பயணிகள் செய்வது', plus: (n) => `+${n} நாள்`, why: 'ஏன் தங்க வேண்டும்', share: 'வாட்ஸ்அப்பில் அனுப்பு', money: (x) => `இன்னும் ஒரு நாள் தங்கினால் சுமார் ${x} உள்ளூர் மக்களுக்குச் செல்கிறது`, home: 'நீங்கள் வசிக்கும் மாவட்டம்', weekend: 'உங்கள் மாவட்டத்திலிருந்து வார இறுதிப் பயணங்கள்', hidden: 'அருகில் அதிகம் அறியப்படாத மாவட்டங்கள்', month: 'பயண மாதம்', inSeason: 'செல்ல நல்ல காலம்', best: (m) => `சிறந்த காலம் ${m}`, stayAt: 'தங்குமிடம்', ttdc: 'TTDC-யில் முன்பதிவு', findStay: 'தங்குமிடம் தேடு', add: 'என் பயணத்தில் சேர்', added: 'பயணத்தில் உள்ளது', plan: 'என் பயணம்', planEmpty: 'விரும்பும் கூடுதல் நாட்களைத் தேர்ந்தெடுங்கள்; பயணம் இங்கே உருவாகும்.', save: 'பயணத்தையும் முத்திரைகளையும் சேமி', saved: 'இந்தச் சாதனத்தில் சேமிக்கப்பட்டது', passport: 'தமிழ்நாடு பயணக் கடவுச்சீட்டு', reward: 'முன்மொழிவு: 3 முத்திரைகள் = TTDC தங்குமிடத்தில் 10% தள்ளுபடி', dayN: (n) => `நாள் ${n}` },
  hi: { stay: 'एक दिन और रुकिए', where: 'आप कहाँ जा रहे हैं?', days: 'आपने कितने दिन सोचे हैं', people: 'कितने लोग', go: 'देखिए, क्या छूट रहा है', usual: 'ज़्यादातर यात्री क्या करते हैं', plus: (n) => `+${n} दिन`, why: 'क्यों रुकें', share: 'व्हाट्सऐप पर भेजें', money: (x) => `एक और दिन रुकने से लगभग ${x} स्थानीय लोगों तक पहुँचता है`, home: 'आप कहाँ रहते हैं?', weekend: 'आपके ज़िले से सप्ताहांत यात्राएँ', hidden: 'पास के कम देखे गए ज़िले', month: 'यात्रा का महीना', inSeason: 'जाने का अच्छा समय', best: (m) => `सबसे अच्छा ${m}`, stayAt: 'ठहरें', ttdc: 'TTDC से बुक करें', findStay: 'ठहरने की जगह खोजें', add: 'मेरी यात्रा में जोड़ें', added: 'यात्रा में है', plan: 'मेरी यात्रा', planEmpty: 'जो अतिरिक्त दिन पसंद हों उन्हें चुनें, आपकी यात्रा यहाँ बनेगी।', save: 'यात्रा और मुहरें सहेजें', saved: 'इस डिवाइस पर सहेजा गया', passport: 'तमिलनाडु पासपोर्ट', reward: 'प्रस्तावित इनाम: 3 मुहरें = एक TTDC ठहराव पर 10% छूट', dayN: (n) => `दिन ${n}` },
  te: { stay: 'ఇంకో రోజు ఉండండి', where: 'మీరు ఎక్కడికి వెళ్తున్నారు?', days: 'మీరు అనుకున్న రోజులు', people: 'ఎంత మంది', go: 'ఏమి మిస్ అవుతున్నారో చూడండి', usual: 'చాలా మంది యాత్రికులు చేసేది', plus: (n) => `+${n} రోజు`, why: 'ఎందుకు ఉండాలి', share: 'వాట్సాప్‌లో పంపండి', money: (x) => `ఇంకో రోజు ఉంటే సుమారు ${x} స్థానికులకు చేరుతుంది`, home: 'మీరు ఎక్కడ ఉంటారు?', weekend: 'మీ జిల్లా నుండి వారాంతపు యాత్రలు', hidden: 'దగ్గర్లో తక్కువ మంది చూసే జిల్లాలు', month: 'ప్రయాణ నెల', inSeason: 'వెళ్ళడానికి మంచి సమయం', best: (m) => `ఉత్తమ కాలం ${m}`, stayAt: 'బస', ttdc: 'TTDCలో బుక్ చేయండి', findStay: 'బస వెతకండి', add: 'నా యాత్రలో చేర్చండి', added: 'యాత్రలో ఉంది', plan: 'నా యాత్ర', planEmpty: 'మీకు నచ్చిన అదనపు రోజులను ఎంచుకోండి, మీ యాత్ర ఇక్కడ తయారవుతుంది.', save: 'యాత్ర, ముద్రలు సేవ్ చేయండి', saved: 'ఈ పరికరంలో సేవ్ అయింది', passport: 'తమిళనాడు పాస్‌పోర్ట్', reward: 'ప్రతిపాదిత బహుమతి: 3 ముద్రలు = ఒక TTDC బసపై 10% తగ్గింపు', dayN: (n) => `రోజు ${n}` },
  kn: { stay: 'ಇನ್ನೊಂದು ದಿನ ಇರಿ', where: 'ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗುತ್ತಿದ್ದೀರಿ?', days: 'ನೀವು ಯೋಜಿಸಿದ ದಿನಗಳು', people: 'ಎಷ್ಟು ಜನ', go: 'ನೀವು ಏನನ್ನು ತಪ್ಪಿಸಿಕೊಳ್ಳುತ್ತೀರಿ ನೋಡಿ', usual: 'ಹೆಚ್ಚಿನ ಯಾತ್ರಿಕರು ಮಾಡುವುದು', plus: (n) => `+${n} ದಿನ`, why: 'ಏಕೆ ಉಳಿಯಬೇಕು', share: 'ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಕಳುಹಿಸಿ', money: (x) => `ಇನ್ನೊಂದು ದಿನ ಉಳಿದರೆ ಸುಮಾರು ${x} ಸ್ಥಳೀಯರಿಗೆ ತಲುಪುತ್ತದೆ`, home: 'ನೀವು ಎಲ್ಲಿ ವಾಸಿಸುತ್ತೀರಿ?', weekend: 'ನಿಮ್ಮ ಜಿಲ್ಲೆಯಿಂದ ವಾರಾಂತ್ಯದ ಪ್ರವಾಸಗಳು', hidden: 'ಹತ್ತಿರದ ಕಡಿಮೆ ಜನ ನೋಡುವ ಜಿಲ್ಲೆಗಳು', month: 'ಪ್ರಯಾಣದ ತಿಂಗಳು', inSeason: 'ಹೋಗಲು ಒಳ್ಳೆಯ ಸಮಯ', best: (m) => `ಉತ್ತಮ ಕಾಲ ${m}`, stayAt: 'ವಸತಿ', ttdc: 'TTDCಯಲ್ಲಿ ಬುಕ್ ಮಾಡಿ', findStay: 'ವಸತಿ ಹುಡುಕಿ', add: 'ನನ್ನ ಪ್ರವಾಸಕ್ಕೆ ಸೇರಿಸಿ', added: 'ಪ್ರವಾಸದಲ್ಲಿದೆ', plan: 'ನನ್ನ ಪ್ರವಾಸ', planEmpty: 'ನಿಮಗೆ ಇಷ್ಟವಾದ ಹೆಚ್ಚುವರಿ ದಿನಗಳನ್ನು ಆರಿಸಿ, ನಿಮ್ಮ ಪ್ರವಾಸ ಇಲ್ಲಿ ತಯಾರಾಗುತ್ತದೆ.', save: 'ಪ್ರವಾಸ ಮತ್ತು ಮುದ್ರೆಗಳನ್ನು ಉಳಿಸಿ', saved: 'ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ', passport: 'ತಮಿಳುನಾಡು ಪಾಸ್‌ಪೋರ್ಟ್', reward: 'ಪ್ರಸ್ತಾವಿತ ಬಹುಮಾನ: 3 ಮುದ್ರೆಗಳು = ಒಂದು TTDC ವಸತಿಯಲ್ಲಿ 10% ರಿಯಾಯಿತಿ', dayN: (n) => `ದಿನ ${n}` },
  ml: { stay: 'ഒരു ദിവസം കൂടി താമസിക്കൂ', where: 'നിങ്ങൾ എവിടേക്കാണ് പോകുന്നത്?', days: 'നിങ്ങൾ പ്ലാൻ ചെയ്ത ദിവസങ്ങൾ', people: 'എത്ര പേർ', go: 'നിങ്ങൾക്ക് നഷ്ടമാകുന്നത് കാണൂ', usual: 'മിക്ക യാത്രക്കാരും ചെയ്യുന്നത്', plus: (n) => `+${n} ദിവസം`, why: 'എന്തിന് താമസിക്കണം', share: 'വാട്ട്സ്ആപ്പിൽ അയയ്ക്കൂ', money: (x) => `ഒരു ദിവസം കൂടി താമസിച്ചാൽ ഏകദേശം ${x} നാട്ടുകാർക്ക് ലഭിക്കും`, home: 'നിങ്ങൾ എവിടെയാണ് താമസിക്കുന്നത്?', weekend: 'നിങ്ങളുടെ ജില്ലയിൽ നിന്നുള്ള വാരാന്ത്യ യാത്രകൾ', hidden: 'അടുത്തുള്ള അധികം അറിയപ്പെടാത്ത ജില്ലകൾ', month: 'യാത്രാ മാസം', inSeason: 'പോകാൻ നല്ല സമയം', best: (m) => `മികച്ച സമയം ${m}`, stayAt: 'താമസം', ttdc: 'TTDC-യിൽ ബുക്ക് ചെയ്യൂ', findStay: 'താമസം തിരയൂ', add: 'എന്റെ യാത്രയിൽ ചേർക്കൂ', added: 'യാത്രയിലുണ്ട്', plan: 'എന്റെ യാത്ര', planEmpty: 'ഇഷ്ടമുള്ള അധിക ദിവസങ്ങൾ തിരഞ്ഞെടുക്കൂ, നിങ്ങളുടെ യാത്ര ഇവിടെ രൂപപ്പെടും.', save: 'യാത്രയും മുദ്രകളും സേവ് ചെയ്യൂ', saved: 'ഈ ഉപകരണത്തിൽ സേവ് ചെയ്തു', passport: 'തമിഴ്നാട് പാസ്‌പോർട്ട്', reward: 'നിർദ്ദേശിത സമ്മാനം: 3 മുദ്രകൾ = ഒരു TTDC താമസത്തിന് 10% ഇളവ്', dayN: (n) => `ദിവസം ${n}` }
};
const LANGS = [['en', 'English'], ['ta', 'தமிழ் (Tamil)'], ['hi', 'हिन्दी (Hindi)'], ['te', 'తెలుగు (Telugu)'], ['kn', 'ಕನ್ನಡ (Kannada)'], ['ml', 'മലയാളം (Malayalam)']];

// Advice that differs by who is travelling.
const TIPS = {
  abroad: ['Tamil Nadu has international airports at Chennai, Tiruchirappalli, Madurai and Coimbatore; most nationalities can use the Indian e-Visa.', 'UNESCO World Heritage here: the Great Living Chola Temples, Mamallapuram, the Nilgiri Mountain Railway and Gingee Fort.', 'Book state-run stays and coach tours through TTDC; monument tickets through the ASI.'],
  state: ['Overnight trains and SETC / KSRTC / APSRTC buses link Bengaluru, Hyderabad, Tirupati and Thiruvananthapuram to every place here.', 'TTDC runs package tours and Hotel Tamil Nadu stays in most temple towns.', 'Most extra-day trips are an hour or two by road: hire a government-permitted taxi.'],
  tn: ['Most of these are a long weekend or less from home.', 'TNSTC and SETC buses reach every district; TTDC runs weekend packages.', 'Off-season weekdays are quietest and cheapest.']
};

let anchors = [], places = {}, districts = [], i18n = {};
let seeOnce = new URLSearchParams(location.search).get('see');
const state = { who: 'state', anchor: '', home: '', days: 2, people: 4, lang: 'en', month: new Date().getMonth() + 1, picked: new Set() };

const monthName = (m, lang = state.lang) => new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : lang, { month: 'short' }).format(new Date(2026, m - 1, 1));
// Months as a readable range, e.g. [10,11,12,1,2,3] -> "Oct–Mar".
function range(ms) {
  const start = ms.find((m) => !ms.includes(m === 1 ? 12 : m - 1)) ?? ms[0];
  const end = ms.find((m) => !ms.includes(m === 12 ? 1 : m + 1)) ?? ms[ms.length - 1];
  return start === end ? monthName(start) : `${monthName(start)}–${monthName(end)}`;
}
function seasonBadge(ms, ui) {
  if (!ms) return '';
  return ms.includes(state.month) ? el('span', { class: 'badge badge--season' }, ui.inSeason) : el('span', { class: 'badge badge--off' }, ui.best(range(ms)));
}
// Title and reason in the reader's language where a translation exists.
function words(a, i) {
  const tr = i18n[state.lang]?.[a.id]?.[i];
  return tr ? { title: tr[0], why: tr[1], lang: state.lang } : { title: a.ext[i].title, why: a.ext[i].why, lang: null };
}
// One passport stamp per extension: Murugan's six abodes, UNESCO, or Heritage.
function stampOf(x) {
  const all = `${x.title} ${x.why} ${x.stops.join(' ')}`;
  return /Murugan|Arupadai|murugan/.test(all) ? 'Arupadai Veedu' : /UNESCO/.test(all) ? 'UNESCO' : /\b(beach|sea|falls|lake|hills?|forest|tea|waterfalls?|wildlife|tiger|elephants?)\b/i.test(all) ? 'Nature' : 'Heritage';
}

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

function extCard(a, i, ui, onToggle) {
  const x = a.ext[i], n = i + 1, w = words(a, i);
  const key = `${a.id}:${i}`;
  const on = state.picked.has(key);
  const unesco = /UNESCO/.test(`${x.why} ${x.stops.join(' ')}`);
  const btn = el('button', { type: 'button', class: 'btn btn--sm btn--ghost ext-add', 'aria-pressed': String(on) }, on ? `✓ ${ui.added}` : `+ ${ui.add}`);
  btn.addEventListener('click', () => onToggle(key));
  return el('li', { class: `ext-card${on ? ' is-picked' : ''}` },
    el('p', { class: 'ext-plus' }, ui.plus(n), ' · ', `${x.km} km`, unesco ? el('span', { class: 'badge badge--ok' }, 'UNESCO') : '', seasonBadge(x.months || a.best, ui)),
    el('h3', { lang: w.lang }, w.title),
    el('p', { class: 'ext-why' }, el('b', {}, `${ui.why}: `), el('span', { lang: w.lang }, w.why)),
    el('ul', { class: 'ext-stops' }, ...x.stops.map(stop)),
    x.stay ? el('p', { class: 'ext-stay' }, el('b', {}, `${ui.stayAt}:`), x.stay.name,
      x.stay.ttdc ? el('a', { href: TTDC, target: '_blank', rel: 'noopener noreferrer' }, `${ui.ttdc} ↗`)
        : el('a', { href: maps(`hotels near ${x.stops.map((s) => places[s]?.name || s)[0]}`), target: '_blank', rel: 'noopener noreferrer' }, `${ui.findStay} ↗`)) : '',
    el('div', { class: 'ext-card-foot' }, btn, el('span', { class: 'ext-stamp', title: 'Passport stamp' }, `★ ${stampOf(x)}`)));
}

function picks(a) { return a.ext.map((x, i) => i).filter((i) => state.picked.has(`${a.id}:${i}`)); }

function planPanel(a, ui) {
  const chosen = picks(a);
  const pd = perDay(state.people);
  const url = `${location.origin}${location.pathname}?who=${state.who}&to=${a.id}&days=${state.days}&lang=${state.lang}`;
  const lines = [`${a.name}: ${ui.dayN(1)}${state.days > 1 ? `–${state.days}` : ''} · ${a.usual}`,
    ...chosen.map((i, k) => `${ui.dayN(state.days + k + 1)} · ${words(a, i).title} (${a.ext[i].stay?.name || ''})`)];
  const msg = `${ui.plan}: ${state.days} → ${state.days + chosen.length}\n${lines.join('\n')}\n${url}`;
  const passport = store.get(PASS_KEY, []) || [];
  const saveBtn = el('button', { type: 'button', class: 'btn btn--ghost', disabled: !chosen.length }, ui.save);
  const status = el('p', { class: 'note', 'aria-live': 'polite' });
  saveBtn.addEventListener('click', () => {
    const list = store.get(EXT_KEY, []) || [];
    list.unshift({ at: Date.now(), anchor: a.id, who: state.who, lang: state.lang, month: state.month, people: state.people, days: state.days,
      added: chosen.length, spend: pd * chosen.length, picks: chosen.map((i) => a.ext[i].title) });
    store.set(EXT_KEY, list.slice(0, 50));
    const stamps = new Set(store.get(PASS_KEY, []) || []);
    for (const i of chosen) stamps.add(`${a.id}:${i}:${stampOf(a.ext[i])}`);
    store.set(PASS_KEY, [...stamps]);
    status.textContent = `${ui.saved}.`;
    show(false, true);
  });
  return el('div', { class: 'panel ext-plan', id: 'ext-plan' },
    el('h3', {}, `${ui.plan}: ${state.days} → ${state.days + chosen.length}${state.lang === 'en' ? (state.days + chosen.length === 1 ? ' day' : ' days') : ''}`),
    chosen.length ? el('ol', {}, ...lines.map((l) => el('li', {}, l))) : el('p', { class: 'note' }, ui.planEmpty),
    el('p', { class: 'ext-money-big' }, ui.money(money(pd))),
    el('p', { class: 'note' }, `For ${state.people} people (comfortable): rooms, a taxi with driver, meals, tickets and small buys, all spent locally.${chosen.length ? ` Your ${chosen.length} extra day${chosen.length > 1 ? 's' : ''}: about ${money(pd * chosen.length)}.` : ''}`),
    el('div', { class: 'ext-plan-acts' },
      el('a', { class: 'btn', href: `https://wa.me/?text=${encodeURIComponent(msg)}`, target: '_blank', rel: 'noopener noreferrer' }, icon('phone'), ui.share),
      saveBtn),
    status,
    el('div', { class: 'ext-passport' }, el('b', {}, `${ui.passport}: ${passport.length} ★`),
      ...[...new Set(passport.map((p) => p.split(':')[2]))].map((k) => el('span', { class: 'ext-stamp' }, `★ ${k}`)),
      el('span', { class: 'note' }, `${ui.reward} (concept).`)));
}

function renderAnchor(a) {
  const ui = UI[state.lang];
  const toggle = (key) => {
    if (state.picked.has(key)) state.picked.delete(key); else state.picked.add(key);
    show(false, true);
  };
  return el('div', { class: 'ext-out' },
    el('div', { class: 'ext-head' },
      el('p', { class: 'eyebrow' }, a.name, ' · ', el('span', { lang: 'ta' }, a.ta), ' · ', monthName(state.month)),
      el('h2', {}, state.lang === 'en' ? `${state.days} ${state.days === 1 ? 'day' : 'days'} → ${state.days + 3} days` : `${state.days} → ${state.days + 3}`),
      el('p', { class: 'ext-usual' }, el('b', {}, `${ui.usual}: `), a.usual, ' ', el('span', { class: 'ext-core' }, ...a.core.map((c, i) => [i ? ', ' : '', places[c] ? el('a', { href: PLACE(c) }, places[c].short || places[c].name) : c])))),
    el('ol', { class: 'ext-list' }, ...a.ext.map((x, i) => extCard(a, i, ui, toggle))),
    planPanel(a, ui),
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
      el('p', { class: 'ext-plus' }, `${k} km · ${k < 120 ? 'a day trip' : k < 220 ? 'one night' : 'a long weekend'}`, seasonBadge(a.best, ui)),
      el('h3', {}, a.name),
      el('p', { class: 'ext-why' }, el('b', {}, 'Go beyond the usual: '), el('span', { lang: words(a, 0).lang }, words(a, 0).title, '. ', words(a, 0).why)),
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
  $('#ext-month-l').textContent = ui.month;
  for (const o of $$('#ext-month option')) o.textContent = monthName(Number(o.value));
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

function show(scroll, keepFocus) {
  const v = $('#ext-where').value;
  const focusKey = keepFocus && document.activeElement?.closest('.ext-card') ? [...$$('.ext-card')].indexOf(document.activeElement.closest('.ext-card')) : -1;
  if (state.who === 'tn') state.home = v; else state.anchor = v;
  const out = $('#ext-result');
  const see = state.who === 'tn' && anchors.find((a) => a.id === seeOnce);
  seeOnce = null;
  out.replaceChildren(see ? renderAnchor(see) : state.who === 'tn' ? renderHome(districts.find((d) => d.id === v)) : renderAnchor(anchors.find((a) => a.id === v)));
  out.hidden = false;
  if (focusKey >= 0) $$('.ext-card .ext-add')[focusKey]?.focus({ preventScroll: true });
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

Promise.all([fetch(EXT_URL).then((r) => r.json()), fetch(PLACES_URL).then((r) => r.json()), fetch(DIST_URL).then((r) => r.json()), fetch(I18N_URL).then((r) => r.json()).catch(() => ({})),]).then(([e, p, d, tr]) => {
  anchors = e.anchors; districts = d.districts; i18n = tr;
  for (const x of p.places) places[x.id] = x;
  const qs = new URLSearchParams(location.search);
  const saved = store.get('ext-state', {}) || {};
  const langSel = $('#ext-lang');
  langSel.replaceChildren(...LANGS.map(([v, t]) => el('option', { value: v }, t)));
  state.lang = UI[qs.get('lang')] ? qs.get('lang') : UI[saved.lang] ? saved.lang : (document.documentElement.dataset.lang === 'ta' ? 'ta' : 'en');
  langSel.value = state.lang;
  langSel.addEventListener('change', () => { state.lang = langSel.value; labels(); if (!$('#ext-result').hidden) show(false); });
  for (const b of $$('.ext-who button')) b.addEventListener('click', () => setWho(b.dataset.who));
  const mSel = $('#ext-month');
  if (/^([1-9]|1[0-2])$/.test(qs.get('month') || '')) state.month = Number(qs.get('month'));
  mSel.replaceChildren(...Array.from({ length: 12 }, (_, i) => el('option', { value: String(i + 1), selected: i + 1 === state.month }, monthName(i + 1))));
  mSel.addEventListener('change', () => { state.month = Number(mSel.value); if (!$('#ext-result').hidden) show(false); });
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
