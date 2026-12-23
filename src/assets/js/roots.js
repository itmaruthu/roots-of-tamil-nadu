import { initRootsViews, initAreaSearch } from './modules/roots-views.js';
import { initPostcard } from './modules/postcard.js';
import { timelineButton } from './modules/travel-book.js';
// Find your roots: builds a homecoming trip for a diaspora family from their native district,
// village and family temple, using Roots places near the district and each district's landmarks.
import { el, $, icon, t } from './modules/dom.js';
import { EMERGENCY, SEARCHES, PHARMACY_TIP, mapSearch } from './modules/health.js';
import { TIERS, CURRENCIES, RATES_AS_OF, currencyFor, estimate, split, money } from './modules/cost.js';
import { drawCard, shareCard, saveCard } from './modules/rootscard.js';
import { memoryMap, welcome } from './modules/memory-map.js';
import { initPaati } from './modules/paati.js';
import { memoryMatches, villageDirectory } from './modules/villages.js';
import { combo } from './modules/combo.js';
import { COUNTRIES } from './modules/countries.js';
import { journey } from './modules/journey.js';

const DATA_URL = new URL('../../data/places.json', import.meta.url);
const DIST_URL = new URL('../../data/districts.json', import.meta.url);
const VILLAGE_URL = (id) => new URL(`../../data/villages/${id}.json`, import.meta.url);
const NANBAR_URL = new URL('../../data/nanbars.json', import.meta.url);
const GUIDE_URL = new URL('../../data/districtguide.json', import.meta.url);
const PLACE_URL = (id) => new URL(`../../places/${id}.html`, import.meta.url).href;
const EMAIL = document.querySelector('script[data-email]')?.dataset.email || '';

// Murugan's six abodes (Arupadai Veedu): a stamp-passport circuit any family can follow.
const ARUPADAI = [
  { name: 'Thiruparankundram', lat: 9.879, lng: 78.071, id: 'thiruparankundram-murugan-temple' },
  { name: 'Tiruchendur', lat: 8.496, lng: 78.125, id: 'tiruchendur-murugan-temple' },
  { name: 'Palani', lat: 10.449, lng: 77.520, id: 'palani-murugan-temple' },
  { name: 'Swamimalai', lat: 10.957, lng: 79.326, id: 'swamimalai-murugan-temple' },
  { name: 'Tiruttani', lat: 13.176, lng: 79.611 },
  { name: 'Pazhamudircholai', lat: 10.099, lng: 78.221, id: 'pazhamudircholai-murugan-temple' }
];
const KEELADI = { lat: 9.862, lng: 78.181, id: 'keeladi-museum' };
const MADURAI = { lat: 9.9195, lng: 78.1193 };

