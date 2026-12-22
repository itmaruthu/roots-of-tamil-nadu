import { initNearby } from './modules/nearby.js';
// Home page: 24-hour clock, filters, live list, real-coordinate map, day planner and host demo.
import { el, icon, $, $$, store, t, prefersReducedMotion, spriteUrl } from './modules/dom.js';
import { DAYS, DAYS_SHORT, nowInMadurai, isOpen, status, hoursFor, is24h, formatHour, closedLabel, closedDays } from './modules/hours.js';
import { railFor } from './modules/rail.js';
import { TRAIN_DAYS } from './modules/traindays.js';
import { TYPES, GROUPS, KINDS, groupOf, keyOf, labelOf, keyLabel, keyIcon, imageSrc, directionsUrl, busUrl } from './modules/catalog.js';
import { distanceKm, formatKm, MEENAKSHI, VIEWS, FOCUS, focusCity } from './modules/geo.js';
import { setupFor, nearestCity } from './modules/cities.js';
import { CITY_LABEL } from './modules/map.js';
import { drawMap } from './modules/map.js';
import { initSky, paintSky } from './modules/sky.js';
import { initHostDemo } from './modules/host.js';
import { initLiveWait } from './modules/livewait.js';

const cityParam = new URLSearchParams(location.search).get('city') || store.get('roots-city', 'madurai');
const activeCity = $$('[data-city]').some(n => n.dataset.city === cityParam) ? cityParam : 'madurai';
const DATA_URL = new URL(`../../data/cities/${activeCity}.json`, import.meta.url);
const PLACE_URL = (id) => new URL(`../../places/${id}.html`, import.meta.url).href;
// The city on show: Madurai unless the visitor is elsewhere (live location) or picks another city.
let city = { id: 'madurai', name: 'Madurai' }, setup = setupFor('madurai', []), regions = [], allPlaces = [];

const now = nowInMadurai();
let liveWait = { update() {} };
const state = {
  places: [], moments: [],
  // The clock opens on the time in Madurai right now and follows it (live) until the visitor moves it.
  day: now.day, hour: Math.round(now.hour * 60) / 60, live: true, filter: 'all', view: 'region',
  tab: 'open', showAll: false, tilt: store.get('roots-mapstyle', 'street') === '3d',
  selected: 'meenakshi-amman-temple', plan: store.get('roots-plan', []), trainDay: store.get('roots-trainday', null), me: null, timer: null
};

init().catch((err) => {
  console.error(err);
  const h = document.querySelector('#open-head'); if (h) h.textContent = 'Could not load places. Please refresh.';
});

async function init() {
  fixBrokenImages(document);
  if ($('#hosts')) initHostDemo();
  initSky($('#stars'));
  let res = await fetch(DATA_URL).catch(() => null);
  if (!res?.ok) res = await fetch(new URL('../../data/places.json', import.meta.url));
  if (!res.ok) throw new Error(`places.json ${res.status}`);
  const data = await res.json();
  allPlaces = data.places;
  regions = [{ id: 'madurai', name: 'Madurai', ta: 'மதுரை', lat: MEENAKSHI.lat, lng: MEENAKSHI.lng }, ...(data.cities || [])];
  city = chooseCity();
  state.places = data.places.filter((p) => (p.city || 'madurai') === city.id); // the clock, list and map show one city
  setup = setupFor(city.id, state.places);
  const anchor = state.places.find((p) => p.id === setup.anchor);
  focusCity(city, anchor);
  Object.assign(CITY_LABEL, { id: setup.anchor, name: city.name });
  state.selected = setup.anchor;
  state.moments = city.id === 'madurai' ? data.moments : city.moments || [];
  // A position found in the last half hour is reused, so distances survive the reload when the city changes.
  const seen = store.get('roots-me', null);
  if (seen && Date.now() - seen.at < 30 * 60_000) state.me = { lat: seen.lat, lng: seen.lng };
  initNearby(regions,city,state.places);
  showCity();
  buildControls();
  if ($('#live-wait')) liveWait = initLiveWait({ state, places: state.places, placeUrl: PLACE_URL, shops: setup.shops });
  renderFeatured();
  render();
  if (!new URLSearchParams(location.search).has('pitch')) autoLocate();
}

