// Trip packages: 1 to 7 days with stay, food, cab with pickup and drop, entry tickets and a Payana Nanbar
// who stays with the group the whole time. Prices are worked out here from the assumptions in packages.json,
// and differ by who is travelling: from India, an international visitor, or a Tamil family abroad.
import { el, $, $$ } from './modules/dom.js';
import { cabFor, money, CURRENCIES, RATES_AS_OF, ROOM, FOOD, NANBAR_DAY, COMPANION_NIGHT, AIRPORT_TRANSFER, SIM, COORDINATION_FEE, TEMPLE } from './modules/cost.js';
import { getFares, sampleOrigins } from './modules/fares.js';
import { planTrip, GATEWAYS, KM_PER_DAY } from './modules/tripbuilder.js';
import { track } from './modules/track.js';
import { requestBox } from './modules/send.js';

const DATA_URL = new URL('../../data/packages.json', import.meta.url);
const PLACES_URL = new URL('../../data/places.json', import.meta.url);
const PLACE = (id) => new URL(`../../places/${id}.html`, import.meta.url).href;
const ROOTS = new URL('../../roots.html', import.meta.url).href;
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const WHO_NOTE = {
  india: 'Prices for Indian citizens. Pickup and drop at the airport, railway station or bus stand of the start town.',
  intl: 'Includes airport meet-and-greet at both ends, an Indian SIM with data, and foreigner ticket rates at monuments. Your hotel registers your passport (Form C), as Indian law requires.',
  diaspora: 'Like an international trip, but OCI card holders pay Indian ticket rates. Choose Homecoming, or add a roots day to any package: we find your village and Kuladeivam temple before you fly.'
};

let A, PKGS, NAMES = new Map();
const state = { who: 'india', mode: 'group', people: 2, oci: true, cur: 'USD', len: 'all' };

/** Line items for one package for the chosen travellers. Prices are per group, then per person. */
function price(p, s, extraRootsDay = false) {
  const n = s.mode === 'group' ? A.group_size : s.people;
  const days = p.days + (extraRootsDay ? 1 : 0);
  const nights = days - 1;
  const rooms = n === 1 ? 1 : Math.ceil(n / 2);
  const cab = cabFor(n);
  const abroad = s.who !== 'india';
  const food = FOOD[abroad ? 'abroad' : 'india'];
  const foodDay = food.breakfast + food.lunch + food.dinner + food.extras;
  const fxTickets = s.who === 'intl' || (s.who === 'diaspora' && !s.oci);
  const lines = [
    { label: nights ? `Stay: ${pl(rooms, 'room')} × ${pl(nights, 'night')}, twin share` : 'Stay: none, back the same evening', amt: rooms * ROOM * nights },
    { label: `Meals: ${n} × ${pl(days, 'day')} at ${money(foodDay)} a day (breakfast ${money(food.breakfast)}, lunch ${money(food.lunch)}, dinner ${money(food.dinner)}, tea, water and snacks ${money(food.extras)})`, amt: n * foodDay * days },
    { label: `${cab.kind} with driver, pickup to drop × ${pl(days, 'day')}`, amt: cab.day * days },
    { label: `Payana Nanbar with you × ${pl(days, 'day')}${nights ? ', and their stay' : ''}`, amt: NANBAR_DAY * days + COMPANION_NIGHT * nights },
    { label: `Entry tickets, ${fxTickets ? 'foreigner' : 'Indian'} rates`, amt: n * (fxTickets ? p.tickets.fx : p.tickets.in) }
  ];
  if (p.km > KM_PER_DAY * days) {
    // The day rate covers about 250 km; long hops across the state are charged per extra kilometre.
    const extra = Math.round(p.km - KM_PER_DAY * days);
    lines.push({ label: `Extra driving: ${extra.toLocaleString('en-IN')} km beyond the ${KM_PER_DAY} km a day the cab hire covers`, amt: Math.round(extra * (cab.day / KM_PER_DAY) * 1.1) });
  }
  if (abroad) {
    lines.push({ label: 'Airport meet-and-greet, arrival and departure', amt: AIRPORT_TRANSFER * 2 });
    lines.push({ label: `Indian SIM with data × ${n}`, amt: n * SIM });
  }
  if (p.roots || extraRootsDay) {
    lines.push({ label: 'Finding your village and temple before you fly (Roots fee)', amt: COORDINATION_FEE });
    lines.push({ label: 'Kuladeivam pongal or abhishekam, priest and flowers', amt: TEMPLE });
  }
  const total = lines.reduce((t, l) => t + l.amt, 0);
  return { n, lines, total, per: total / n, days };
}

