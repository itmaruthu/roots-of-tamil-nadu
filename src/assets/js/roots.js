// Find your roots: builds a homecoming trip for a diaspora family from their native district,
// village and family temple, using Roots places near the district and each district's landmarks.
import { el, $, icon, t } from './modules/dom.js';
import { EMERGENCY, SEARCHES, PHARMACY_TIP, mapSearch } from './modules/health.js';
import { TIERS, CURRENCIES, RATES_AS_OF, currencyFor, estimate, split, money } from './modules/cost.js';
import { drawCard, shareCard, saveCard } from './modules/rootscard.js';
import { combo } from './modules/combo.js';
import { districtOptions, OLD_NAMES } from './modules/oldnames.js';
import { track } from './modules/track.js';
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

// Which district a Roots place is in: its address or area names the district, or one of the district's
// towns (Karaikudi, Chettinad…); failing that, the nearest district centre. Centres alone mislead:
// Madurai city is 40 km from Sivaganga town, and Kanadukathan is nearer Pudukkottai's centre.
let placeDistrict = null;
function districtOf(p) {
  if (!placeDistrict) {
    // A name that means one district (Kanadukathan, Madurai) outranks a region shared by two (Chettinad).
    const named = (x, one) => [...(one ? [x.name] : []), ...OLD_NAMES.filter(([, ids]) => ids.includes(x.id) && (one ? ids.length === 1 : ids.length === 2)).map(([n]) => n)];
    const strong = districts.map((x) => [x.id, named(x, true)]), weak = districts.map((x) => [x.id, named(x, false)]);
    const hitsOf = (q, words) => {
      const text = ` ${q.area || ''} ${q.address || ''} `.toLowerCase();
      return words.filter(([, names]) => names.some((n) => new RegExp(`\\b${n.toLowerCase().replace(/[^a-z ]/g, '')}\\b`).test(text))).map(([id]) => id);
    };
    // First the places whose address names one district; the rest take the district of the nearest
    // such place (among the region's districts, if the address names a region), else the nearest centre.
    const sure = places.map((q) => [q, hitsOf(q, strong)]).filter(([, h]) => h.length === 1).map(([q, h]) => ({ q, id: h[0] }));
    placeDistrict = new Map(places.map((q) => {
      const own = hitsOf(q, strong);
      if (own.length === 1) return [q.id, own[0]];
      const region = own.length ? own : hitsOf(q, weak);
      const ok = (id) => !region.length || region.includes(id);
      const byPlace = sure.filter((x) => ok(x.id)).map((x) => ({ id: x.id, d: km(x.q, q) })).sort((a, b) => a.d - b.d)[0];
      if (byPlace && byPlace.d < 25) return [q.id, byPlace.id];
      return [q.id, districts.filter((x) => ok(x.id)).map((x) => ({ id: x.id, d: km(x, q) })).sort((a, b) => a.d - b.d)[0].id];
    }));
  }
  return placeDistrict.get(p.id);
}