/* ---------- Which city ---------- */
function chooseCity() {
  const asked = new URLSearchParams(location.search).get('city') || store.get('roots-city', 'madurai');
  return regions.find((r) => r.id === asked) || regions[0];
}
/** Show another city: the page reloads on it, so the map and lists are built for that city from the start. */
function goCity(id, why) {
  store.set('roots-city', id);
  const u = new URL(location.href);
  u.searchParams.set('city', id);
  if (why) u.searchParams.set('why', why); else u.searchParams.delete('why');
  u.hash = 'clock';
  location.assign(u.href);
}
function showCity() {
  for (const n of $$('[data-cityname]')) n.textContent = city.name;
  // Each city has its own temples, highlights, trips, festival, postcards, buses and directory; show only this city's.
  for (const s of $$('[data-city]')) {
    const on = s.dataset.city === city.id;
    s.hidden = !on;
    if (s.dataset.sec) s.id = on ? s.dataset.sec : `${s.dataset.sec}-${s.dataset.city}`; // links to #temples, #festivals… reach the city in view
  }
  // Beyond: the other cities, with distances from this one.
  let others = 0, total = 0;
  for (const c of $$('[data-other]')) {
    const on = c.dataset.other !== city.id;
    c.hidden = !on;
    if (!on) continue;
    others += 1; total += Number(c.dataset.count);
    const km = distanceKm(FOCUS, { lat: Number(c.dataset.lat), lng: Number(c.dataset.lng) });
    c.querySelector('.city-km').textContent = t(`${Math.round(km / 5) * 5} km from ${city.name}`, `${city.ta || city.name} · ${Math.round(km / 5) * 5} கி.மீ.`);
  }
  if (others) { $('#beyond-count').textContent = String(total); $('#beyond-cities').textContent = String(others); }
  $('#map-svg').setAttribute('aria-label', `Places in and around ${city.name}`);
  const note = $('#map-note');
  note.textContent = `Every place stands at its real coordinates. The street map is Leaflet on OpenStreetMap (no API key): click it once to zoom with the wheel. In 3D, drag to turn the map, pinch or press + and − to zoom, and move the clock to see the city by day and night. Tower heights and hills are drawn for effect, not to scale. ${setup.note}`;
  const why = new URLSearchParams(location.search).get('why');
  $('#city-why').textContent = why === 'here' ? ` · because you are in ${city.name} now` : '';
  const count = (id) => id === city.id ? state.places.length : null;
  $('#city-chips').replaceChildren(...regions.map((r) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(r.id === city.id),
    on: { click: () => { if (r.id !== city.id) goCity(r.id); } } }, r.name, count(r.id) ? el('span', { class: 'n' }, count(r.id)) : '')));
  $('#city-locate').addEventListener('click', () => locate(false));
  renderTrainDays();
}
// If the visitor has already allowed location for this site, look once quietly and move to the city they are in.
async function autoLocate() {
  if (new URLSearchParams(location.search).has('city')) return; // a city named in the link wins
  try {
    if (!navigator.permissions || !('geolocation' in navigator)) return;
    const s = await navigator.permissions.query({ name: 'geolocation' });
    if (s.state === 'granted') locate(true);
  } catch { /* permissions query not supported */ }
}