const fmt = (inr) => {
  const main = money(inr);
  return state.who === 'india' || state.cur === 'INR' ? main : `${main} · about ${money(inr, state.cur)}`;
};

function stopList(stops) {
  return el('ul', { class: 'pk-stops' }, ...stops.map((id) => el('li', {}, el('a', { href: PLACE(id) }, NAMES.get(id) || id))));
}

function card(p) {
  const pr = price(p, state);
  const gw = p.roots ? p.airportName : `${p.airportName} (${p.airport})`;
  const reqText = () => `Package: ${p.title} (${pl(p.days, 'day')})\nTravellers: ${state.who === 'india' ? 'From India' : state.who === 'intl' ? 'International' : 'Tamil diaspora'}, ${state.mode === 'group' ? 'small group' : pl(state.people, 'person')}\nEstimate shown: ${money(pr.per)} per person`;
  const kids = [
    el('div', { class: 'pk-top' },
      el('span', { class: 'pk-days' }, pl(p.days, 'day')),
      el('h3', {}, p.title),
      el('p', { class: 'pk-ta', lang: 'ta' }, p.ta),
      el('p', { class: 'pk-sum' }, p.summary)),
    el('div', { class: 'pk-price' },
      el('strong', {}, money(Math.ceil(pr.per / 50) * 50)),
      el('span', {}, state.mode === 'group' ? ' per person, small group' : ' per person'),
      state.who !== 'india' && state.cur !== 'INR' ? el('small', {}, `about ${money(pr.per, state.cur)}`) : '',
      el('small', {}, state.mode === 'group' ? `Shared with others: a group of ${pr.n}, twin share. Leaves when the group fills.` : `${money(pr.total)} for ${pl(pr.n, 'person')}`)),
    el('ul', { class: 'pk-inc' },
      el('li', {}, p.days > 1 ? `${pl(p.days - 1, 'night')} in budget hotels, twin share` : 'Day trip, no hotel'),
      el('li', {}, 'Breakfast, lunch and dinner'),
      el('li', {}, `Pickup and drop: ${state.who === 'india' ? `${p.rail} or ${gw}` : gw}`),
      el('li', {}, 'Payana Nanbar with you all the time'),
      el('li', {}, 'Entry tickets')),
    el('details', { class: 'pk-more' },
      el('summary', {}, 'Day-by-day plan and price breakdown'),
      el('ol', { class: 'pk-plan' }, ...p.plan.map((d, i) => el('li', {},
        el('b', {}, `Day ${i + 1}. ${d.title}`),
        d.stops.length ? stopList(d.stops) : '',
        d.night ? el('small', {}, `Night: ${d.night}`) : ''))),
      el('table', { class: 'pk-break' },
        el('tbody', {}, ...pr.lines.map((l) => el('tr', {}, el('td', {}, l.label), el('td', {}, money(l.amt)))),
          el('tr', { class: 'pk-total' }, el('td', {}, `Total for ${pl(pr.n, 'person')}`), el('td', {}, fmt(pr.total))))),
      el('p', { class: 'note' }, `Flights to Tamil Nadu are not included. Prices are GST-inclusive planning estimates. ${state.who !== 'india' ? `Exchange rates as of ${RATES_AS_OF}.` : ''}`)),
    el('p', { class: 'pk-ttdc' }, el('b', {}, 'Compare: '), p.ttdc)
  ];
  if (state.who === 'diaspora' && !p.roots) {
    const extra = price(p, state, true).total - pr.total;
    kids.push(el('p', { class: 'pk-roots' }, el('b', {}, 'Add a roots day: '), `+${money(extra)} for your group. A day in your ancestral village with an Ooru Nanbar and a pongal at your Kuladeivam temple. `, el('a', { href: ROOTS }, 'Find your roots →')));
  }
  kids.push(el('div', { class: 'pk-actions' },
    el('button', { class: 'btn btn--sm', type: 'button', 'aria-expanded': 'false', on: { click: (e) => {
      const b = e.currentTarget; const art = b.closest('article, .pk-card') || b.parentElement.parentElement;
      let box = art.querySelector('.req-box');
      if (!box) { box = requestBox({ kind: 'package', subject: `Package enquiry: ${p.title}`, text: reqText, facts: { id: p.id, who: state.who } }); b.parentElement.after(box); }
      else box.hidden = !box.hidden;
      b.setAttribute('aria-expanded', String(!box.hidden));
      if (!box.hidden) box.querySelector('input')?.focus();
    } } }, 'Ask for this package'),
    p.roots ? '' : el('a', { class: 'btn btn--sm btn--ghost', href: '#build', 'data-custom': p.id }, 'Change the places'),
    state.who !== 'india' ? el('a', { class: 'btn btn--sm btn--ghost', href: '#flights', 'data-air': p.airport }, `Flights to ${p.airport}`) : ''));
  return el('article', { class: `pk-card${p.diaspora ? ' pk-card--roots' : ''}`, id: `pk-${p.id}` }, ...kids);
}