function plan(form) {
  const d = districts.find((x) => x.id === form.district);
  const village = form.village || `your village in ${d.name}`;
  const temple = form.temple || 'your kuladeivam temple';
  const days = Math.min(30, Math.max(1, Math.round(Number(form.days)) || 5));
  // When the village is itself a Roots place (Kanadukathan), distances are measured from the village.
  const vq = (form.village || '').trim().toLowerCase();
  const at = (vq && places.find((p) => districtOf(p) === d.id && [p.name, p.area].some((x) => (x || '').toLowerCase().startsWith(vq)))) || d;
  const air = nearest(airports, at);
  // The family's own district first; places next door only for sights, and labelled with where they are.
  const near = places.map((p) => ({ ...p, d: km(at, p), home: districtOf(p) === d.id })).filter((p) => p.home || p.d < 110)
    .sort((a, b) => (b.home - a.home) || a.d - b.d);
  const homeOnly = near.filter((p) => p.home);
  const dname = (id) => districts.find((x) => x.id === id)?.name;
  const from = at === d ? d.name : form.village;
  const dist = (p) => `${road(at, p) < 5 ? (at === d ? 'in town' : 'in the village') : `${road(at, p)} km from ${from}`}${p.home ? '' : `, in ${dname(districtOf(p))}`}`;
  const g = guide?.districts?.[d.id] || {};
  const gText = (k, n) => (g[k] || []).slice(0, n).map(([a, b]) => `${a}: ${b}`);
  const used = new Set();
  const queue = (types, src = near) => (n) => {
    const got = src.filter((p) => types.includes(p.type) && !used.has(p.id)).slice(0, n);
    got.forEach((p) => used.add(p.id));
    return got;
  };
  const see = queue(['temple', 'heritage', 'nature']);
  // Food and shopping stay in the district: a Roots place there, else the district guide, never the city next door.
  const eatQ = queue(['meal', 'sweet', 'drink'], homeOnly);
  const shopQ = queue(['dress', 'jewel', 'homeware', 'grocery', 'market', 'vegetable'], homeOnly);
  const guideEat = [...gText('eat', 3), ...gText('street', 2)], guideShop = [...gText('shopping', 3), ...gText('market', 2)];
  let ge = 0, gs = 0;
  const eat = (n) => { const got = eatQ(n); return got.length ? got : guideEat.slice(ge, ge += n); };
  const shop = (n) => { const got = shopQ(n); return got.length ? got : guideShop.slice(gs, gs += n); };
  const madurai = places.map((p) => ({ ...p, d: km(MADURAI, p) })).filter((p) => p.d < 12).sort((a, b) => a.d - b.d);
  const mEat = queue(['meal', 'sweet', 'drink'], madurai);
  const mShop = queue(['dress', 'jewel', 'homeware'], madurai);
  const stays = homeOnly.filter((p) => p.type === 'stay');
  const mStays = madurai.filter((p) => p.type === 'stay');
  const abodes = ARUPADAI.map((x) => ({ ...x, d: km(at, x) })).sort((a, b) => a.d - b.d);
  const abode = abodes[0];
  const abode2 = nearMaduraiCheck(d) ? abodes[0] : abodes[1];
  const nearMadurai = km(d, MADURAI) < 200;
  const local = (types) => homeOnly.filter((p) => types.includes(p.type)).length;
  // Guide entries are text; Roots places are links.
  const asLinks = (arr, note) => arr.map((p) => (typeof p === 'string' ? p : { p, x: note ? note(p) : '' }));
  const orText = (arr, text) => (arr.length ? arr : text);
  const guideStays = gText('stay', 2);
  const stayTown = stays.length
    ? [...asLinks(stays.slice(0, 2), (p) => p.area), 'or a verified Roots homestay']
    : guideStays.length ? [...guideStays, `or a verified homestay near ${village} arranged by your Ooru Nanbar`]
    : [`A hotel in ${d.name} town, or a verified homestay near ${village} arranged by your Ooru Nanbar`];
  const firstStay = stays[0] ? stays[0].short || stays[0].name : (g.stay?.[0]?.[0] || '');
  const stayVillage = [`A village homestay arranged by your Ooru Nanbar, or back to your hotel${firstStay ? ` (${firstStay})` : ''}`];

  const out = [];
  out.push({ t: `Arrive at ${air.name}`,
    see: [`About ${road(air, at)} km to ${at === d ? d.name : form.village}. Settle in, then an easy evening walk.`, ...asLinks(see(1), dist)],
    eat: orText(asLinks(eat(1), (p) => p.area), [`${d.food[0]} for your first dinner`]),
    shop: ['A local SIM card and a little cash for temples and bus fares'],
    stay: stayTown, gov: [GOV.stay, GOV.bus] });
  out.push({ t: `Come home to ${village}`,
    see: ['Your Ooru Nanbar, a verified local friend, meets you in the village.', `${temple.charAt(0).toUpperCase()}${temple.slice(1)}: pongal or an abhishekam arranged with the temple.`,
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
  // Madurai is a day trip from close by, and one night away from further off.
  const mKm = road(at, MADURAI), maduraiTrip = nearMadurai && d.id !== 'madurai' && mKm <= 130;
  out.push(nearMadurai ? { t: maduraiTrip ? `Day trip: Keeladi and Madurai (${mKm} km)` : d.id === 'madurai' ? 'Keeladi and Madurai by night' : `Keeladi and a night in Madurai (${mKm} km)`,
    see: ['Keeladi: a 2,600-year-old Tamil city by the Vaigai, with pots inscribed in Tamil-Brahmi.', ...asLinks([places.find((p) => p.id === KEELADI.id), places.find((p) => p.id === 'meenakshi-amman-temple')].filter((p) => p && !used.has(p.id)))],
    eat: ['Madurai never sleeps: the night food streets', ...asLinks(mEat(3), (p) => p.area)],
    shop: orText(asLinks(mShop(2), (p) => p.area), ['Sungudi sarees and temple jewellery']),
    stay: maduraiTrip ? [`Back to ${d.name} for the night`, ...stayTown.slice(0, 1)] : mStays.length ? [...asLinks(mStays.slice(0, 2), (p) => p.area)] : ['A hotel near the Meenakshi temple'],
    gov: [GOV.darshan, 'Keeladi Museum and the Nayakkar Mahal sound and light show: tickets at the counter'] }
    : { t: 'Murugan\'s abode near you',
    see: [`${abode.name}, one of Murugan's six abodes (Arupadai Veedu), ${road(at, abode)} km away. Collect your first Arupadai passport stamp.`, ...asLinks([places.find((p) => p.id === abode.id)].filter(Boolean))],
    eat: ['Temple prasadam and a pilgrim-town meal'],
    shop: ['Prayer beads, brass lamps and pictures from the temple stalls'],
    stay: stayTown, gov: [GOV.darshan] });
  out.push({ t: 'Relatives and rest',
    see: ['A free day for relatives, a wedding or a second temple visit', ...asLinks(see(1), dist)],
    eat: ['A family feast at home with relatives'],
    shop: ['Tailors and silk: a family outfit for the next festival', ...asLinks(shop(1), (p) => p.area)],
    stay: stayTown });
  const finale = { t: 'Arupadai passport and goodbyes',
    see: [`${abode2.name}, another of Murugan's six abodes (${road(at, abode2)} km): one more Arupadai passport stamp. Children collect all six over the years.`, ...asLinks([places.find((p) => p.id === abode2.id)].filter(Boolean))],
    eat: orText(asLinks(eat(1), (p) => p.area), [d.food[0]]),
    shop: [`Take-home gifts: ${d.shop[0]}`],
    stay: stayTown, gov: [GOV.darshan] };

  // Longer stays (8 to 30 days): day trips to the districts next door, slow days in the village,
  // and the rest of Murugan's six abodes, in turn.
  const nextDoor = districts.filter((x) => x.id !== d.id && !(nearMadurai && x.id === 'madurai')).map((x) => ({ ...x, d: km(d, x) })).sort((a, b) => a.d - b.d);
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
const CHECKS = ['Identity and address checked', 'Met in person by the Roots team', 'Vouched for by the village panchayat or temple committee'];
function nanbarCard(n) {
  const d = districts.find((x) => x.id === n.district);
  return el('article', { class: 'nanbar' },
    el('div', { class: 'nanbar-top' },
      el('span', { class: 'nanbar-face', 'aria-hidden': 'true' }, n.name.charAt(0)),
      el('div', {}, el('h3', {}, n.name, ' ', el('span', { lang: 'ta' }, n.ta)),
        el('p', { class: 'nanbar-where' }, `${n.village}, ${d ? d.name : ''}`),
        el('p', { class: 'nanbar-work' }, n.work)),
      el('span', { class: 'nanbar-tag' }, 'Sample')),
    el('p', { class: 'nanbar-langs' }, `Speaks ${n.langs.join(', ')}`),
    el('ul', { class: 'nanbar-knows' }, ...n.knows.map((k) => el('li', {}, k))),
    el('ul', { class: 'nanbar-checks' }, ...CHECKS.map((c) => el('li', {}, c))));
}

function render(f, res) {
  const box = $('#roots-plan');
  const title = `${f.family ? `The ${f.family} family` : 'Your family'}: homecoming to ${f.village || res.d.name}`;
  const lines = [title, `${f.taluk ? `${f.taluk} taluk, ` : ''}${res.d.name} district (${res.d.ta}) · ${pl(res.days, 'day')}${f.from ? ` · from ${f.from}` : ''}`, ''];
  const PARTS = [['see', 'See'], ['eat', 'Eat'], ['shop', 'Shop'], ['stay', 'Stay'], ['gov', 'Govt']];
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
      el('p', { class: 'roots-day-n' }, `Day ${i + 1} of ${res.out.length}`),
      el('h3', {}, day.t),
      el('div', { class: 'roots-day-cols' },
        el('div', { class: 'roots-day-col' }, ...PARTS.slice(0, 2).filter(has).map(part)),
        el('div', { class: 'roots-day-col' }, ...PARTS.slice(2).filter(has).map(part))),
      day.go ? el('p', { class: 'roots-go' }, day.go) : '');
  });
  // Column 1 lists the days; picking one shows its plan in columns 2 and 3.
  const tabs = res.out.map((day, i) => el('button', { type: 'button', class: 'roots-tab', id: `roots-tab-${i + 1}`, role: 'tab',
    'aria-selected': i ? 'false' : 'true', 'aria-controls': `roots-day-${i + 1}`, tabindex: i ? '-1' : '0' },
    el('span', { class: 'roots-tab-n' }, `Day ${i + 1}`), el('span', { class: 'roots-tab-t' }, day.t)));
  const pickDay = (n, focus) => {
    tabs.forEach((b, i) => { const on = i === n; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; days[i].hidden = !on; });
    if (focus) tabs[n].focus();
    tabs[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => {
      pickDay(i);
      // On a phone the plan sits under the day strip: bring it into view.
      if (matchMedia('(max-width: 760px)').matches) days[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    b.addEventListener('keydown', (e) => {
      const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault(); pickDay((n + tabs.length) % tabs.length, true);
    });
  });
  const dayPlan = el('div', { class: 'roots-days' },
    el('div', { class: 'roots-days-head' }, el('h3', {}, 'Your plan, day by day'), el('p', { class: 'note' }, 'Pick a day to see where to go, eat, shop and stay.')),
    el('div', { class: 'roots-days-grid' },
      el('div', { class: 'roots-tabs', role: 'tablist', 'aria-label': 'Days', 'aria-orientation': 'vertical' }, ...tabs),
      el('div', { class: 'roots-day-view' }, ...days)));
  lines.push('', `Emergency: ${EMERGENCY.map((e) => `${e.n} ${e.label}`).join(' · ')}`);
  const subject = `Ooru Nanbar request: ${f.family || 'family'} to ${f.village || res.d.name}, ${res.d.name}`;

  // Price estimate: people, comfort and currency change it live; the request email and copied plan carry it.
  const cost = { people: f.kids ? 4 : 2, tier: 'comfortable', cur: currencyFor(f.from) };
  const both = (inr) => (cost.cur === 'INR' ? money(inr) : `${money(inr)} (about ${money(inr, cost.cur)})`);
  const costText = () => {
    const e = estimate({ days: res.days, people: cost.people, tier: cost.tier, kids: f.kids, abroad: currencyFor(f.from) !== 'INR' });
    return [`Estimate (${TIERS[cost.tier].label}, ${cost.people} people, flights not included): ${both(e.total)}`,
      ...e.lines.map((l) => `  ${l.label}: ${money(l.amt)}`)].join('\n');
  };
  const fullText = () => `${lines.join('\n')}\n\n${costText()}`;
  // The email carries the request, not the whole plan: long mailto links are ignored by many mail apps
  // (and by browsers with none set up). The plan itself is one link away.
  const planLink = () => { const u = new URL(location.href); u.hash = 'journey'; return u.href; };
  const requestText = () => {
    const e = estimate({ days: res.days, people: cost.people, tier: cost.tier, kids: f.kids, abroad: currencyFor(f.from) !== 'INR' });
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
      try { await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${subject}\n\n${requestText()}`); e.currentTarget.textContent = 'Copied'; } catch { e.currentTarget.textContent = 'Copy not available'; }
    } } }, 'Copy the request');
    mailHelp.replaceChildren(
      el('p', {}, 'If no email opened, send it another way:'),
      el('div', { class: 'mail-help-acts' },
        el('a', { class: 'btn btn--sm', href: gmailHref(), target: '_blank', rel: 'noopener noreferrer' }, 'Write it in Gmail'),
        copyReq),
      el('p', { class: 'note' }, 'Or paste the copied request into any email to ', el('b', {}, EMAIL), '.'));
    mailHelp.hidden = false;
  };
  // Browsers cannot tell a page whether a mail app opened, so the other ways appear after every click.
  const mail = el('a', { class: 'btn btn--ghost', on: { click: () => { track('request_click', { kind: 'homecoming', via: 'email', district: res.d.id }); setTimeout(showMailHelp, 400); } } }, 'Email the request');
  const setMail = () => mail.setAttribute('href', mailHref());
  const copy = el('button', { class: 'btn btn--ghost', type: 'button', on: { click: async (e) => {
    try { await navigator.clipboard.writeText(fullText()); e.currentTarget.textContent = 'Copied'; } catch { e.currentTarget.textContent = 'Copy not available'; }
  } } }, 'Copy this plan');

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
    const e = estimate({ days: res.days, people: cost.people, tier: cost.tier, kids: f.kids, abroad: currencyFor(f.from) !== 'INR' });
    const abroad = cost.cur !== 'INR';
    out.replaceChildren(
      el('p', { class: 'cost-total' }, el('b', {}, abroad ? money(e.total, cost.cur) : money(e.total)),
        el('span', {}, abroad ? ` · ${money(e.total)}` : '', ` for ${pl(res.days, 'day')}`)),
      el('p', { class: 'cost-sub' }, `About ${abroad ? money(e.perPerson, cost.cur) : money(e.perPerson)} a person · ${abroad ? money(e.perDay, cost.cur) : money(e.perDay)} a day`),
      el('p', { class: 'note' }, `${TIERS[cost.tier].label}: ${TIERS[cost.tier].note.charAt(0).toLowerCase()}${TIERS[cost.tier].note.slice(1)}.`),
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
    el('h3', {}, 'Your family roots card'),
    el('p', { class: 'note' }, 'Share it on WhatsApp with the family. It is made on this device; nothing is uploaded.'),
    canvas,
    el('div', { class: 'roots-actions' }, shareBtn, saveBtn));
  drawCard(canvas, { family: f.family, village: f.village, taluk: f.taluk, temple: f.temple, from: f.from, days: res.days, d: res.d, districts, site: `${location.origin}${location.pathname}` })
    .catch((err) => console.error(err));

  const dkm = (n) => { const nd = districts.find((x) => x.id === n.district); return nd ? km(res.d, nd) : 1e9; };
  const mine = [...nanbars].sort((a, b) => dkm(a) - dkm(b))[0];
  const nanbarPanel = mine ? el('div', { class: 'panel nanbar-match', id: 'your-nanbar' },
    el('h3', {}, 'Your Ooru Nanbar'),
    nanbarCard(mine),
    el('p', { class: 'note' }, `A sample profile. After your request, Roots matches a verified Ooru Nanbar from ${f.village || res.d.name} and sends you their name, photo and phone number.`)) : '';

  box.replaceChildren(
    el('div', { class: 'roots-plan-head' },
      el('div', {}, el('p', { class: 'eyebrow' }, `${f.taluk ? `${f.taluk} taluk · ` : ''}${res.d.name} · ${res.d.ta}`), el('h2', {}, title),
        el('p', { class: 'lead' }, `A ${res.days}-day homecoming. Nearest airport: ${res.air.name}, about ${road(res.air, res.d)} km from ${res.d.name}.`)),
      el('div', { class: 'roots-actions' },
        el('a', { class: 'btn', href: '#journey', dataset: { track: 'nanbar_request_open', trackDistrict: res.d.id } }, 'Request my Ooru Nanbar'), mail, copy,
        mailHelp,
        el('p', { class: 'note' }, `Or email ${EMAIL}. A Roots team member replies within two working days.`))),
    journey({ f, res, nanbars, districts, places, guide, people: cost.people }),
    el('div', { class: 'roots-extras', id: 'roots-extras' }, el('div', { class: 'roots-stack' }, cardPanel, nanbarPanel), costPanel),
    dayPlan,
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
  box.hidden = false;
  ($(location.hash === '#journey' ? '#journey' : '#roots-plan') || box).scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// No district yet: the family sends what they remember, and Roots works out the district with them.
function renderResearch(f) {
  const box = $('#roots-plan');
  const typed = iDistrict.value.trim();
  const subject = `Roots research request: ${f.family ? `the ${f.family} family` : 'a family'}${f.from ? ` from ${f.from}` : ''}`;
  const text = [`Family: ${f.family || '-'}`, `Name or place they remember: ${typed || '-'}`, `Family temple: ${f.temple || '-'}`,
    `Travelling from: ${f.from || '-'}`, `Days: ${f.days || '-'}`, `With children: ${f.kids ? 'yes' : 'no'}`, `Tamil-English guide: ${f.tamil ? 'yes' : 'no'}`,
    '', 'What the family remembers:', (f.clues || '').trim() || '-'].join('\n');
  const mailHref = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const copy = el('button', { class: 'btn btn--ghost', type: 'button', on: { click: async (e) => {
    try { await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${subject}\n\n${text}`); e.currentTarget.textContent = 'Copied'; } catch { e.currentTarget.textContent = 'Copy not available'; }
  } } }, 'Copy the request');
  const steps = [
    ['Send what you remember', 'Names, a temple, a nearby town or river, old letters, passports or ship and estate records. Photos of papers help.'],
    ['We find the place', 'A Roots researcher matches it against old Madras Presidency district maps, temple registers and community records.'],
    ['You confirm', 'We send the likely district and village, with how sure we are and why. Nothing is booked until you agree.'],
    ['Then the trip is planned', 'Your homecoming plan, Ooru Nanbar and costs, the same as families who know their village.']];
  box.replaceChildren(
    el('div', { class: 'roots-plan-head' },
      el('div', {}, el('p', { class: 'eyebrow' }, 'Roots research'),
        el('h2', {}, `${f.family ? `The ${f.family} family` : 'Your family'}: let us find the place together`),
        el('p', { class: 'lead' }, 'Many families only have a name, a temple or an old address. That is enough to start.')),
      el('div', { class: 'roots-actions' },
        el('a', { class: 'btn', href: mailHref, dataset: { track: 'request_click', trackKind: 'research', trackVia: 'email' } }, 'Email the request'),
        el('a', { class: 'btn btn--ghost', href: gmailHref, target: '_blank', rel: 'noopener noreferrer', dataset: { track: 'request_click', trackKind: 'research', trackVia: 'gmail' } }, 'Write it in Gmail'), copy,
        el('p', { class: 'note' }, `Or email ${EMAIL}. A Roots researcher replies within five working days.`))),
    el('div', { class: 'panel roots-research' },
      el('h3', {}, 'How it works'),
      el('ol', { class: 'roots-steps' }, ...steps.map(([h, p]) => el('li', {}, el('b', {}, h), el('span', {}, p)))),
      el('h3', {}, 'Your request'),
      el('pre', { class: 'roots-request' }, text)));
  box.hidden = false;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Load data once; the button works even if clicked before the data arrives.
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
  try { taluks = (await fetch(VILLAGE_URL(d.id)).then((r) => r.json())).taluks; } catch { taluks = {}; }
  if (fDistrict.value !== d.id) return; // the visitor has already chosen another district
  const has = Object.keys(taluks).length;
  iTaluk.placeholder = has ? t(`Type or choose a taluk in ${d.name}`, 'வட்டத்தை எழுதுங்கள் அல்லது தேர்வு செய்யுங்கள்') : t('Type the taluk', 'வட்டத்தை எழுதுங்கள்');
  iVillage.placeholder = has ? t('Type or choose a village', 'ஊரை எழுதுங்கள் அல்லது தேர்வு செய்யுங்கள்') : t('Type the village or town', 'ஊரை எழுதுங்கள்');
}