/* ---------- Controls ---------- */
function buildControls() {
  const days = $('#days');
  DAYS_SHORT.forEach((d, i) => days.append(el('button', {
    type: 'button', class: 'chip chip--sm', 'aria-pressed': 'false', dataset: { day: i },
    on: { click: () => { state.live = false; state.day = i; render(); } }
  }, t(d, ['ஞாயிறு','திங்கள்','செவ்வாய்','புதன்','வியாழன்','வெள்ளி','சனி'][i]))));

  const moments = $('#moments');
  setup.quick.forEach(([h, label, id]) => moments.append(el('button', {
    type: 'button', class: 'chip', 'aria-pressed': 'false', dataset: { hour: h },
    on: { click: () => { state.live = false; stop(); setHour(h); state.selected = id; render(); } }
  }, label)));

  $$('#status-tabs button').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.tab; state.showAll = false; render(); }));
  $('#more').addEventListener('click', () => { state.showAll = !state.showAll; render(); });
  markSeason();
  const filters = $('#filters');
  const all = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'true', dataset: { filter: 'all' }, on: { click: () => setFilter('all') } },
    t('All ', 'அனைத்தும் '), el('span', { class: 'n' }, state.places.length));
  filters.append(all);
  const tamilGroups = { eat: 'உணவு', temple: 'கோயில்கள்', heritage: 'பாரம்பரியம்', stay: 'தங்குமிடம்', market: 'சந்தைகள்', trips: 'ஒரு நாள் பயணம்' };
  for (const [key, g] of Object.entries(GROUPS)) {
    const n = state.places.filter((p) => groupOf(p) === key).length;
    filters.append(el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', dataset: { filter: key, group: key }, on: { click: () => setFilter(key) } },
      icon(g.icon), `${t(g.label, tamilGroups[key])} `, el('span', { class: 'n' }, n)));
  }

  const legend = $('#legend');
  for (const [type, t] of Object.entries(TYPES)) legend.append(el('span', { dataset: { group: t.group } }, icon(type), t.label));

  const set3d = (on) => { state.tilt = on; store.set('roots-mapstyle', on ? '3d' : 'street'); render(); };
  $('#mode-3d').addEventListener('click', () => set3d(true));
  $('#mode-2d').addEventListener('click', () => set3d(false));
  let resizeT; addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(render, 150); });
  const views = $('#views');
  for (const [key, v] of Object.entries(VIEWS)) views.append(el('button', {
    type: 'button', 'aria-pressed': String(key === state.view), dataset: { view: key },
    on: { click: () => { state.view = key; render(); } }
  }, v.label));

  const hours = $('#hours');
  for (let h = 0; h < 24; h++) {
    const label = `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
    hours.append(el('button', { type: 'button', class: 'hour', dataset: { h: String(h) }, 'aria-pressed': 'false',
      on: { click: () => { state.live = false; stop(); setHour(h); render(); } } }, label));
  }
  $('#clock-range').addEventListener('input', (e) => { state.live = false; stop(); state.hour = Number(e.target.value); render(); });
  $('#now').addEventListener('click', () => { stop(); state.live = true; syncNow(); render(); });
  $('#clock-range').value = String(state.hour);
  // While live, follow the real clock. Skip a tick if the visitor is in the middle of using a list or a form,
  // so the page is not redrawn under their fingers.
  setInterval(() => {
    if (!state.live || state.timer || document.hidden) return;
    const busy = document.activeElement?.closest?.('#tiles, #live-wait, #cc-form, .map-stage, #filters');
    const before = formatHour(state.hour);
    if (busy) return;
    syncNow();
    if (formatHour(state.hour) !== before) render();
  }, 20_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.live) { syncNow(); render(); } });
  $('#play').addEventListener('click', togglePlay);
  $('#near-me').addEventListener('click', () => locate(false));
  $('#clear-plan').addEventListener('click', () => { state.plan = []; store.set('roots-plan', []); setTrainDay(null); render(); });
}

function setFilter(f, sub = null) { state.filter = f; state.sub = sub; state.showAll = false; render(); }

// The finer row under the filters: with "All", shortcuts to museums, beaches, street food and the rest;
// inside a group, one chip per kind (Museums, Archaeology, Heritage…) so a traveller can narrow it down.
function renderSubFilters() {
  let row = $('#subfilters');
  if (!row) { row = el('div', { class: 'chips subfilters', id: 'subfilters', role: 'group', 'aria-label': 'Narrow down' }); $('#filters').after(row); }
  const count = (list) => list.reduce((m, p) => m.set(keyOf(p), (m.get(keyOf(p)) || 0) + 1), new Map());
  let keys;
  if (state.filter === 'all') {
    keys = [...count(state.places.filter((p) => p.kind))].sort((x, y) => Object.keys(KINDS).indexOf(x[0]) - Object.keys(KINDS).indexOf(y[0]));
  } else {
    keys = [...count(state.places.filter((p) => groupOf(p) === state.filter))].sort((x, y) => y[1] - x[1]);
    if (keys.length < 2) keys = [];
  }
  row.replaceChildren(...keys.map(([k, n]) => el('button', {
    type: 'button', class: 'chip chip--sm', 'aria-pressed': String(state.sub === k), dataset: { group: KINDS[k] ? KINDS[k].group : TYPES[k].group },
    on: { click: () => (state.sub === k ? setFilter(state.filter) : setFilter(state.filter === 'all' ? groupOfKey(k) : state.filter, k)) }
  }, icon(keyIcon(k)), `${keyLabel(k)} `, el('span', { class: 'n' }, n))));
  row.hidden = !keys.length;
}
// The group a sub-filter key belongs to among this city's places (a beach on a day trip sits under day trips).
const groupOfKey = (k) => { const p = state.places.find((x) => keyOf(x) === k); return p ? groupOf(p) : 'all'; };

// Festivals: mark the current season and show live status on the featured temples.
function markSeason() {
  const m = new Date().getMonth() + 1;
  for (const s of $$('.season')) {
    const now = s.dataset.months.split(',').map(Number).includes(m);
    s.classList.toggle('is-now', now);
    s.querySelector('.season-now').hidden = !now;
  }
}
function renderFeatured() {
  const t = nowInMadurai();
  for (const n of $$('[data-live]')) {
    const p = allPlaces.find((x) => x.id === n.dataset.live);
    if (!p) continue;
    const st = status(p, t.day, t.hour);
    n.className = `feature-live status--${st.state}`;
    n.textContent = st.text;
  }
}
function setHour(h) { state.hour = h; $('#clock-range').value = String(h); }
/** Set the clock to this minute in Madurai (IST), whatever time zone the visitor is in. */
function syncNow() { const n = nowInMadurai(); state.day = n.day; setHour(Math.round(n.hour * 60) / 60); }

function togglePlay() {
  if (state.timer) return stop();
  state.live = false;
  if (state.hour >= 23.75) setHour(0); else setHour(Math.floor(state.hour * 4) / 4);
  const btn = $('#play');
  btn.setAttribute('aria-pressed', 'true');
  btn.querySelector('use').setAttribute('href', `${spriteUrl()}#pause`);
  btn.querySelector('span').textContent = 'Pause';
  state.timer = setInterval(() => {
    if (state.hour >= 23.75) return stop();
    setHour(Math.round((state.hour + 0.25) * 4) / 4);
    render();
  }, prefersReducedMotion() ? 400 : 180);
}
function stop() {
  if (!state.timer) return;
  clearInterval(state.timer);
  state.timer = null;
  const btn = $('#play');
  btn.setAttribute('aria-pressed', 'false');
  btn.querySelector('use').setAttribute('href', `${spriteUrl()}#play`);
  btn.querySelector('span').textContent = 'Play the day';
}