function render() {
  $('#pk-whonote').textContent = WHO_NOTE[state.who];
  $('#pk-cur-f').hidden = state.who === 'india';
  $('#pk-oci-f').hidden = state.who !== 'diaspora';
  $('#pk-people-f').hidden = state.mode === 'group';
  // Flight fares only matter to people flying in from abroad.
  $('#flights').hidden = state.who === 'india';
  const list = PKGS.filter((p) => !p.diaspora || state.who === 'diaspora').sort((a, b) => (b.diaspora ? 1 : 0) - (a.diaspora ? 1 : 0) || a.days - b.days);
  $$('#pk-len input').forEach((r) => { r.closest('label').hidden = r.value === 'roots' && state.who !== 'diaspora'; });
  if (state.len === 'roots' && state.who !== 'diaspora') { state.len = 'all'; $('#pk-len input[value="all"]').checked = true; }
  const shown = list.filter((p) => state.len === 'all' || (state.len === 'roots' ? p.diaspora : !p.diaspora && String(p.days) === state.len));
  const out = [
    el('p', { class: 'pk-count' }, `${shown.length} ${shown.length === 1 ? 'package' : 'packages'}${state.len === 'all' && shown.length > 1 ? ', shortest first' : ''}`),
    el('div', { class: 'pk-grid' }, ...shown.map(card))
  ];
  $('#pk-list').replaceChildren(...out);
  if (PLACES.length) renderBuild();
}