const districtHint = $('#r-district-hint');
const hintText = districtHint?.textContent || '';
const districtBox = combo(iDistrict, { strict: true,
  strictMessage: 'Choose a district from the list, or press "Not sure of the district?"',
  strictEmpty: 'No match. Try an old name (Tanjore), a town (Karaikudi), or press "Not sure of the district?" below.',
  options: () => districtOptions(districts),
  onPick: (o) => {
    const d = o && districts.find((x) => x.id === o.id);
    // An old name or a town: say where it is today, and keep a town as the village.
    if (districtHint) districtHint.textContent = d && o.alias ? t(`${o.alias} is in today's ${d.name} district.`, `${o.alias} இன்றைய ${d.ta} மாவட்டத்தில் உள்ளது.`) : hintText;
    const pickTown = d && o.alias && /^(town|village) in/.test(o.hint || '') ? o.alias : '';
    if ((d ? d.id : '') !== fDistrict.value) setDistrict(d).then(() => { if (pickTown && !iVillage.value.trim()) villageBox.set(pickTown); });
    else if (pickTown && !iVillage.value.trim()) villageBox.set(pickTown);
  } });

// Not sure of the district: the family describes what they remember and Roots works it out with them.
const unsureBtn = $('#r-unsure'), unsureBox = $('#r-unsure-box');
unsureBtn?.addEventListener('click', () => {
  const on = unsureBox.hidden;
  unsureBox.hidden = !on;
  unsureBtn.setAttribute('aria-expanded', String(on));
  iDistrict.required = !on;
  $('#r-clues').required = on;
  if (on) { iDistrict.setCustomValidity(''); $('#r-clues').focus(); }
});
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
    if (!f.district) { renderResearch(f); track('research_shown', { clues: !!(f.clues || '').trim() }); return; }
    const res = plan(f);
    render(f, res);
    track('plan_shown', { district: res.d.id, days: res.days, village: !!f.village, from: currencyFor(f.from), source: pre ? 'link' : 'form' });
  } catch (err) {
    const box = $('#roots-plan');
    box.replaceChildren(el('p', { class: 'note' }, 'Sorry, the plan could not load. Please refresh the page and try again.'));
    box.hidden = false;
    console.error(err);
  } finally {
    btn.disabled = false; btn.textContent = t('Plan my homecoming', 'என் பயணத்தைத் திட்டமிடு');
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (unsureBox && !unsureBox.hidden && !fDistrict.value) iDistrict.setCustomValidity('');
  if (form.reportValidity()) go();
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