/** Find the visitor. If they are in another Roots city, move the page there; otherwise sort by distance from them. */
// A short message right under the map buttons, where people are looking.
function mapStatus(text) {
  const n = $('#map-status');
  if (!n) return;
  n.textContent = text;
  n.hidden = !text;
}

function locate(quiet) {
  const notes = [$('#map-note'), $('#city-note')];
  const say = (t) => { for (const n of notes) n.textContent = t; if (!quiet) mapStatus(t); };
  if (!('geolocation' in navigator)) { if (!quiet) say('Location is not available in this browser.'); return; }
  if (!quiet) say('Finding you…');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      store.set('roots-me', { ...state.me, at: Date.now() });
      const near = nearestCity(regions, state.me);
      if (near && near.near && near.city.id !== city.id) {
        say(`You are in ${near.city.name}. Showing ${near.city.name}…`);
        goCity(near.city.id, 'here');
        return;
      }
      const km = distanceKm(state.me, FOCUS);
      say(near && !near.near
        ? `Roots does not cover where you are yet. The nearest Roots city is ${near.city.name}, ${formatKm(near.km)} away. Distances are shown from you.`
        : km > 30 ? `You're ${formatKm(km)} ${setup.fromLong.replace(/^from /, 'from ')}. Distances are shown from you.`
          : `Sorted by distance from you in ${city.name}. Your position stays on this device.`);
      render();
    },
    (err) => {
      if (quiet) return;
      const framed = window.self !== window.top;
      say(err && err.code === 1
        ? (framed ? 'This preview window does not allow location. Open the site in its own tab, or pick your city above.'
          : `Location is turned off for this site, so distances are ${setup.fromLong}. Allow location in the browser's address bar and press Near me again.`)
        : err && err.code === 3 ? 'Finding your location took too long. Press Near me to try again, or pick your city above.'
          : 'Your location could not be found. Press Near me to try again, or pick your city above.');
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
  );
}