// Tamil Nadu airports (and Thiruvananthapuram for Kanyakumari) with coordinates for the drive estimate.
const AIRPORTS = {
  MAA: ['Chennai', 12.99, 80.17], TRZ: ['Tiruchirappalli', 10.765, 78.71], IXM: ['Madurai', 9.834, 78.093],
  CJB: ['Coimbatore', 11.03, 77.043], TCR: ['Thoothukudi', 8.724, 78.026], TRV: ['Thiruvananthapuram', 8.482, 76.92]
};
/** Rough road time between two airports: straight line × 1.1, at 58 km/h. */
function drive(a, b) {
  if (a === b) return 'Your package starts here';
  const [, la1, lo1] = AIRPORTS[a], [, la2, lo2] = AIRPORTS[b];
  const r = Math.PI / 180, x = (lo2 - lo1) * r * Math.cos(((la1 + la2) / 2) * r), y = (la2 - la1) * r;
  const km = Math.hypot(x, y) * 6371 * 1.1, mins = Math.round((km / 58) * 60 / 15) * 15;
  return `${Math.round(km / 10) * 10} km drive, about ${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
}
const gfLink = (from, to, month) => `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights to ${to} from ${from}${month ? ` in ${month}` : ''}`)}&curr=${state.cur === 'INR' ? 'INR' : state.cur}`;
const fareText = (inr) => state.cur === 'INR' ? money(inr) : `${money(inr, state.cur)} · ${money(inr)}`;

let fareRun = 0;
async function compareFares() {
  const from = $('#fly-from').value.trim();
  const to = $('#fly-to').value;
  const month = $('#fly-month').value;
  const out = $('#fly-result');
  if (!from) { out.replaceChildren(); return; }
  const run = ++fareRun;
  out.replaceChildren(el('p', { class: 'note' }, 'Comparing fares…'));
  let res;
  try { res = await getFares(from, month); } catch (err) {
    console.error(err);
    if (run === fareRun) out.replaceChildren(el('p', { class: 'note' }, 'Fares could not load just now. ', el('a', { href: gfLink(from, to, month), target: '_blank', rel: 'noopener' }, 'Check on Google Flights →')));
    return;
  }
  if (run !== fareRun) return;
  if (res.unknown) {
    out.replaceChildren(el('p', { class: 'note' }, `The sample fares cover ${(await sampleOrigins()).join(', ')}. For ${from}, `,
      el('a', { href: gfLink(from, to, month), target: '_blank', rel: 'noopener' }, 'check Google Flights →')));
    return;
  }
  const cheapest = res.fares[0]?.price;
  const rows = res.fares.filter((f) => AIRPORTS[f.to]).map((f) => el('tr', { class: f.price === cheapest ? 'is-best' : null },
    el('th', { scope: 'row' }, `${AIRPORTS[f.to][0]} (${f.to})`, f.price === cheapest ? el('span', { class: 'fly-tag' }, 'Cheapest') : '', f.to === to && f.price !== cheapest ? el('span', { class: 'fly-tag fly-tag--near' }, 'Closest') : ''),
    el('td', { class: 'fly-price' }, fareText(f.price), f.price !== cheapest ? el('small', {}, `+${money(f.price - cheapest)}`) : ''),
    el('td', {}, f.stops ? `${f.stops} stop${f.stops > 1 ? 's' : ''}` : 'Direct', f.airline ? ` · ${f.airline}` : ''),
    el('td', {}, drive(f.to, to)),
    el('td', {}, el('a', { href: gfLink(res.origin || from, f.to, month), target: '_blank', rel: 'noopener' }, 'Book on Google Flights'))));
  out.replaceChildren(
    el('p', { class: `note fly-src${res.live ? '' : ' is-sample'}` }, res.live
      ? 'Live fares at the time of search. Prices change by the hour; confirm on the airline or booking site before you pay.'
      : 'Sample fares for this prototype, not live prices. Live fares need a fare service connected to this page; until then, use the Google Flights links to see today\'s prices.'),
    el('div', { class: 'fly-table-wrap' }, el('table', { class: 'fly-table' },
      el('caption', {}, `One-way economy from ${res.origin || from}${month ? `, ${month}` : ''}, cheapest first`),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Land at'), el('th', { scope: 'col' }, 'Fare'), el('th', { scope: 'col' }, 'Stops'), el('th', { scope: 'col' }, `To ${AIRPORTS[to][0]}`), el('th', { scope: 'col' }, el('span', { class: 'sr-only' }, 'Book')))),
      el('tbody', {}, ...rows))));
}

// ---- Build your own trip ----------------------------------------------------------------------
const MAX_PICKS = 15;
const TYPE_LABEL = { temple: 'Temple', heritage: 'Heritage', nature: 'Nature', meal: 'Food', sweet: 'Sweets', drink: 'Drinks', dress: 'Textiles', jewel: 'Jewellery', homeware: 'Crafts', market: 'Market', grocery: 'Market', vegetable: 'Market' };
let PLACES = [], CITY = new Map();
const picks = [];
// The package the builder was started from: until a place or the start changes, the trip is that package,
// at the package's own days and price.
let seed = null;
const areaOf = (p) => p.city || 'madurai';
const areaName = (p) => CITY.get(areaOf(p)) || 'Madurai';

function renderResults() {
  const q = $('#pb-q').value.trim().toLowerCase(), area = $('#pb-area').value;
  const chosen = new Set(picks.map((p) => p.id));
  const hits = PLACES.filter((p) => (!area || areaOf(p) === area) &&
    (!q || `${p.name} ${areaName(p)} ${TYPE_LABEL[p.type] || ''}`.toLowerCase().includes(q)));
  const shown = hits.slice(0, 12);
  const full = picks.length >= MAX_PICKS;
  $('#pb-results').replaceChildren(...shown.map((p) => el('li', {},
    el('span', { class: 'pb-name' }, el('b', {}, p.name), el('small', {}, `${TYPE_LABEL[p.type] || 'Place'} · ${areaName(p)}`)),
    chosen.has(p.id)
      ? el('button', { class: 'btn btn--sm btn--ghost', type: 'button', 'data-del': p.id, 'aria-label': `Remove ${p.name}` }, 'Added ✓')
      : el('button', { class: 'btn btn--sm', type: 'button', 'data-add': p.id, disabled: full ? '' : null, 'aria-label': `Add ${p.name}` }, 'Add'))),
  hits.length > shown.length ? el('li', { class: 'pb-more' }, `${hits.length - shown.length} more. Type a name or pick an area to narrow the list.`) : '',
  !hits.length ? el('li', { class: 'pb-more' }, 'No place matches. Try a town name, or “temple”.') : '');
}

function renderBuild() {
  $('#pb-count').textContent = picks.length ? `(${picks.length}${picks.length >= MAX_PICKS ? `, the most for one trip` : ''})` : '';
  $('#pb-clear').hidden = !picks.length;
  $('#pb-chips').replaceChildren(...(picks.length ? picks.map((p) => el('li', {},
    el('span', {}, p.name, el('small', {}, areaName(p))),
    el('button', { type: 'button', class: 'pb-x', 'data-del': p.id, 'aria-label': `Remove ${p.name}` }, '×')))
    : [el('li', { class: 'pb-empty' }, 'Nothing added yet. Search on the left, or press “Change the places” on any package to start from its plan.')]));
  renderResults();
  const out = $('#pb-out');
  const plan = planTrip(picks, $('#pb-start').value);
  if (!plan) { out.replaceChildren(); return; }

  const same0 = !!seed && $('#pb-start').value === seed.p.airport && picks.length === seed.ids.length && picks.every((x) => seed.ids.includes(x.id));
  const same = same0;
  if (seed && !same && !seed.changed) { seed.changed = true; track('builder_changed', { from: seed.p.id }); }
  const days = same ? seed.p.days : plan.days.length;
  const fx = state.who === 'intl' || (state.who === 'diaspora' && !state.oci);
  const pr = same ? price(seed.p, state) : price({ days, km: plan.km, tickets: { in: plan.ticketsIn, fx: plan.ticketsFx } }, state);
  const seedPer = seed && !same ? price(seed.p, state).per : 0;
  const pkgItems = same ? seed.p.plan.map((d, i) => ({ pkg: el('li', {}, el('b', {}, `Day ${i + 1}. ${d.title}`),
    el('ul', { class: 'pk-stops' }, ...d.stops.map((id) => el('li', {}, el('a', { href: PLACE(id) }, NAMES.get(id) || id)))),
    d.night ? el('small', {}, `Night: ${d.night}`) : '') })) : [];
  const driveH = plan.days.reduce((s, d) => s + d.driveH, 0);
  const travelDays = plan.days.filter((d) => d.driveH >= 5).length;
  const dayTitle = (d) => {
    const areas = [...new Set(d.stops.filter((s) => !s.final && !s.via).map((s) => areaName(s.place)))].join(' and ');
    const onRoad = d.driveH >= 5;
    return areas ? `${areas}${onRoad ? ', with a long drive' : ''}` : onRoad ? 'On the road' : 'Drop';
  };
  const spread = plan.longestLeg.km;
  const verdict = same
    ? `This is the ${seed.p.title} package as it is, at its price. Add or remove a place, or change the start, and the trip is planned again.`
    : seed ? `Started from ${seed.p.title}: ${pl(seed.p.days, 'day')}, ${money(Math.ceil(seedPer / 50) * 50)} per person. Your version: ${pl(days, 'day')}, ${money(Math.ceil(pr.per / 50) * 50)}. ${spread > 300 ? 'Your places are far apart, so the extra driving is in the price.' : 'Days follow the driving and visiting time your places need.'}`
    : spread > 300
    ? `Your places are far apart. The longest drive, ${plan.longestLeg.from} to ${plan.longestLeg.to}, is about ${Math.round(spread / 10) * 10} km${travelDays ? `, and ${travelDays} of the ${days} days are mostly driving` : ''}. The extra days, hotel nights and fuel are in the price below.`
    : spread > 120
      ? `Your places are spread over one region. The longest drive is about ${Math.round(spread / 10) * 10} km, ${plan.longestLeg.from} to ${plan.longestLeg.to}.`
      : 'Your places are close together, so most of the day goes to seeing them, not driving.';
  const hm = (h) => { if (h < 0.75) return `${Math.max(5, Math.round(h * 12) * 5)} min`; const m = Math.round(h * 4) * 15; return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
  const gw = (g) => state.who === 'india' ? `${g.name} (${g.rail} or ${g.id} airport)` : `${g.name} airport (${g.id})`;
  const names = picks.map((p) => p.name).join(', ');
  const reqText = () => `${same ? `Package: ${seed.p.title}\n` : ''}Places: ${names}\nStart: ${plan.start.name}, end: ${plan.end.name}\nDays: ${days}, about ${Math.round(plan.km)} km\nTravellers: ${state.who === 'india' ? 'From India' : state.who === 'intl' ? 'International' : 'Tamil diaspora'}, ${state.mode === 'group' ? 'small group' : pl(state.people, 'person')}\nEstimate shown: ${money(pr.per)} per person`;

  out.replaceChildren(
    el('div', { class: 'pb-sum' },
      el('dl', { class: 'pb-stats' },
        el('div', {}, el('dt', {}, 'Days'), el('dd', {}, String(days))),
        el('div', {}, el('dt', {}, 'Driving'), el('dd', {}, `${Math.round(plan.km / 10) * 10} km`)),
        el('div', {}, el('dt', {}, 'On the road'), el('dd', {}, hm(driveH))),
        el('div', { class: 'pb-per' }, el('dt', {}, state.mode === 'group' ? 'Per person, small group' : 'Per person'),
          el('dd', {}, money(Math.ceil(pr.per / 50) * 50), state.who !== 'india' && state.cur !== 'INR' ? el('small', {}, `about ${money(pr.per, state.cur)}`) : ''))),
      el('p', { class: `pb-verdict${spread > 300 ? ' is-far' : ''}` }, verdict)),
    el('div', { class: 'pb-detail' },
      el('div', {},
        el('h3', {}, 'Day by day'),
        el('p', { class: 'note' }, same ? `Pickup and drop at ${gw(plan.start)}, as in the package.` : `Pickup at ${gw(plan.start)}. Drop at ${gw(plan.end)}${plan.end.id === plan.start.id ? '' : ', the nearest to your last stop, so you do not drive back'}.`),
        el('ol', { class: 'pk-plan pb-plan' }, ...(same ? pkgItems : plan.days).map((d, i) => d.pkg || el('li', {},
          el('b', {}, `Day ${i + 1}. ${dayTitle(d)}`),
          el('ul', { class: 'pk-stops' }, ...d.stops.map((s) => el('li', {},
            s.final ? `Drop at ${s.place.name}${state.who === 'india' ? '' : ' airport'}` : s.via ? `Drive towards ${s.place.name}` : el('a', { href: PLACE(s.place.id) }, s.place.name),
            el('small', {}, s.km < 1 ? ' · next door' : ` · ${Math.round(s.km)} km, ${hm(s.hours)}${s.travel ? ' on the road' : ''}`)))),
          el('small', {}, `${Math.round(d.km)} km · ${hm(d.driveH)} driving${d.night ? ` · Night: ${d.night}` : ''}`))))),
      el('div', {},
        el('h3', {}, 'How the price is worked out'),
        el('table', { class: 'pk-break' },
          el('tbody', {}, ...pr.lines.map((l) => el('tr', {}, el('td', {}, l.label), el('td', {}, money(l.amt)))),
            el('tr', { class: 'pk-total' }, el('td', {}, `Total for ${pl(pr.n, 'person')}`), el('td', {}, fmt(pr.total))))),
        el('p', { class: 'note' }, `Planned at about 45 km/h door to door and up to 9 hours a day of driving and visiting. Ticket prices use ${fx ? 'foreigner' : 'Indian'} rates. Flights are not included. A planning estimate, not a quote.`),
        el('h3', {}, 'Ask Roots for this trip'),
        requestBox({ kind: same ? 'package' : 'custom', subject: same ? `Package enquiry: ${seed.p.title}` : `Custom trip: ${pl(days, 'day')}, ${pl(picks.length, 'place')}`,
          text: reqText, facts: { id: same ? seed.p.id : '', days } }))));
}

function addPick(id) {
  if (picks.length >= MAX_PICKS || picks.some((p) => p.id === id)) return;
  const p = PLACES.find((x) => x.id === id);
  if (p) picks.push(p);
}
function initBuild(places) {
  PLACES = places.places.filter((p) => p.type !== 'stay' && Number.isFinite(p.lat) && Number.isFinite(p.lng));
  CITY = new Map([...places.cities.map((c) => [c.id, c.name]), ['madurai', 'Madurai']]);
  const areas = [...CITY].sort((a, b) => a[1].localeCompare(b[1]));
  $('#pb-area').append(...areas.map(([id, name]) => el('option', { value: id }, name)));
  $('#pb-start').append(...GATEWAYS.map((g) => el('option', { value: g.id }, `${g.name} (${g.id})`)));
  $('#pb-q').addEventListener('input', renderResults);
  $('#pb-area').addEventListener('change', renderResults);
  $('#pb-start').addEventListener('change', renderBuild);
  $('#pb-clear').addEventListener('click', () => { picks.length = 0; seed = null; renderBuild(); $('#pb-q').focus(); });
  $('#build').addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]'), del = e.target.closest('[data-del]');
    if (add) { addPick(add.dataset.add); renderBuild(); $(`[data-del="${add.dataset.add}"]`, $('#pb-results'))?.focus(); }
    if (del) {
      const i = picks.findIndex((p) => p.id === del.dataset.del);
      if (i >= 0) picks.splice(i, 1);
      const inChips = del.classList.contains('pb-x');
      renderBuild();
      if (inChips) ($('#pb-chips .pb-x') || $('#pb-q')).focus();
    }
  });
  renderBuild();
}
/** Load a ready-made package's stops into the builder. */
function customise(id) {
  const p = PKGS.find((x) => x.id === id);
  if (!p) return;
  picks.length = 0;
  p.plan.flatMap((d) => d.stops).forEach(addPick);
  seed = { p, ids: picks.map((x) => x.id) };
  track('package_customise', { id: p.id, who: state.who });
  const start = GATEWAYS.find((g) => g.id === p.airport);
  $('#pb-start').value = start ? start.id : '';
  renderBuild();
}