const km = (a, b) => {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
const road = (a, b) => Math.round(km(a, b) * 1.3 / 5) * 5; // straight line × 1.3 ≈ road distance
const nearest = (list, p) => list.map((x) => ({ ...x, d: km(p, x) })).sort((a, b) => a.d - b.d)[0];

let places = [], districts = [], airports = [], nanbars = [], guide = null;

// Government first: every plan points to the state's own services before anyone else's.
const GOV = {
  stay: { href: 'https://www.ttdconline.com/', t: 'TTDC Hotel Tamil Nadu', x: 'state-run hotels' },
  tour: { href: 'https://www.ttdconline.com/', t: 'TTDC tours and coaches', x: 'state tourism corporation' },
  bus: { href: 'https://www.tnstc.in/', t: 'TNSTC buses', x: 'state transport' },
  pooja: { href: 'https://hrce.tn.gov.in/', t: 'HR&CE temple services', x: 'pongal, abhishekam and donations, where your temple is under HR&CE' },
  darshan: { href: 'https://hrce.tn.gov.in/', t: 'HR&CE darshan tickets', x: 'official temple tickets' }
};

async function load() {
  const [p, d, n, g] = await Promise.all([fetch(DATA_URL).then((r) => r.json()), fetch(DIST_URL).then((r) => r.json()),
    fetch(NANBAR_URL).then((r) => r.json()).catch(() => ({ nanbars: [] })),
    fetch(GUIDE_URL).then((r) => r.json()).catch(() => null)]);
  places = p.places; districts = d.districts; airports = d.airports; nanbars = n.nanbars; guide = g;
}

function placeLink(p, extra = '') {
  return el('li', {}, el('a', { href: PLACE_URL(p.id) }, p.short || p.name), extra ? ` · ${extra}` : '');
}

// A day has four parts: what to see, where to eat, what to buy and where to sleep.
// Entries are plain text or { p, x }: a Roots place (linked) with a short note.
const nearMaduraiCheck = (d) => km(d, MADURAI) < 200;
function plan(form) {
  const d = districts.find((x) => x.id === form.district);
  const village = form.village || `your village in ${d.name}`;
  const temple = form.temple || 'your kuladeivam temple';
  const days = Math.min(30, Math.max(1, Math.round(Number(form.days)) || 5));
  const air = nearest(airports, d);
  const near = places.map((p) => ({ ...p, d: km(d, p) })).filter((p) => p.d < 110).sort((a, b) => a.d - b.d);
  const dist = (p) => (road(d, p) < 5 ? 'in town' : `${road(d, p)} km`);
  const used = new Set();
  const queue = (types, src = near) => (n) => {
    const got = src.filter((p) => types.includes(p.type) && !used.has(p.id)).slice(0, n);
    got.forEach((p) => used.add(p.id));
    return got;
  };
  const see = queue(['temple', 'heritage', 'nature']);
  const eat = queue(['meal', 'sweet', 'drink']);
  const shop = queue(['dress', 'jewel', 'homeware', 'grocery', 'market', 'vegetable']);
  const madurai = places.map((p) => ({ ...p, d: km(MADURAI, p) })).filter((p) => p.d < 12).sort((a, b) => a.d - b.d);
  const mEat = queue(['meal', 'sweet', 'drink'], madurai);
  const mShop = queue(['dress', 'jewel', 'homeware'], madurai);
  const stays = near.filter((p) => p.type === 'stay' && p.d < 60);
  const mStays = madurai.filter((p) => p.type === 'stay');
  const abodes = ARUPADAI.map((x) => ({ ...x, d: km(d, x) })).sort((a, b) => a.d - b.d);
  const abode = abodes[0];
  const abode2 = nearMaduraiCheck(d) ? abodes[0] : abodes[1];
  const nearMadurai = km(d, MADURAI) < 200;
  const local = (types) => near.filter((p) => types.includes(p.type) && p.d < 40).length;
  const asLinks = (arr, note) => arr.map((p) => ({ p, x: note ? note(p) : '' }));
  const orText = (arr, text) => (arr.length ? arr : text);
  const stayTown = stays.length
    ? [...asLinks(stays.slice(0, 2), (p) => p.area), 'or check local homestay availability']
    : [`A hotel in ${d.name} town, or a homestay near ${village} if independently confirmed`];
  const stayVillage = [`A village homestay arranged by your Ooru Nanbar, or back to your hotel${stays[0] ? ` (${stays[0].short || stays[0].name})` : ''}`];

  const out = [];
  out.push({ t: `Arrive at ${air.name}`,
    see: [`About ${road(air, d)} km to ${d.name}. Settle in, then an easy evening walk.`, ...asLinks(see(1), dist)],
    eat: orText(asLinks(eat(1), (p) => p.area), [`${d.food[0]} for your first dinner`]),
    shop: ['A local SIM card and a little cash for temples and bus fares'],
    stay: stayTown, gov: [GOV.stay, GOV.bus] });
  out.push({ t: `Come home to ${village}`,
    see: ['If confirmed, meet your Ooru Nanbar in a public place.', `${temple.charAt(0).toUpperCase()}${temple.slice(1)}: pongal or an abhishekam arranged with the temple.`,
      'Find the family street or house and meet the elders who remember the family.', ...(form.kids ? ['For the children: their names in Tamil on a family-tree card.'] : [])],
    eat: ['Lunch on a banana leaf in a village home', 'Evening tea and snacks with relatives'],
    shop: ['Flowers, coconuts and a new veshti or saree for the temple offering'],
    stay: stayVillage, gov: [GOV.pooja] });
  out.push({ t: `Heritage of ${d.name}`,
    see: local(['temple', 'heritage', 'nature']) >= 2 ? asLinks(see(3), dist) : [...d.known, ...asLinks(see(1).filter((p) => p.d < 60), dist)],
    eat: orText(asLinks(eat(2), (p) => p.area), d.food),
    shop: orText(asLinks(shop(2), (p) => p.area), d.shop),
    stay: stayTown, gov: [GOV.tour, 'Monument and museum tickets at the counter'] });
  out.push({ t: `Taste and shop ${d.name}`,
    see: ['A morning market walk with your Ooru Nanbar', ...asLinks(see(1).filter((p) => p.d < 60), dist)],
    eat: orText(asLinks(eat(3), (p) => p.area), [d.food[1] || 'Street snacks and the sweet shop your Ooru Nanbar swears by', 'A home-cooked dinner with a local family']),
    shop: orText(asLinks(shop(3), (p) => p.area), [d.shop[1] || 'Handloom, brass and spices at the town bazaar', 'Bangles and flowers for the women of the family']),
    stay: stayTown, gov: ['Poompuhar and Co-optex: the state craft and handloom showrooms'] });
  out.push(nearMadurai ? { t: 'Keeladi and Madurai by night',
    see: ['Keeladi: a 2,600-year-old Tamil city by the Vaigai, with pots inscribed in Tamil-Brahmi.', ...asLinks([places.find((p) => p.id === KEELADI.id), places.find((p) => p.id === 'meenakshi-amman-temple')].filter((p) => p && !used.has(p.id)))],
    eat: ['Madurai never sleeps: the night food streets', ...asLinks(mEat(3), (p) => p.area)],
    shop: orText(asLinks(mShop(2), (p) => p.area), ['Sungudi sarees and temple jewellery']),
    stay: mStays.length ? [...asLinks(mStays.slice(0, 2), (p) => p.area)] : ['A hotel near the Meenakshi temple'],
    gov: [GOV.darshan, 'Keeladi Museum and the Nayakkar Mahal sound and light show: tickets at the counter'] }
    : { t: 'Murugan\'s abode near you',
    see: [`${abode.name}, one of Murugan's six abodes (Arupadai Veedu), ${road(d, abode)} km away. Collect your first Arupadai passport stamp.`, ...asLinks([places.find((p) => p.id === abode.id)].filter(Boolean))],
    eat: ['Temple prasadam and a pilgrim-town meal'],
    shop: ['Prayer beads, brass lamps and pictures from the temple stalls'],
    stay: stayTown, gov: [GOV.darshan] });
  out.push({ t: 'Relatives and rest',
    see: ['A free day for relatives, a wedding or a second temple visit', ...asLinks(see(1), dist)],
    eat: ['A family feast at home with relatives'],
    shop: ['Tailors and silk: a family outfit for the next festival', ...asLinks(shop(1), (p) => p.area)],
    stay: stayTown });
  const finale = { t: 'Arupadai passport and goodbyes',
    see: [`${abode2.name}, another of Murugan's six abodes (${road(d, abode2)} km): one more Arupadai passport stamp. Children collect all six over the years.`, ...asLinks([places.find((p) => p.id === abode2.id)].filter(Boolean))],
    eat: orText(asLinks(eat(1), (p) => p.area), [d.food[0]]),
    shop: [`Take-home gifts: ${d.shop[0]}`],
    stay: stayTown, gov: [GOV.darshan] };

  // Longer stays (8 to 30 days): day trips to the districts next door, slow days in the village,
  // and the rest of Murugan's six abodes, in turn.
  const nextDoor = districts.filter((x) => x.id !== d.id).map((x) => ({ ...x, d: km(d, x) })).sort((a, b) => a.d - b.d);
  const moreAbodes = abodes.filter((a) => a.name !== abode2.name && (nearMadurai || a.name !== abode.name));
  const VILLAGE_DAYS = [
    { t: `A slow day in ${village}`, see: ['Walk the family land, the tank and the fields with the elders', 'Children spend the morning at the village school'], eat: ['Cook a grandmother\'s recipe with the family'], shop: ['Fresh vegetables and flowers from the weekly market'] },
    { t: 'The family story', see: ['Sit with the elders and record the family story on video', 'Photograph the old house, the street and the temple for the family album'], eat: ['Tiffin at the tea shop where the village meets'], shop: ['Old family photographs copied and framed in town'] },
    { t: 'Giving back', see: [`A gift to ${village}: books for the school, a lamp for the temple or trees by the tank`, 'Annadhanam at the temple: a meal offered to the whole village'], eat: ['Annadhanam lunch, served on banana leaves'], shop: ['Rice, vegetables and vessels for the annadhanam, bought locally'] },
    { t: 'Festival and craft', see: ['A special pooja or the village festival, if the dates match', 'Watch a local craft: weaving, pottery or kolam drawing'], eat: ['Festival sweets made at home'], shop: ['A piece made by the craftsperson you met'] },
    { t: 'Temples around the village', see: ['The other temples your grandparents walked to: the Amman, the Ayyanar at the boundary, the Pillaiyar by the tank', 'Light a lamp at each with your Ooru Nanbar'], eat: ['Pongal and sundal offered at the temple'], shop: ['Oil, wicks and flowers from the temple-street stalls'] },
    { t: 'Cousins\' day', see: ['A day for the children: village games, a bullock-cart ride and a swim at the pump-set', 'Evening stories from the elders under the neem tree'], eat: ['A picnic lunch in the fields'], shop: ['Palm-leaf toys and tops from the village shop'] }
  ];
  const extras = [];
  for (let i = 0, n = 0, v = 0, a = 0; extras.length < days - 7; i++) {
    const kind = i % 4;
    if (kind === 1) { const x = VILLAGE_DAYS[v++ % VILLAGE_DAYS.length]; extras.push({ ...x, stay: stayVillage }); }
    else if (kind === 3 && a < moreAbodes.length) { const x = moreAbodes[a++];
      extras.push({ t: `Murugan's abode: ${x.name}`, see: [`${x.name}, one of Murugan's six abodes, ${road(d, x)} km away: another Arupadai passport stamp.`, ...asLinks([places.find((p) => p.id === x.id)].filter(Boolean))],
        eat: ['Temple prasadam and a pilgrim-town meal'], shop: ['Prayer beads, brass lamps and pictures from the temple stalls'], stay: road(d, x) > 200 ? [`A night near ${x.name}; TTDC runs hotels in most temple towns`] : stayTown, gov: [GOV.darshan, ...(road(d, x) > 200 ? [GOV.stay] : [])] }); }
    else { const x = nextDoor[n++ % nextDoor.length];
      extras.push({ t: `Day trip to ${x.name}`, see: [`${x.name} (${x.ta}), about ${road(d, x)} km away`, ...x.known], eat: [x.food[0]], shop: [x.shop[0]],
        stay: road(d, x) > 150 ? [`A night in ${x.name} town, or back to your hotel`] : stayTown, gov: [GOV.tour, GOV.bus] }); }
  }
  // One or two days: the village comes first. A week or more: the full circuit, ending at an abode.
  const trip = days === 1 ? [out[1]] : days < 7 ? out.slice(0, days) : [...out, ...extras, finale];
  const last = trip.at(-1);
  last.stay = null;
  last.go = `Evening: fly home from ${air.name} with a Taste & Craft box of sweets, spices and a keepsake.`;
  return { d, air, days, out: trip };
}

const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
import { sampleCard } from './modules/nanbar-card.js';
const nanbarCard = n => sampleCard(n,districts.find(d=>d.id===n.district));

function render(f, res) {
  const box = $('#roots-plan');
  const title = t(`${f.family ? `The ${f.family} family` : 'Your family'}: homecoming to ${f.village || res.d.name}`, `${f.family || "உங்கள் குடும்பம்"} · ${f.village || res.d.ta} பயணம்`);
  const lines = [title, `${f.taluk ? `${f.taluk} taluk, ` : ''}${res.d.name} district (${res.d.ta}) · ${pl(res.days, 'day')}${f.from ? ` · from ${f.from}` : ''}`, ''];
  const PARTS = [['see', t('See', 'காண')], ['eat', t('Eat', 'உணவு')], ['shop', t('Shop', 'கடைகள்')], ['stay', t('Stay', 'தங்க')], ['gov', t('Govt', 'அரசு')]];
  const entry = (e) => (typeof e === 'string' ? el('li', {}, e)
    : e.href ? el('li', {}, el('a', { href: e.href, target: '_blank', rel: 'noopener noreferrer' }, e.t), e.x ? ` · ${e.x}` : '')
    : placeLink(e.p, e.x));
  const entryText = (e) => (typeof e === 'string' ? e : `${e.href ? e.t : e.p.short || e.p.name}${e.x ? ` (${e.x})` : ''}`);
  const days = res.out.map((day, i) => {
    lines.push(`Day ${i + 1}: ${day.t}`);
    for (const [k, label] of PARTS) if (day[k]?.length) lines.push(`  ${label}: ${day[k].map(entryText).join('; ')}`);
    if (day.go) lines.push(`  ${day.go}`);
    const part = ([k, label]) => el('div', { class: `roots-part roots-part--${k}` },
      el('p', { class: 'roots-part-l' }, label), el('ul', {}, ...day[k].map(entry)));
    const has = ([k]) => day[k]?.length;
    // The plan for one day: what to see and eat in one column, what to buy, where to sleep and the government services in the next.
    return el('div', { class: 'roots-day', id: `roots-day-${i + 1}`, role: 'tabpanel', 'aria-labelledby': `roots-tab-${i + 1}`, tabindex: '-1', hidden: i ? '' : null },
      el('p', { class: 'roots-day-n' }, t(`Day ${i + 1} of ${res.out.length}`, `நாள் ${i + 1} / ${res.out.length}`)),
      el('h3', {}, day.t),
      el('div', { class: 'roots-day-cols' },
        el('div', { class: 'roots-day-col' }, ...PARTS.slice(0, 2).filter(has).map(part)),
        el('div', { class: 'roots-day-col' }, ...PARTS.slice(2).filter(has).map(part))),
      day.go ? el('p', { class: 'roots-go' }, day.go) : '');
  });
  // Column 1 lists the days; picking one shows its plan in columns 2 and 3.
  const tabs = res.out.map((day, i) => el('button', { type: 'button', class: 'roots-tab', id: `roots-tab-${i + 1}`, role: 'tab',
    'aria-selected': i ? 'false' : 'true', 'aria-controls': `roots-day-${i + 1}`, tabindex: i ? '-1' : '0' },
    el('span', { class: 'roots-tab-n' }, t(`Day ${i + 1}`, `நாள் ${i + 1}`)), el('span', { class: 'roots-tab-t' }, day.t)));
  const pickDay = (n, focus) => {
    tabs.forEach((b, i) => { const on = i === n; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; days[i].hidden = !on; });
    if (focus) tabs[n].focus();
    tabs[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => {
      pickDay(i);
      // On a phone the plan sits under the day strip: bring it into view.
      if (matchMedia('(max-width: 760px)').matches) days[i].scrollIntoView({ behavior: 'auto', block: 'start' });
    });
    b.addEventListener('keydown', (e) => {
      const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault(); pickDay((n + tabs.length) % tabs.length, true);
    });
  });
  const dayPlan = el('div', { class: 'roots-days' },
    el('div', { class: 'roots-days-head' }, el('h3', {}, t('Your plan, day by day', 'நாள்வாரிப் பயணம்')), el('p', { class: 'note' }, t('Pick a day to see where to go, eat, shop and stay.', 'இடங்கள், உணவு, கடைகள், தங்குமிடம் அறிய நாளைத் தேர்ந்தெடுங்கள்.'))),
    el('div', { class: 'roots-days-grid' },
      el('div', { class: 'roots-tabs', role: 'tablist', 'aria-label': 'Days', 'aria-orientation': 'vertical' }, ...tabs),
      el('div', { class: 'roots-day-view' }, ...days)));
  lines.push('', `Emergency: ${EMERGENCY.map((e) => `${e.n} ${e.label}`).join(' · ')}`);
  const subject = `Ooru Nanbar request: ${f.family || 'family'} to ${f.village || res.d.name}, ${res.d.name}`;

  // Price estimate: people, comfort and currency change it live; the request email and copied plan carry it.
  const cost = { people: f.kids ? 4 : 2, tier: 'comfortable', cur: currencyFor(f.from) };
  const both = (inr) => (cost.cur === 'INR' ? money(inr) : `${money(inr)} (about ${money(inr, cost.cur)})`);
  const costText = () => {
    const e = estimate({ days: res.days, people: cost.people, tier: cost.tier, kids: f.kids });
    return [`Estimate (${TIERS[cost.tier].label}, ${cost.people} people, flights not included): ${both(e.total)}`,
      ...e.lines.map((l) => `  ${l.label}: ${money(l.amt)}`)].join('\n');
  };
  const fullText = () => `${lines.join('\n')}\n\n${costText()}`;
  // The email carries the request, not the whole plan: long mailto links are ignored by many mail apps
  // (and by browsers with none set up). The plan itself is one link away.
  const planLink = () => { const u = new URL(location.href); u.hash = 'roots-plan'; return u.href; };
  const requestText = () => {
    const e = estimate({ days: res.days, people: cost.people, tier: cost.tier, kids: f.kids });
    return [`Family: ${f.family || '-'}`, `Village: ${f.village || '-'}`, `Taluk: ${f.taluk || '-'}`, `District: ${res.d.name}`,
      `Kuladeivam temple: ${f.temple || '-'}`, `Travelling from: ${f.from || '-'}`, `Days: ${res.days}`, `People: ${cost.people}${f.kids ? ' (with children)' : ''}`,
      `Tamil-English guide: ${f.tamil ? 'yes' : 'no'}`, `Estimate (${TIERS[cost.tier].label}, flights not included): ${both(e.total)}`,
      '', `The full plan: ${planLink()}`].join('\n');
  };
  const mailHref = () => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(requestText())}`;
  const gmailHref = () => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(requestText())}`;
  const mailHelp = el('div', { class: 'mail-help', hidden: true, role: 'status' });
  const showMailHelp = () => {
    const copyReq = el('button', { class: 'btn btn--sm btn--ghost', type: 'button', on: { click: async (e) => {
      const button = e.currentTarget;
      try { await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${subject}\n\n${requestText()}`); button.textContent = t('Copied', 'நகலெடுக்கப்பட்டது'); } catch { button.textContent = t('Copy not available', 'நகலெடுக்க முடியவில்லை'); }
    } } }, t('Copy the request', 'கோரிக்கையை நகலெடு'));
    mailHelp.replaceChildren(
      el('p', {}, 'If no email opened, send it another way:'),
      el('div', { class: 'mail-help-acts' },
        el('a', { class: 'btn btn--sm', href: gmailHref(), target: '_blank', rel: 'noopener noreferrer' }, 'Write it in Gmail'),
        copyReq),
      el('p', { class: 'note' }, 'Or paste the copied request into any email to ', el('b', {}, EMAIL), '.'));
    mailHelp.hidden = false;
  };
  // Browsers cannot tell a page whether a mail app opened, so the other ways appear after every click.
  const mail = el('a', { class: 'btn btn--ghost', on: { click: () => setTimeout(showMailHelp, 400) } }, t('Email the request', 'மின்னஞ்சல் அனுப்பு'));
  const setMail = () => mail.setAttribute('href', mailHref());
  const copy = el('button', { class: 'btn btn--ghost', type: 'button', on: { click: async (e) => {
    const button = e.currentTarget;
    try { await navigator.clipboard.writeText(fullText()); button.textContent = t('Copied', 'நகலெடுக்கப்பட்டது'); } catch { button.textContent = t('Copy not available', 'நகலெடுக்க முடியவில்லை'); }
  } } }, t('Copy this plan', 'திட்டத்தை நகலெடு'));

  const select = (label, id, options, value, on) => el('label', { class: 'field' }, label,
    el('select', { id, on: { change: (e) => { on(e.target.value); update(); } } },
      ...options.map(([v, t]) => el('option', { value: v, selected: String(v) === String(value) }, t))));
  const out = el('div', { class: 'cost-out' });
  const peopleInput = el('input', { id: 'c-people', value: String(cost.people), inputmode: 'numeric', maxlength: '2' });
  const peopleField = el('div', { class: 'field' }, el('label', { for: 'c-people' }, 'People travelling'), el('div', { class: 'combo' }, peopleInput));
  const peopleBox = combo(peopleInput, { strict: true, strictMessage: 'Choose 1 to 50', options: () => Array.from({ length: 50 }, (_, i) => String(i + 1)),
    onPick: (o) => { if (o) { cost.people = Number(o.v); update(); } else peopleBox.set(String(cost.people)); } });
  const curInput = el('input', { id: 'c-cur', value: cost.cur, maxlength: '24' });
  const curField = el('div', { class: 'field' }, el('label', { for: 'c-cur' }, 'Show in'), el('div', { class: 'combo' }, curInput));
  const curBox = combo(curInput, { strict: true, strictMessage: 'Choose a currency from the list',
    options: () => Object.entries(CURRENCIES).map(([k, c]) => ({ v: k, hint: c.name })),
    onPick: (o) => { if (o) { cost.cur = o.v; update(); } else curBox.set(cost.cur); } });
  function update() {
    const e = estimate({ days: res.days, people: cost.people, tier: cost.tier, kids: f.kids });
    const abroad = cost.cur !== 'INR';
    out.replaceChildren(
      el('p', { class: 'cost-total' }, el('b', {}, abroad ? money(e.total, cost.cur) : money(e.total)),
        el('span', {}, abroad ? ` · ${money(e.total)}` : '', ` for ${pl(res.days, 'day')}`)),
      el('p', { class: 'cost-sub' }, `About ${abroad ? money(e.perPerson, cost.cur) : money(e.perPerson)} a person · ${abroad ? money(e.perDay, cost.cur) : money(e.perDay)} a day`),
      el('p', { class: 'note' }, `${TIERS[cost.tier].label}: ${TIERS[cost.tier].note.toLowerCase()}.`),
      el('table', { class: 'cost-table' }, el('tbody', {}, ...e.lines.map((l) => el('tr', { class: l.k === 'fee' ? 'cost-fee' : null },
        el('th', { scope: 'row' }, l.label), el('td', {}, money(l.amt)), abroad ? el('td', {}, money(l.amt, cost.cur)) : null)))),
      el('div', { class: 'split' },
        el('h4', {}, 'Where your money goes'),
        el('div', { class: 'split-bar', role: 'img', 'aria-label': split(e).map((x) => `${x.label} ${x.pct}%`).join(', ') },
          ...split(e).map((x) => el('span', { class: `split-seg split-seg--${x.k}`, style: { 'flex-grow': String(x.pct) } }))),
        el('ul', { class: 'split-list' }, ...split(e).map((x) => el('li', { class: `split-row split-row--${x.k}` },
          el('span', { class: 'split-pct' }, `${x.pct}%`),
          el('span', { class: 'split-what' }, el('b', {}, x.label), el('small', {}, x.note)),
          el('span', { class: 'split-amt' }, money(x.amt))))),
        el('p', { class: 'note' }, 'An illustration: it assumes GST-registered hotels, restaurants and cabs at 5%, and 18% GST on the Roots fee.')),
      el('p', { class: 'note' }, `Flights to India are not included. A planning estimate, not a quote: your Ooru Nanbar confirms real prices before you book. ${abroad ? `Exchange rate approximate (${RATES_AS_OF}): 1 ${cost.cur} ≈ ₹${CURRENCIES[cost.cur].rate}.` : ''}`));
    setMail();
  }
  const costPanel = el('div', { class: 'panel cost' },
    el('h3', {}, 'What this trip costs'),
    el('div', { class: 'cost-fields' },
      peopleField,
      select('Comfort', 'c-tier', Object.entries(TIERS).map(([k, t]) => [k, t.label]), cost.tier, (v) => { cost.tier = v; }),
      curField),
    out);
  update();

  // Family roots card: drawn in the browser, shared or saved from it.
  const canvas = el('canvas', { class: 'roots-card-img', width: 1080, height: 1350, role: 'img',
    'aria-label': `Roots card: ${f.family ? `the ${f.family} family` : 'our family'} is coming home to ${f.village || res.d.name}, ${res.d.name} district` });
  const fileName = `roots-${(f.family || 'family').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${res.d.id}`;
  const shareText = `${f.family ? `The ${f.family} family` : 'Our family'} is coming home to ${f.village || res.d.name}, ${res.d.name}. Find your roots: ${location.origin}${location.pathname}`;
  const shareBtn = el('button', { class: 'btn', type: 'button', on: { click: async (e) => {
    const b = e.currentTarget;
    try { const r = await shareCard(canvas, fileName, shareText); b.textContent = r === 'saved' ? 'Saved: share it from your photos' : r === 'shared' ? 'Shared' : 'Share my roots card'; } catch { b.textContent = 'Sharing not available'; }
  } } }, 'Share my roots card');
  const saveBtn = el('button', { class: 'btn btn--ghost', type: 'button', on: { click: () => saveCard(canvas, fileName) } }, 'Save image');
  const cardPanel = el('div', { class: 'panel roots-card' },
    el('h3', {}, t('Your family roots card', 'உங்கள் குடும்ப அட்டை')),
    el('p', { class: 'note' }, 'Share it on WhatsApp with the family. It is made on this device; nothing is uploaded.'),
    canvas,
    el('div', { class: 'roots-actions' }, shareBtn, saveBtn));
  drawCard(canvas, { family: f.family, village: f.village, taluk: f.taluk, temple: f.temple, from: f.from, days: res.days, d: res.d, districts, site: `${location.origin}${location.pathname}` })
    .catch((err) => console.error(err));

  const dkm = (n) => { const nd = districts.find((x) => x.id === n.district); return nd ? km(res.d, nd) : 1e9; };
  const mine = [...nanbars].sort((a, b) => dkm(a) - dkm(b))[0];
  const nanbarPanel = mine ? el('div', { class: 'panel nanbar-match', id: 'your-nanbar' },
    el('h3', {}, t('Your Ooru Nanbar', 'உங்கள் ஊர் நண்பர்')),
    nanbarCard(mine),
    el('p', { class: 'note' }, `Sample profile only. M2P Nexus assigns a host and reviews their findings before sending you a reply.`)) : '';

  box.replaceChildren(
    el('div', { class: 'roots-plan-head' },
      el('div', {}, el('p', { class: 'eyebrow' }, `${f.taluk ? `${f.taluk} taluk · ` : ''}${res.d.name} · ${res.d.ta}`), el('h2', {}, title),
        el('p', { class: 'lead' }, t(`A ${res.days}-day homecoming. Nearest airport: ${res.air.name}, about ${road(res.air, res.d)} km from ${res.d.name}.`, `${res.days} நாள் பயணம். அருகிலுள்ள விமான நிலையம் ${res.air.name} · ${res.d.ta} முதல் சுமார் ${road(res.air, res.d)} கி.மீ.`))),
      el('div', { class: 'roots-actions' },
        el('button', { type: 'button', class: 'btn btn--ghost', on: { click: () => showStep(0) } }, t('Edit journey', 'பயணத்தை மாற்று')),
        el('a', {class:'btn btn--ghost', href:new URL('../../aatruppadai.html#ask',import.meta.url).href,
          on:{click:()=> {
            // Pass just the district and duration in this tab. No village or family identifiers.
            try { sessionStorage.setItem('roots-guide-handoff',JSON.stringify({district:res.d.name,days:res.days})); } catch { /* open the guide normally */ }
          }}}, t('Explore this district with Aatruppadai','ஆற்றுப்படையுடன் மாவட்டத்தைச் சுற்றுங்கள்')),
        openCard && el('button',{type:'button',class:'btn btn--ghost',id:'make-postcard',on:{click:()=>openCard(f.village||res.d.name)}},t('Make a family postcard','குடும்ப அட்டை உருவாக்கு')),
        el('a', { class: 'btn', href: '#live-requests' }, t('Request my Ooru Nanbar', 'ஊர் நண்பரை நாடுங்கள்')), mail, copy,
        mailHelp,
        el('p', { class: 'note' }, t(`Or email ${EMAIL}. A Roots team member replies within two working days.`, `மின்னஞ்சல் முகவரி ${EMAIL}. இரண்டு வேலை நாட்களில் பதில் கிடைக்கும்.`)))),
    dayPlan,
    timelineButton('Homecoming',res.out.map((day,i)=>({
      title:res.d.name+' · '+t('Day ','நாள் ')+(i+1),
      detail:day.see?.filter(e=>e.p).map(e=>e.p.name).join(' · ') || t('Family visit','குடும்ப சந்திப்பு')
    }))),
    ...(qs.has('pitch') ? [
      el('a', { href: '#journey' }, t('Preview the five steps in demo mode', 'மாதிரிப் பயணத்தைப் பார்க்கவும்')),
      journey({ f, res, nanbars, districts, places, guide, people: cost.people }),
    ] : []),
    el('div', { class: 'roots-extras', id: 'roots-extras' }, el('div', { class: 'roots-stack' }, cardPanel, nanbarPanel), costPanel),
    el('div', { class: 'panel roots-next' },
      el('h3', {}, 'Now see the rest of the state'),
      el('p', {}, `After the village, stay on: temple towns, hills and less-visited districts within a day of ${res.d.name}, with the reason to go and where to stay.`),
      el('p', {}, el('a', { class: 'btn btn--ghost', href: new URL(`../../extend.html?who=tn&to=${res.d.id}#ext-result`, import.meta.url).href }, `Trips from ${res.d.name} →`), ' ',
        el('a', { class: 'btn btn--ghost', href: new URL('../../extend.html?who=abroad', import.meta.url).href }, 'Stay longer planner'))),
    el('div', { class: 'health' },
      el('h3', {}, icon('health'), `Health & safety in ${res.d.name}`),
      el('div', { class: 'chips' }, ...SEARCHES.map((x) => el('a', { class: 'btn btn--sm btn--ghost', href: mapSearch(x.q, res.d.lat, res.d.lng), target: '_blank', rel: 'noopener noreferrer' }, icon(x.icon), x.label))),
      el('p', { class: 'note' }, `The government hospital in ${res.d.name} town has a 24-hour casualty ward. Your Ooru Nanbar will share the nearest hospital and pharmacy to your village before you arrive.`),
      el('p', { class: 'health-l' }, 'Emergency numbers'),
      el('ul', { class: 'health-nums' }, ...EMERGENCY.map((e) => el('li', {}, el('a', { class: 'health-num', href: `tel:${e.n}` }, icon('phone'), el('b', {}, e.n)), el('span', {}, e.label)))),
      el('p', { class: 'note' }, PHARMACY_TIP)));
  if (f.village && f.from && !new URLSearchParams(location.search).has('pitch')) {
    const arrival = el('div');
    welcome({name:f.village,taluk:f.taluk},res.d,f.from,arrival);
    box.querySelector('.roots-plan-head').after(arrival);
    clearWelcome();
  }
  $('#live-requests').plan = { district: res.d.id, village: f.village, days: res.days };
  document.dispatchEvent(new Event('roots:plan'));
  box.hidden = false;
  markStep(2);
  const heading = box.querySelector('h2');
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  ($(location.hash === '#journey' ? '#journey' : '#roots-plan') || box).scrollIntoView({ behavior: 'auto', block: 'start' });
}

// Load data once; the button works even if clicked before the data arrives.
initRootsViews();
initAreaSearch();
const openCard = initPostcard();
if (location.hash==='#living-card') requestAnimationFrame(()=>$('#living-card').scrollIntoView());
const ready = load();
const form = $('#roots-form');

// District → taluk → village: each a type-and-select field. Taluks and villages load per district.
const fDistrict = $('#r-district'), iDistrict = $('#r-district-name'), iTaluk = $('#r-taluk'), iVillage = $('#r-village');
let taluks = {};
const talukOf = (name) => Object.keys(taluks).find((t) => t.toLowerCase() === name.trim().toLowerCase());

async function setDistrict(d) {
  fDistrict.value = d ? d.id : '';
  talukBox.set(''); villageBox.set('');
  taluks = {};
  for (const i of [iTaluk, iVillage]) { i.disabled = !d; i.placeholder = d ? t('Loading…', 'ஏற்றுகிறது…') : t('Choose a district first', 'முதலில் மாவட்டத்தைத் தேர்வு செய்யுங்கள்'); }
  if (!d) return;
  let loaded = {};
  try { loaded = (await fetch(VILLAGE_URL(d.id)).then((r) => r.json())).taluks; } catch { /* allow manual entry */ }
  if (fDistrict.value !== d.id) return; // the visitor has already chosen another district
  taluks = loaded;
  const has = Object.keys(taluks).length;
  iTaluk.placeholder = has ? t(`Type or choose a taluk in ${d.name}`, 'வட்டத்தை எழுதுங்கள் அல்லது தேர்வு செய்யுங்கள்') : t('Type the taluk', 'வட்டத்தை எழுதுங்கள்');
  iVillage.placeholder = has ? t('Type or choose a village', 'ஊரை எழுதுங்கள் அல்லது தேர்வு செய்யுங்கள்') : t('Type the village or town', 'ஊரை எழுதுங்கள்');
}

const districtBox = combo(iDistrict, { strict: true, strictMessage: 'Choose a district from the list',
  options: () => districts.map((d) => ({ v: d.name, hint: d.ta, id: d.id })),
  onPick: (o) => { const d = o && districts.find((x) => x.id === o.id); if ((d ? d.id : '') !== fDistrict.value) setDistrict(d); } });
for (const i of [iTaluk, iVillage]) i.placeholder = t('Choose a district first', 'முதலில் மாவட்டத்தைத் தேர்வு செய்யுங்கள்');
const talukBox = combo(iTaluk, { empty: 'Not on the list? Newer taluks may be missing: keep what you typed.',
  options: () => Object.keys(taluks).map((t) => ({ v: t, hint: `${taluks[t].length} villages` })),
  onPick: () => { villageBox.set(''); } });
const villageBox = combo(iVillage, {
  options: () => {
    const t = talukOf(iTaluk.value);
    const list = t ? taluks[t] : Object.entries(taluks).flatMap(([name, l]) => l.map((v) => ({ v, hint: `${name} taluk`, taluk: name })));
    // The district's own town or city comes first: the census lists villages, not cities.
    const town = districts.find((d) => d.id === fDistrict.value)?.name;
    return town && !list.some((o) => (o.v || o) === town) ? [{ v: town, hint: 'town or city' }, ...list] : list;
  },
  onPick: (o) => { if (o?.taluk && !iTaluk.value.trim()) talukBox.set(o.taluk); } });
const daysBox = combo($('#r-days'), { strict: true, strictMessage: 'Choose 1 to 30 days', options: () => Array.from({ length: 30 }, (_, i) => String(i + 1)),
  onPick: (o) => { if (!o) daysBox.set('5'); } });
combo($('#r-from'), { options: () => COUNTRIES, empty: 'Not on the list? Keep what you typed.' });

async function go() {
  const btn = form.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = t('Planning…', 'திட்டமிடுகிறது…');
  try {
    await ready;
    const f = Object.fromEntries(new FormData(form));
    f.kids = $('#r-kids').checked; f.tamil = $('#r-tamil').checked;
    for (const k of ['taluk', 'village', 'temple', 'family', 'from']) f[k] = (f[k] || '').trim();
    const result = plan(f);
    render(f, result);
    if (!qs.has('district')) rememberTrip(result.d,f.village,f.taluk,result.days,f);
  } catch (err) {
    const box = $('#roots-plan');
    box.replaceChildren(el('p', { class: 'note' }, 'Sorry, the plan could not load. Please refresh the page and try again.'));
    box.hidden = false;
    console.error(err);
  } finally {
    btn.disabled = false; btn.textContent = t('Plan my homecoming', 'என் பயணத்தைத் திட்டமிடு');
  }
}

const origin = $('#origin-step'), travel = $('#travel-step');
const next = $('#next-step'), back = $('#previous-step');
function markStep(index) {
  form.querySelectorAll('.plan-progress li').forEach((item, i) => {
    if (i === index) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });
}
function showStep(index, focus = true) {
  markStep(index);
  origin.hidden = next.hidden = index !== 0;
  travel.hidden = back.hidden = form.querySelector('[type=submit]').hidden = index !== 1;
  if (focus) {
    (index ? travel : origin).querySelector('h2').focus({ preventScroll: true });
    form.scrollIntoView({ block: 'start' });
  }
}
function advance() {
  iDistrict.blur();
  if (iDistrict.reportValidity() && fDistrict.value) showStep(1);
}
showStep(0, false);
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(0));
// Enter on the first step must not trigger a hidden submit or validate a later step.
origin.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.defaultPrevented && !event.isComposing) {
    event.preventDefault();
    advance();
  }
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!origin.hidden) advance();
  else if (form.reportValidity()) go();
});