/* ---------- Render ---------- */
const open = (p) => isOpen(p, state.day, state.hour);
const visible = (p) => (state.filter === 'all' || groupOf(p) === state.filter) && (!state.sub || keyOf(p) === state.sub);
const origin = () => state.me || FOCUS;

function render() {
  for (const b of $$('#hours .hour')) {
    const on = Number(b.dataset.h) === Math.floor(state.hour);
    if (b.getAttribute('aria-pressed') !== String(on)) {
      b.setAttribute('aria-pressed', String(on));
    }
  }
  const vis = state.places.filter(visible);
  const on = vis.filter(open);
  const opensLater = (p) => !open(p) && hoursFor(p, state.day).some(([o]) => o > state.hour);
  const later = vis.filter(opensLater);
  const off = vis.filter((p) => !open(p) && !opensLater(p));
  const firstOpen = (p) => (hoursFor(p, state.day).find(([o]) => o > state.hour) || [99])[0];
  later.sort((a, b) => firstOpen(a) - firstOpen(b));
  // Temples lead the list: the five featured temples first, then the other temples, then everything else.
  const FEATURED = setup.featured, HIGHLIGHT = setup.highlight;
  const rank = (p) => { const f = FEATURED.indexOf(p.id); if (f >= 0) return f; const h = HIGHLIGHT.indexOf(p.id); return h >= 0 ? 5 + h : p.trip ? 15 : p.type === 'temple' ? 10 : 20; };
  if (!state.me) for (const l of [on, off]) l.sort((a, b) => rank(a) - rank(b));
  if (state.me) { const d = (p) => distanceKm(state.me, p); on.sort((a, b) => d(a) - d(b)); off.sort((a, b) => d(a) - d(b)); }

  $('#time').textContent = formatHour(state.hour);
  $('#live-tag').hidden = !state.live;
  $('#now').setAttribute('aria-pressed', String(state.live));
  $('#count').textContent = t(`${on.length} of ${vis.length} open`, `${vis.length} இடங்களில் ${on.length} திறந்துள்ளன`);
  const m = state.moments.find((x) => state.hour >= x.s && state.hour < x.e);
  $('#moment').textContent = m ? m.t : '';
  $('#sky-text').classList.toggle('is-light', paintSky($('#sky'), $('#orb'), $('#stars'), state.hour));

  $$('#days button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.day) === state.day)));
  $$('#moments button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.hour) === state.hour)));
  $$('#filters button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === state.filter)));
  renderSubFilters();
  $$('#views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));

  const lists = { open: on, later, closed: off };
  $('#n-open').textContent = on.length; $('#n-later').textContent = later.length; $('#n-closed').textContent = off.length;
  $$('#status-tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === state.tab)));
  const list = lists[state.tab];
  const LIMIT = 12;
  const shown = state.showAll ? list : list.slice(0, LIMIT);
  const exploring = !$('#explore').classList.contains('menu-off');
  if (exploring) $('#tiles').replaceChildren(...shown.map((p) => card(p, state.tab === 'open')));
  $('#open-head').textContent = list.length
    ? { open: `${on.length} places open at ${formatHour(state.hour)}.`, later: 'Opening later today, soonest first.', closed: 'Closed for the rest of today.' }[state.tab]
    : { open: 'Everything here is resting at this hour.', later: 'Nothing else opens later today.', closed: 'Nothing is closed for the day.' }[state.tab];
  $('#sort-note').textContent = state.me && state.tab !== 'later' ? 'Nearest first.' : '';
  const more = $('#more');
  more.hidden = list.length <= LIMIT;
  more.textContent = state.showAll ? t('Show fewer', 'குறைக்கவும்') : t(`Show all ${list.length}`, `அனைத்தையும் காட்டு (${list.length})`);

  $('#mode-3d').setAttribute('aria-pressed', String(state.tilt));
  $('#mode-2d').setAttribute('aria-pressed', String(!state.tilt));
  if (exploring) {
    drawStage(vis);
    renderSpot();
    renderPlan();
  }
  liveWait.update();
}

// The map: a Leaflet street map on OpenStreetMap tiles by default, or real 3D (WebGL) when 3D is chosen.
// Each loads only when the map is near the screen. If neither can load, the drawn SVG plan stands in.
let map3d = null, map3dState = 'idle';
let street = null, streetState = 'idle';
function whenNear(fn) {
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '900px' });
    io.observe($('#map'));
  } else fn();
}
function drawStage(vis) {
  const flat = $('#map-svg');
  const opts = { places: vis, view: state.view, selected: state.selected, isOpen: open, me: state.me, onSelect: (id) => select(id, true) };
  if (state.tilt && map3dState === 'idle') {
    map3dState = 'waiting';
    whenNear(() => {
      map3dState = 'loading';
      import('./modules/map3d.js').then((m) => { map3d = m.createMap3d($('.map-stage'), flat); map3dState = 'ready'; render(); })
        .catch((err) => { console.warn('3D map not available, showing the street map instead.', err); map3dState = 'failed'; render(); });
    });
  }
  if (!state.tilt && streetState === 'idle') {
    streetState = 'waiting';
    whenNear(() => {
      streetState = 'loading';
      import('./modules/streetmap.js').then((m) => m.createStreetMap($('.map-stage'), () => {
        streetState = 'blocked';
        mapStatus('The street map could not load here: this window blocks map images from OpenStreetMap, or you are offline. Showing the drawn map instead; on the live site the street map loads.');
        render();
      })).then((s) => { street = s; if (streetState !== 'blocked') streetState = 'ready'; render(); })
        .catch((err) => { console.warn('Street map not available, showing the drawn map instead.', err); streetState = 'failed'; render(); });
    });
  }
  const use3d = state.tilt && map3dState === 'ready';
  const useStreet = !use3d && streetState === 'ready' && street && (!state.tilt || map3dState === 'failed');
  map3d?.show(use3d);
  street?.show(useStreet);
  flat.toggleAttribute('hidden', use3d || useStreet);
  $('#map').classList.toggle('is-webgl', use3d);
  $('#map').classList.toggle('is-street', useStreet);
  if (use3d) map3d.update({ ...opts, hour: state.hour });
  else if (useStreet) street.update(opts);
  else drawMap(flat, { ...opts, tilt: false });
}

function select(id, fromMap) {
  state.selected = id;
  render();
  if (fromMap) $(`.ptile[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

const ASSET = (path) => new URL(`../../${path}`, import.meta.url).href;

const BOARDS = ['maroon', 'teal', 'indigo', 'ochre'];
function boardColour(p) {
  if (p.board) return p.board;
  if (p.type === 'stay') return 'green';
  if (groupOf(p) === 'market') return 'street';
  let h = 0; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BOARDS[h % BOARDS.length];
}

function thumb(p, cls = 'thumb', width = 480) {
  const node = el('span', { class: cls, dataset: { group: groupOf(p) } }, icon(p.type));
  const src = imageSrc(p, width);
  if (!src && ['eat', 'stay', 'market'].includes(groupOf(p))) {
    node.replaceChildren(el('span', { class: `board board--${boardColour(p)}`, role: 'img', 'aria-label': `${p.name} signboard; photo coming from the host` },
      el('span', { class: 'board-name' }, p.name.replace(/\s*\(.*\)$/, '')),
      el('span', { class: 'board-sub' }, `${p.since ? `Since ${p.since} · ` : ''}${p.area}`),
      el('span', { class: 'board-note' }, 'Photo coming from the host')));
  }
  if (src) {
    const img = el('img', { src: ASSET(src), alt: p.image.alt, loading: 'lazy', decoding: 'async', width: 480, height: 360 });
    img.addEventListener('error', () => img.remove(), { once: true });
    node.append(img);
  }
  return node;
}

function card(p, isOn) {
  const st = status(p, state.day, state.hour);
  const saved = state.plan.includes(p.id);
  const selected = p.id === state.selected;
  const dist = distanceNote(p, '', setup.from);
  return el('li', {
    class: `ptile${isOn ? '' : ' is-closed'}${selected ? ' is-selected' : ''}`,
    dataset: { id: p.id, group: groupOf(p) }, tabindex: '0', 'aria-label': `${p.name}, ${st.text}`,
    on: {
      click: () => select(p.id, false),
      keydown: (e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(p.id, false); } }
    }
  },
  el('div', { class: 'ptile-media' },
    thumb(p, 'thumb'),
    el('span', { class: `ptile-status status-chip--${st.state}` }, st.text),
    el('button', {
      class: 'save', type: 'button', 'aria-pressed': String(saved), 'aria-label': `${saved ? 'Remove' : 'Add'} ${p.name} ${saved ? 'from' : 'to'} my day`,
      on: { click: (e) => { e.stopPropagation(); togglePlan(p.id); } }
    }, icon('star'))),
  el('div', { class: 'ptile-body' },
    el('h4', { class: 'ptile-name' }, el('a', { href: PLACE_URL(p.id), on: { click: (e) => e.stopPropagation() } }, p.name)),
    el('p', { class: 'ptile-meta' }, icon(keyIcon(keyOf(p))), `${labelOf(p)}${dist ? ` · ${dist}` : ''}`,
      p.diet ? el('span', { class: `badge badge--${p.diet}` }, p.diet === 'veg' ? 'Veg' : 'Non-veg') : null),
    railLine(p, 'ptile-rail'),
    closedPill(p, 'ptile-closed'),
    el('div', { class: 'ptile-actions' },
      el('a', { class: 'iconbtn', href: directionsUrl(p), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Go · Directions to ${p.name}`, on: { click: (e) => e.stopPropagation() } }, icon('route'), 'Go'),
      el('a', { class: 'iconbtn', href: PLACE_URL(p.id) + '#bus', 'aria-label': `Bus · Routes to ${p.name}`, on: { click: (e) => e.stopPropagation() } }, icon('bus'), 'Bus'),
      el('a', { class: 'iconbtn', href: PLACE_URL(p.id), on: { click: (e) => e.stopPropagation() } }, 'Details', icon('arrow'))))
  );
}