async function init() {
  const [data, places] = await Promise.all([fetch(DATA_URL).then((r) => r.json()), fetch(PLACES_URL).then((r) => r.json())]);
  A = data.assumptions; PKGS = data.packages;
  NAMES = new Map(places.places.map((p) => [p.id, p.name]));
  initBuild(places);

  $('#pk-cur').replaceChildren(...Object.entries(CURRENCIES).map(([code, c]) => el('option', { value: code }, `${code} · ${c.name}`)));
  $('#pk-cur').value = state.cur;
  const now = new Date();
  $('#fly-month').replaceChildren(el('option', { value: '' }, 'Any month'), ...Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const label = d.toLocaleString('en', { month: 'long', year: 'numeric' });
    return el('option', { value: label }, label);
  }));

  const q = new URLSearchParams(location.search);
  if (['india', 'intl', 'diaspora'].includes(q.get('who'))) state.who = q.get('who');
  $$('input[name="who"]').forEach((r) => { r.checked = r.value === state.who; r.addEventListener('change', () => { state.who = r.value; if (state.who === 'india') state.cur = 'INR'; else if (state.cur === 'INR') state.cur = 'USD'; $('#pk-cur').value = state.cur; render(); compareFares(); }); });
  $$('#pk-len input').forEach((r) => r.addEventListener('change', () => { state.len = r.value; render(); }));
  $('#pk-mode').addEventListener('change', (e) => { state.mode = e.target.value; render(); });
  $('#pk-people').addEventListener('change', (e) => { state.people = Number(e.target.value); render(); });
  $('#pk-oci').addEventListener('change', (e) => { state.oci = e.target.checked; render(); });
  $('#pk-cur').addEventListener('change', (e) => { state.cur = e.target.value; render(); compareFares(); });
  $('#pk-form').addEventListener('submit', (e) => e.preventDefault());
  $('#pk-fly').addEventListener('submit', (e) => { e.preventDefault(); compareFares(); });
  for (const id of ['#fly-to', '#fly-month']) $(id).addEventListener('change', () => $('#fly-result').childElementCount && compareFares());
  sampleOrigins().then((o) => $('#fly-origins').replaceChildren(...o.map((v) => el('option', { value: v })))).catch(() => {});
  $('#pk-list').addEventListener('click', (e) => {
    const a = e.target.closest('[data-air]');
    const c = e.target.closest('[data-custom]');
    if (c) customise(c.dataset.custom);
    if (a) { $('#fly-to').value = a.dataset.air; if ($('#fly-from').value.trim()) compareFares(); else $('#fly-from').focus(); }
  });
  if (state.who === 'india') state.cur = 'INR';
  render();
}

init().catch((err) => {
  $('#pk-list').replaceChildren(el('p', { class: 'note' }, 'The packages could not load. Please refresh the page.'));
  console.error(err);
});