// Arriving with a district chosen (from the home page or a shared link): show the plan straight away.
const qs = new URLSearchParams(location.search);
const pre = qs.get('district');
if (pre) {
  ready.then(async () => {
    const d = districts.find((x) => x.id === pre);
    if (!d) return;
    districtBox.set(d.name);
    await setDistrict(d);
    const village = (qs.get('village') || '').slice(0, 60);
    const taluk = (qs.get('taluk') || '').slice(0, 60) || Object.keys(taluks).find((t) => village && taluks[t].some((v) => v.toLowerCase() === village.toLowerCase())) || '';
    talukBox.set(taluk); villageBox.set(village);
    for (const k of ['temple', 'family', 'from']) if (qs.get(k)) $(`#r-${k}`).value = qs.get(k).slice(0, 60);
    if (/^([1-9]|[12]\d|30)$/.test(qs.get('days') || '')) daysBox.set(qs.get('days'));
    go();
  });
}

// The Ooru Nanbar section under the form: who the family will meet.
ready.then(() => {
  const list = $('#nanbar-list');
  if (list && nanbars.length) list.replaceChildren(...nanbars.map((n) => el('li', {}, nanbarCard(n))));
}).catch(() => {});

// Load the statewide index only after an explicit search. Keep family clues off the URL.
import {currentTrip, rememberTrip} from './modules/homecoming.js';
const finder = $('#village-finder');
initPaati(finder);
const clearWelcome = () => $('#welcome-home').replaceChildren();
for (const field of [iDistrict,iTaluk,iVillage]) field.addEventListener('input', clearWelcome);
let searchId = 0;
$('#village-search').addEventListener('input', () => {
  searchId++;
  $('#village-results').replaceChildren();
  $('#village-search button').disabled = false;
});
$('#village-search').addEventListener('submit', async event => {
  event.preventDefault();
  const id = ++searchId;
  const output = $('#village-results'), submit = event.currentTarget.querySelector('button');
  submit.disabled = true;
  output.textContent = t('Checking the directory…', 'தேடுகிறது…');
  try {
    await ready;
    const directory = await villageDirectory();
    if (id !== searchId) return;
    const matches = memoryMatches($('#village-clue').value, directory, $('#village-area').value, $('#village-near').value);
    output.replaceChildren(el('p', {class:'note'}, matches.length
      ? t(`Possible matches · ${matches.length}. Choose a village to fill your planner.`,
          `பொருத்தங்கள் · ${matches.length}. ஊரைத் தேர்ந்தெடுங்கள்.`)
      : t('No close match. Try another spelling, remove the district filter or enter the village manually below.',
          'வேறு பெயர் அல்லது மாவட்டத்தை முயலுங்கள். கீழே ஊரை எழுதலாம்.')));
    const area = $('#village-area'), near = $('#village-near').value.trim();
    const refine = district => {
      area.value = district;
      $('#village-search').requestSubmit();
    };
    if (area.value) output.append(el('button',{type:'button',class:'chip',on:{click:()=>refine('')}},
      t('Search all districts','அனைத்து மாவட்டங்களிலும் தேடு')));
    if (!matches.length) output.append(el('a',{href:'#limited-clues'},
      t('Try a nearby town or landmark →','அருகிலுள்ள ஊர் அல்லது அடையாளம் கொண்டு தேடுங்கள் →')));
    if (matches.length) output.append(memoryMap(districts,matches,async (match,d) => {
      districtBox.set(d.name);
      await setDistrict(d);
      if (id !== searchId || fDistrict.value !== d.id) return;
      talukBox.set(match.taluk);
      villageBox.set(match.name);
      finder.open = false;
      $('#ask-paati').open = false;
      showStep(0,false);
      $('#area-selection').hidden = $('#use-area').hidden = true;
      rememberTrip(d,match.name,match.taluk);
      if (!qs.has('pitch')) location.hash = 'welcome-home';
      welcome(match,d);
      $('#welcome-home').append(el('p',{class:'match-next'},
        t('This is a possible match. Plan a visit below or ', 'இது ஒரு சாத்தியமான பொருத்தம். கீழே பயணத்தைத் திட்டமிடலாம் அல்லது '),
        el('a',{href:'#heritage-service'},t('ask for a village report →','ஊர் ஆய்வறிக்கை கோரலாம் →'))));
      origin.querySelector('h2').focus({preventScroll:true});
      $('#welcome-home').scrollIntoView({block:'start'});
    }, {area:area.value, near, refine:qs.has('pitch') ? null : refine}));
    if (!new URLSearchParams(location.search).has('pitch')) {
      output.tabIndex = -1;
      output.focus({preventScroll:true});
      output.scrollIntoView({block:'start'});
    }
  } catch {
    if (id !== searchId) return;
    output.textContent = t('Directory unavailable. You can still fill the planner below.', 'பட்டியல் கிடைக்கவில்லை. கீழே விவரங்களை நிரப்பலாம்.');
  } finally { if (id === searchId) submit.disabled = false; }
});

// Resume only on explicit navigation. Never interpret a shared link as a saved trip.
async function resumeTrip() {
  if (location.hash !== '#resume' || pre) return;
  const trip = currentTrip();
  if (!trip) return;
  await ready;
  const d = districts.find(item => item.id === trip.district);
  if (!d) return;
  districtBox.set(d.name);
  await setDistrict(d);
  if (fDistrict.value !== d.id || location.hash !== '#resume') return;
  talukBox.set(trip.taluk);
  villageBox.set(trip.village);
  if (trip.days) {
    for (const field of ['kids','tamil']) {
      if (typeof trip[field] === 'boolean') $('#r-'+field).checked = trip[field];
    }
    daysBox.set(String(trip.days));
    await go();
  } else {
    showStep(0);
    welcome({name:trip.village,taluk:trip.taluk},d);
    $('#welcome-home').scrollIntoView({block:'start'});
  }
}
window.addEventListener('hashchange',resumeTrip);
resumeTrip();