function renderSpot() {
  const p = state.places.find((x) => x.id === state.selected);
  const spot = $('#spot');
  if (!p) { spot.replaceChildren(); return; }
  const st = status(p, state.day, state.hour);
  spot.dataset.group = groupOf(p);
  spot.replaceChildren(...[
    thumb(p, 'tile', 480),
    el('b', {}, p.name),
    el('span', { class: `status status--${st.state}` }, st.text),
    el('span', { class: 'note' }, p.area, distanceNote(p, ' · ', setup.fromLong)),
    closedPill(p, 'closed-pill'),
    railLine(p, 'note spot-rail', true),
    el('div', { class: 'spot-actions' },
      el('a', { class: 'btn', href: directionsUrl(p), target: '_blank', rel: 'noopener noreferrer' }, icon('route'), 'Directions'),
      el('a', { class: 'btn btn--ghost', href: busUrl(p), target: '_blank', rel: 'noopener noreferrer' }, icon('bus'), 'Bus route'),
      el('a', { class: 'btn btn--ghost', href: PLACE_URL(p.id) }, 'Story & hours', icon('arrow')))
  ].filter(Boolean));
}

/** "Closed Fridays", filled in when today is the closed day. */
function closedPill(p, cls) {
  const label = closedLabel(p);
  if (!label) return null;
  const today = closedDays(p).includes(state.day);
  return el('span', { class: `${cls}${today ? ' is-today' : ''}` }, today ? `${label} · today` : label);
}

