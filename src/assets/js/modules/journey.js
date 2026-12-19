// The homecoming journey: a family's request followed from "sent" to "trip confirmed".
// In the pilot each step is done by a real person (coordinator, Ooru Nanbar, temple, elders).
// Here it plays out in seconds so a visitor can see the whole service. Requests are kept on this
// device only, and the Tourism Department dashboard (dept.html) reads them from the same store.
import { el, icon, t, store, prefersReducedMotion } from './dom.js';
import { estimate, split, money, currencyFor } from './cost.js';

export const REQUESTS_KEY = 'roots-requests';
const R = 6371, RAD = Math.PI / 180;
const km = (a, b) => {
  const h = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const road = (a, b) => Math.round(km(a, b) * 1.3 / 5) * 5;
const maps = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

// The five checks every Ooru Nanbar passes (see nanbar.html#checks).
const CHECKS = [
  ['Identity and address', 'அடையாளமும் முகவரியும்'],
  ['Vouched for by the panchayat or temple committee', 'ஊராட்சி அல்லது கோயில் குழு உறுதியளிப்பு'],
  ['Police verification', 'காவல் சரிபார்ப்பு'],
  ['Met at home by the Roots coordinator', 'Roots ஒருங்கிணைப்பாளர் வீட்டில் சந்திப்பு'],
  ['Bank name match and training', 'வங்கிப் பெயர் பொருத்தமும் பயிற்சியும்']
];

/** All requests saved on this device, newest first. */
export const savedRequests = () => (store.get(REQUESTS_KEY, []) || []).filter((r) => r && r.district);

function saveRequest(r) {
  const all = savedRequests().filter((x) => x.id !== r.id);
  store.set(REQUESTS_KEY, [r, ...all].slice(0, 50));
}

const refFor = (d) => `RTN-${d.id.slice(0, 3).toUpperCase()}-${String(Math.floor(1000 + Math.random() * 9000))}`;

/**
 * Build the journey panel.
 * @param {object} o  f: the form, res: the plan, nanbars, districts, places, guide (districtguide.json), people
 */
export function journey(o) {
  const { f, res, nanbars, districts, places, guide } = o;
  const d = res.d;
  const where = f.village || d.name;
  const box = el('section', { class: 'journey', id: 'journey', 'aria-labelledby': 'journey-title' });
  const steps = el('ol', { class: 'journey-steps' });
  const live = el('p', { class: 'sr-only', 'aria-live': 'polite' });

  // Nearest sample Ooru Nanbar by district centre; the pilot matches someone from the village itself.
  const dc = (n) => { const nd = districts.find((x) => x.id === n.district); return nd ? km(d, nd) : 1e9; };
  const nb = [...nanbars].sort((a, b) => dc(a) - dc(b))[0];
  const nbDist = nb ? districts.find((x) => x.id === nb.district) : null;
  const sameDistrict = nb && nb.district === d.id;

  // What Roots already knows about the district, from its own data: no guessing.
  const g = (guide && guide.districts && guide.districts[d.id]) || {};
  const fest = (g.festivals || []).slice(0, 3);
  const digs = (g.archaeology || []).slice(0, 2);
  const nearPlaces = places.map((p) => ({ p, k: km(d, p) })).filter((x) => x.k < 60 && ['temple', 'heritage'].includes(x.p.type))
    .sort((a, b) => a.k - b.k).slice(0, 3);
  const local = split(estimate({ days: res.days, people: o.people || (f.kids ? 4 : 2), tier: 'comfortable', kids: f.kids, abroad: currencyFor(f.from) !== 'INR' }))[0];

  const STAGES = [
    { key: 'sent', en: 'Request received', ta: 'கோரிக்கை கிடைத்தது', who: ['Roots coordinator', 'Roots ஒருங்கிணைப்பாளர்'], when: ['Today', 'இன்று'] },
    { key: 'match', en: 'Ooru Nanbar matched', ta: 'ஊர் நண்பர் இணைக்கப்பட்டார்', who: ['District coordinator', 'மாவட்ட ஒருங்கிணைப்பாளர்'], when: ['Within 2 days', '2 நாட்களுக்குள்'] },
    { key: 'visit', en: 'Village search', ta: 'ஊரில் தேடல்', who: ['Your Ooru Nanbar', 'உங்கள் ஊர் நண்பர்'], when: ['Within 7 days', '7 நாட்களுக்குள்'] },
    { key: 'report', en: 'Village report ready', ta: 'ஊர் அறிக்கை தயார்', who: ['Ooru Nanbar and coordinator', 'ஊர் நண்பரும் ஒருங்கிணைப்பாளரும்'], when: ['Within 10 days', '10 நாட்களுக்குள்'] },
    { key: 'trip', en: 'Homecoming confirmed', ta: 'ஊர்வருகை உறுதி', who: ['You, with the family', 'நீங்களும் குடும்பமும்'], when: ['Before you fly', 'பயணத்துக்கு முன்'] }
  ];

  function body(key, req) {
    if (key === 'sent') return [
      el('p', {}, t(`Reference ${req.id}. The ${d.name} coordinator has your village, taluk and kuladeivam.`, `குறிப்பு எண் ${req.id}. ${d.name} ஒருங்கிணைப்பாளரிடம் உங்கள் ஊர், வட்டம், குலதெய்வம் விவரங்கள் உள்ளன.`)),
      el('ul', { class: 'journey-facts' },
        el('li', {}, el('b', {}, t('Village', 'ஊர்')), `${where}${f.taluk ? `, ${f.taluk} taluk` : ''}, ${d.name} · ${d.ta}`),
        el('li', {}, el('b', {}, t('Kuladeivam', 'குலதெய்வம்')), f.temple || t('Not known yet: the Nanbar will ask the elders', 'இன்னும் தெரியவில்லை: பெரியவர்களிடம் கேட்போம்')),
        el('li', {}, el('b', {}, t('Trip', 'பயணம்')), `${res.days} ${t('days', 'நாட்கள்')}${f.from ? ` · ${t('from', 'இருந்து')} ${f.from}` : ''}`))
    ];
    if (key === 'match') return nb ? [
      el('div', { class: 'journey-nb' },
        el('span', { class: 'nanbar-face', 'aria-hidden': 'true' }, nb.name.charAt(0)),
        el('div', {}, el('p', { class: 'journey-nb-name' }, nb.name, ' ', el('span', { lang: 'ta' }, nb.ta), ' ', el('span', { class: 'nanbar-tag' }, t('Sample', 'மாதிரி'))),
          el('p', { class: 'note' }, `${nb.village}, ${nbDist ? nbDist.name : ''} · ${nb.work} · ${t('speaks', 'பேசும் மொழிகள்')} ${nb.langs.join(', ')}`))),
      el('ul', { class: 'journey-checks', 'aria-label': t('Five checks passed', 'ஐந்து சரிபார்ப்புகள்') }, ...CHECKS.map(([en, ta]) => el('li', {}, t(en, ta)))),
      el('p', { class: 'note' }, sameDistrict
        ? t(`Matched by village first, then taluk, then district. In the pilot the Nanbar is from ${where} itself.`, `முதலில் ஊர், பிறகு வட்டம், பிறகு மாவட்டம் என்று இணைக்கிறோம்.`)
        : t(`No Nanbar in ${d.name} yet, so the nearest one is shown. This gap goes straight onto the Tourism Department dashboard as "recruit here next".`, `${d.name}-இல் இன்னும் ஊர் நண்பர் இல்லை; அருகிலுள்ளவர் காட்டப்படுகிறார். இந்த இடைவெளி சுற்றுலாத் துறை அட்டவணையில் "அடுத்து இங்கே சேர்க்கவும்" என்று தெரியும்.`))
    ] : [el('p', {}, t('No Nanbar profile loaded.', 'ஊர் நண்பர் விவரம் இல்லை.'))];
    if (key === 'visit') return [
      el('ul', { class: 'journey-tasks' },
        el('li', {}, t(`Finds the family street in ${where} and the old house, if it still stands`, `${where}-இல் குடும்பத் தெருவையும், இருந்தால் பழைய வீட்டையும் கண்டுபிடிப்பார்`)),
        el('li', {}, f.temple ? t(`Meets the priest or trustee of ${f.temple} and asks the festival days`, `${f.temple} கோயில் பூசாரி அல்லது அறங்காவலரைச் சந்தித்து திருவிழா நாட்களைக் கேட்பார்`) : t('Asks the elders which kuladeivam the family belongs to', 'குடும்பத்தின் குலதெய்வம் எது என்று பெரியவர்களிடம் கேட்பார்')),
        el('li', {}, t('Records a short voice message from an elder who remembers the family', 'குடும்பத்தை நினைவில் வைத்திருக்கும் பெரியவரின் குரல் செய்தியைப் பதிவு செய்வார்')),
        el('li', {}, t('Checks the road, a clean toilet, drinking water and the nearest hospital', 'சாலை, சுத்தமான கழிவறை, குடிநீர், அருகிலுள்ள மருத்துவமனையைச் சரிபார்ப்பார்'))),
      el('p', { class: 'note' }, t('Every visit is logged with time and place on the Nanbar\'s phone, so the coordinator can follow it.', 'ஒவ்வொரு வருகையும் நேரம், இடத்துடன் பதிவாகும்; ஒருங்கிணைப்பாளர் பின்தொடரலாம்.'))
    ];
    if (key === 'report') return [reportCard()];
    return [
      el('ul', { class: 'journey-facts' },
        el('li', {}, el('b', {}, t('Day 1', 'நாள் 1')), t(`${nb ? nb.name : 'Your Ooru Nanbar'} meets you at ${res.air.name} or your hotel and takes you to ${where}`, `${nb ? nb.name : 'உங்கள் ஊர் நண்பர்'} உங்களை ${res.air.name} அல்லது விடுதியில் சந்தித்து ${where}-க்கு அழைத்துச் செல்வார்`)),
        el('li', {}, el('b', {}, t('Payment', 'கட்டணம்')), t('You pay Roots; the Nanbar, cooks and hosts are paid after the visit, never cash in hand.', 'நீங்கள் Roots-க்குச் செலுத்துகிறீர்கள்; வருகைக்குப் பின் ஊர் நண்பருக்கும் சமையலருக்கும் பணம்.')),
        el('li', {}, el('b', {}, t('Safety', 'பாதுகாப்பு')), t('Live location shared with the coordinator on village days; 112 and the coordinator on one tap.', 'ஊர் நாட்களில் ஒருங்கிணைப்பாளருடன் நேரடி இருப்பிடப் பகிர்வு; 112 ஒரே தொடுதலில்.')),
        el('li', {}, el('b', {}, t('Stays in the village', 'ஊருக்குக் கிடைப்பது')), t(`About ${money(local.amt)} (${local.pct}%) of this trip goes to local people: the Nanbar, cooks, drivers, hotels and the temple.`, `இந்தப் பயணத்தில் சுமார் ${money(local.amt)} (${local.pct}%) உள்ளூர் மக்களுக்குச் செல்கிறது.`))),
      el('p', { class: 'note' }, t('After the trip the Nanbar can do a pooja in your name and send a video, so the link to the village stays.', 'பயணத்துக்குப் பின் உங்கள் பெயரில் பூஜை செய்து வீடியோ அனுப்பலாம்; ஊருடனான உறவு தொடரும்.'))
    ];
  }

  function reportCard() {
    const villageQ = `${where}${f.taluk ? `, ${f.taluk}` : ''}, ${d.name}, Tamil Nadu`;
    const row = (label, ...kids) => el('div', { class: 'report-row' }, el('p', { class: 'report-l' }, label), el('div', {}, ...kids));
    return el('article', { class: 'report' },
      el('header', { class: 'report-head' },
        el('p', { class: 'eyebrow' }, t('Village report', 'ஊர் அறிக்கை'), ' · ', el('span', { lang: 'ta' }, 'ஊர் அறிக்கை')),
        el('h4', {}, `${where}`, el('span', {}, ` · ${f.taluk ? `${f.taluk} taluk, ` : ''}${d.name} district`))),
      row(t('Where', 'இடம்'), el('a', { href: maps(villageQ), target: '_blank', rel: 'noopener noreferrer' }, icon('pin'), t('Open the village on a map', 'வரைபடத்தில் ஊரைத் திறக்க')),
        el('p', { class: 'note' }, t(`${road(res.air, d)} km by road from ${res.air.name}. The Nanbar pins the exact street and house.`, `${res.air.name}-இலிருந்து சாலை வழியாக ${road(res.air, d)} கி.மீ.`))),
      row(t('Family temple', 'குலதெய்வக் கோயில்'), f.temple
        ? el('a', { href: maps(`${f.temple} temple ${where} ${d.name}`), target: '_blank', rel: 'noopener noreferrer' }, icon('temple'), f.temple)
        : el('p', {}, t('To be found with the elders', 'பெரியவர்களுடன் கண்டுபிடிக்கப்படும்')),
        el('p', { class: 'note' }, t('Photos, the priest\'s number and the pongal or abhishekam booking come in the real report.', 'புகைப்படங்கள், பூசாரியின் எண், பொங்கல் / அபிஷேக முன்பதிவு உண்மையான அறிக்கையில் வரும்.'))),
      fest.length ? row(t('Best times to come', 'வர ஏற்ற காலம்'), el('ul', {}, ...fest.map(([n, note]) => el('li', {}, el('b', {}, n), ` · ${note.split(' · ').slice(0, 2).join(' · ')}`)))) : '',
      (nearPlaces.length || digs.length) ? row(t('Heritage nearby', 'அருகிலுள்ள பாரம்பரியம்'), el('ul', {},
        ...nearPlaces.map(({ p, k }) => el('li', {}, el('a', { href: new URL(`../../places/${p.id}.html`, import.meta.url).href }, p.short || p.name), ` · ${Math.round(k * 1.3)} km`)),
        ...digs.map(([n, note]) => el('li', {}, el('b', {}, n), ` · ${note.split('.')[0]}`)))) : '',
      row(t('An elder\'s voice', 'பெரியவரின் குரல்'), el('p', { class: 'note' }, t('In the pilot: a voice note in Tamil, with an English line under it.', 'முன்னோட்டத்தில்: தமிழில் குரல் செய்தி, கீழே ஆங்கில வரி.'))),
      el('p', { class: 'report-foot note' }, t('Built from Roots\' own data for every district (Census 2011 villages, places, festivals and excavations). The Nanbar adds what only the village knows; if something cannot be found, the report says so plainly.', 'ஒவ்வொரு மாவட்டத்துக்கும் Roots தரவிலிருந்து உருவாக்கப்பட்டது. ஊருக்கு மட்டும் தெரிந்ததை ஊர் நண்பர் சேர்ப்பார்; கிடைக்கவில்லை என்றால் நேரடியாகச் சொல்வோம்.')));
  }

  const stepNodes = STAGES.map((s, i) => el('li', { class: 'journey-step', dataset: { state: 'todo' } },
    el('div', { class: 'journey-dot', 'aria-hidden': 'true' }, String(i + 1)),
    el('div', { class: 'journey-main' },
      el('p', { class: 'journey-when' }, `${t(s.when[0], s.when[1])} · ${t(s.who[0], s.who[1])}`),
      el('h3', {}, t(s.en, s.ta)),
      el('div', { class: 'journey-body' }))));
  steps.replaceChildren(...stepNodes);

  let req = null, timer = null;
  function show(n) {
    stepNodes.forEach((node, i) => {
      const state = i < n ? 'done' : i === n ? 'now' : 'todo';
      if (node.dataset.state === state) return;
      node.dataset.state = state;
      const b = node.querySelector('.journey-body');
      if (state !== 'todo' && !b.childElementCount) b.replaceChildren(...body(STAGES[i].key, req));
    });
    live.textContent = t(`Step ${n + 1} of 5: ${STAGES[n].en}`, `படி ${n + 1} / 5: ${STAGES[n].ta}`);
    if (req) { req.stage = n; saveRequest(req); }
    next.hidden = n >= STAGES.length - 1;
    done.hidden = n < STAGES.length - 1;
  }
  const next = el('button', { class: 'btn btn--ghost', type: 'button', hidden: true, on: { click: () => { clearInterval(timer); show(Math.min(STAGES.length - 1, req.stage + 1)); } } }, t('Next step', 'அடுத்த படி'));
  const done = el('a', { class: 'btn btn--ghost', href: new URL('../../dept.html', import.meta.url).href, hidden: true }, t('See it on the Tourism Department dashboard', 'சுற்றுலாத் துறை அட்டவணையில் பார்க்க'));
  const send = el('button', { class: 'btn', type: 'button', on: { click: () => {
    req = { id: refFor(d), district: d.id, village: where, taluk: f.taluk || '', temple: f.temple || '', from: f.from || '', days: res.days,
      people: o.people || (f.kids ? 4 : 2), kids: !!f.kids, at: new Date().toISOString(), nanbar: nb ? nb.id : '', gap: !sameDistrict, stage: 0 };
    send.hidden = true; steps.hidden = false;
    show(0);
    if (prefersReducedMotion()) return;
    // Plays each step in turn; "Next step" skips ahead.
    timer = setInterval(() => { if (req.stage >= STAGES.length - 1) clearInterval(timer); else show(req.stage + 1); }, 2200);
  } } }, t('Send my request and follow it', 'கோரிக்கையை அனுப்பிப் பின்தொடர்'));
  steps.hidden = true;

  box.append(
    el('div', { class: 'section-head' },
      el('p', { class: 'eyebrow' }, t('Your homecoming, step by step', 'உங்கள் ஊர்வருகை, படிப்படியாக')),
      el('h2', { id: 'journey-title' }, t(`From request to ${where}, in five steps`, `கோரிக்கையிலிருந்து ${where} வரை, ஐந்து படிகளில்`)),
      el('p', { class: 'lead' }, t('Send the request and watch what happens next: who picks it up, which checks the Nanbar has passed, what the village report holds and how the trip is kept safe.', 'கோரிக்கையை அனுப்புங்கள்; அடுத்து என்ன நடக்கிறது என்று பாருங்கள்.')),
      el('p', { class: 'journey-demo note' }, el('b', {}, t('Prototype: ', 'முன்மாதிரி: ')), t('in the pilot each step is done by a real person over about ten days. Here it plays out in seconds, and the request stays on this device.', 'முன்னோட்டத்தில் ஒவ்வொரு படியையும் ஒருவர் சுமார் பத்து நாட்களில் செய்வார். இங்கே சில நொடிகளில் நடக்கிறது; கோரிக்கை இந்தச் சாதனத்தில் மட்டும்.'))),
    el('div', { class: 'roots-actions' }, send, next, done),
    steps, live);
  return box;
}