/** Nearest Chennai station (or the place's own train note). */
function railLine(p, cls, long = false) {
  const r = railFor(p);
  if (!r || (!long && /^No /.test(r.note || ''))) return null; // tiles name a station; "No station close" belongs in the panel
  return el('span', { class: cls, title: r.long }, icon('train'), long ? `By train: ${r.long}` : r.short);
}

function distanceNote(p, sep, label) {
  const km = distanceKm(origin(), p);
  if (!state.me && km < 0.05) return '';
  return `${sep}${formatKm(km)} ${state.me ? 'from you' : label}`;
}

function togglePlan(id) {
  state.plan = state.plan.includes(id) ? state.plan.filter((x) => x !== id) : [...state.plan, id];
  store.set('roots-plan', state.plan);
  setTrainDay(null);
  render();
}

const trainDays = () => TRAIN_DAYS[city.id] || [];
const stopsOf = (td) => td.steps.filter((x) => x.id).map((x) => x.id);
function setTrainDay(id) { state.trainDay = id; store.set('roots-trainday', id); }
/** The ready-made train day the plan still matches, if any. */
function activeTrainDay() {
  const td = trainDays().find((x) => x.id === state.trainDay);
  if (!td) return null;
  const ids = stopsOf(td);
  return ids.length === state.plan.length && ids.every((id) => state.plan.includes(id)) ? td : null;
}
function renderTrainDays() {
  const list = trainDays();
  $('#traindays').hidden = !list.length;
  const active = activeTrainDay();
  $('#traindays-list').replaceChildren(...list.map((td) => el('button', {
    type: 'button', class: 'trainday', 'aria-pressed': String(active === td),
    on: { click: () => {
      if (activeTrainDay() === td) { state.plan = []; setTrainDay(null); }
      else { state.plan = stopsOf(td); setTrainDay(td.id); }
      store.set('roots-plan', state.plan);
      render();
      $('#plan-title').scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } }
  }, el('b', {}, td.name), el('small', {}, td.avoid ? `${td.sub} · not on ${td.avoid.map((d) => DAYS_SHORT[d]).join(', ')}` : td.sub))));
}

function renderPlan() {
  renderTrainDays();
  const td = activeTrainDay();
  if (td) { renderTrainPlan(td); return; }
  const items = state.plan.map((id) => state.places.find((p) => p.id === id)).filter(Boolean);
  const first = (p) => { const h = hoursFor(p, state.day); return is24h(h) ? -1 : h.length ? h[0][0] : 99; };
  items.sort((a, b) => first(a) - first(b));
  $('#plan-list').replaceChildren(...items.map((p) => {
    const h = hoursFor(p, state.day);
    const when = is24h(h) ? (p.type === 'stay' ? 'Base' : '24 h') : h.length ? formatHour(h[0][0]) : 'Closed';
    return el('li', { dataset: { group: groupOf(p) } }, el('span', { class: 'pt' }, when), icon(p.type), el('a', { href: PLACE_URL(p.id) }, p.name));
  }));
  $('#plan-empty').hidden = items.length > 0;
  $('#clear-plan').hidden = items.length === 0;
}

/** Train for rail legs, bus for bus legs, the route mark for walking and autos. */
const legIcon = (t) => /^(Walk|Auto|Temple van)/.test(t) ? 'route' : /train|MRTS|Metro|line /i.test(t) ? 'train' : /bus/i.test(t) ? 'bus' : 'route';

/** A train day in order: stops with their times, and the train or walking legs between them. */
function renderTrainPlan(td) {
  const rows = [];
  if (td.avoid?.includes(state.day)) rows.push(el('li', { class: 'plan-warn' }, `Not today: ${td.avoidNote || `${td.name} is not possible on ${DAYS[state.day]}s`}. Move the clock to another day.`));
  for (const step of td.steps) {
    if (step.leg) { rows.push(el('li', { class: 'plan-leg' }, icon(legIcon(step.leg)), el('span', {}, step.leg))); continue; }
    const p = state.places.find((x) => x.id === step.id);
    if (!p) continue;
    const shut = !hoursFor(p, state.day).length;
    rows.push(el('li', { dataset: { group: groupOf(p) } }, el('span', { class: 'pt' }, step.at), icon(p.type),
      el('span', { class: 'plan-stop' }, el('a', { href: PLACE_URL(p.id) }, p.short || p.name),
        el('small', {}, shut ? `Closed on ${DAYS[state.day]}s` : step.note))));
  }
  $('#plan-list').replaceChildren(...rows);
  $('#plan-empty').hidden = true;
  $('#clear-plan').hidden = false;
}

/** Images that failed before this module loaded (CSP forbids inline onerror). */
function fixBrokenImages(root) {
  for (const img of root.querySelectorAll('img')) {
    const drop = () => img.remove();
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) drop();
    else img.addEventListener('error', drop, { once: true });
  }
}
