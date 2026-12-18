// Tourism Department dashboard. Coverage numbers are real (built from Roots data). Demand is an
// illustrative sample plus any requests sent from this browser on the Find your roots page.
import { el, svg, $, t, store } from './modules/dom.js';
import { estimate, split, money } from './modules/cost.js';
import { savedRequests } from './modules/journey.js';

const COV_URL = new URL('../../data/coverage.json', import.meta.url);
const EXT_URL = new URL('../../data/extend.json', import.meta.url);
const EXT_KEY = 'roots-extensions';
// Illustrative sample of Stay longer choices: [anchor, language, extra days, people], weighted toward
// the big pilgrim towns and the states their visitors come from. Not real data.
const SAMPLE_EXT = [['tirupati', 'te', 34], ['madurai', 'hi', 22], ['rameswaram', 'hi', 26], ['rameswaram', 'te', 14], ['madurai', 'kn', 12],
  ['tiruvannamalai', 'te', 16], ['tiruvannamalai', 'kn', 10], ['velankanni', 'ml', 14], ['palani', 'ml', 12], ['palani', 'kn', 8],
  ['kanyakumari', 'hi', 18], ['kanyakumari', 'ml', 9], ['kanchipuram', 'te', 9], ['srirangam', 'kn', 6], ['sabarimala', 'te', 11],
  ['sabarimala', 'kn', 9], ['ooty', 'kn', 15], ['kodaikanal', 'ml', 8], ['chennai', 'en', 12], ['madurai', 'en', 7], ['kumbakonam', 'en', 6],
  ['coimbatore', 'en', 4], ['tiruchendur', 'ta', 7], ['madurai', 'ta', 6]];
const ORIGIN = { hi: 'North India (Hindi)', te: 'Andhra Pradesh and Telangana (Telugu)', kn: 'Karnataka (Kannada)', ml: 'Kerala (Malayalam)', ta: 'Tamil Nadu (Tamil)', en: 'Abroad or English-speaking' };
let extNames = {};

// Illustrative sample: weights loosely follow where Tamil emigration came from (the deep south,
// the Kaveri delta and Chettinad), not real request counts.
const SAMPLE_DISTRICTS = { madurai: 14, thanjavur: 11, tirunelveli: 10, ramanathapuram: 9, sivaganga: 9, pudukkottai: 8, thoothukudi: 7,
  tiruchirappalli: 7, nagapattinam: 6, tiruvarur: 6, kanniyakumari: 6, virudhunagar: 5, dindigul: 4, chennai: 4, cuddalore: 4, coimbatore: 3,
  tenkasi: 3, mayiladuthurai: 3, salem: 2, theni: 2, karur: 2, viluppuram: 2, erode: 1, vellore: 1, ariyalur: 1, perambalur: 1, kancheepuram: 1 };
const SAMPLE_COUNTRIES = [['Singapore', 22], ['Malaysia', 20], ['UAE', 12], ['USA', 11], ['UK', 9], ['Canada', 8], ['Sri Lanka', 6], ['Australia', 5], ['Mauritius', 4], ['South Africa', 3]];

let cov = [];
const byId = (id) => cov.find((d) => d.id === id);

function requests(withSample) {
  const mine = savedRequests().map((r) => ({ ...r, mine: true }));
  if (!withSample) return mine;
  const sample = [];
  let c = 0;
  const countries = SAMPLE_COUNTRIES.flatMap(([n, w]) => Array(w).fill(n));
  for (const [id, n] of Object.entries(SAMPLE_DISTRICTS)) for (let i = 0; i < n; i++, c++)
    sample.push({ district: id, from: countries[(c * 7) % countries.length], days: 4 + (c % 9), people: 2 + (c % 4), kids: c % 2 === 0 });
  return [...sample, ...mine];
}

function country(from) {
  const s = (from || '').toLowerCase();
  const known = [['Singapore', /singapore/], ['Malaysia', /malaysia|kuala|penang/], ['UAE', /uae|emirates|dubai|abu dhabi|sharjah/], ['USA', /\busa?\b|united states|america/],
    ['UK', /\buk\b|united kingdom|england|london|britain/], ['Canada', /canada|toronto/], ['Sri Lanka', /sri lanka|colombo|jaffna/], ['Australia', /australia|sydney|melbourne/],
    ['Mauritius', /mauritius/], ['South Africa', /south africa|durban/], ['India', /india|chennai|bengaluru|mumbai|delhi/]];
  const k = known.find(([, re]) => re.test(s));
  return k ? k[0] : (from ? from.trim() : 'Not given');
}

function bars(list, node) {
  const max = Math.max(1, ...list.map((x) => x.n));
  node.replaceChildren(...list.map((x) => el('li', { class: x.mine ? 'is-mine' : null },
    el('span', { class: 'dept-bar-l' }, x.label, x.mine ? el('small', {}, t(` · ${x.mine} from this browser`, ` · இந்த உலாவியிலிருந்து ${x.mine}`)) : ''),
    el('span', { class: 'dept-bar' }, el('span', { style: { width: `${(x.n / max) * 100}%` } })),
    el('b', {}, String(x.n)))));
}

function map(counts, mineCounts) {
  // Equirectangular box round Tamil Nadu; cos(11°) keeps the shape honest.
  const W = 360, H = 400, lng0 = 76.1, lng1 = 80.5, lat0 = 8.0, lat1 = 13.6;
  const sx = W / (lng1 - lng0), sy = H / (lat1 - lat0);
  const s = Math.min(sx * 0.98, sy);
  const x = (lng) => 10 + (lng - lng0) * s * 0.98, y = (lat) => 10 + (lat1 - lat) * s;
  const max = Math.max(1, ...Object.values(counts));
  const root = svg('svg', { viewBox: `0 0 ${(lng1 - lng0) * s + 20} ${(lat1 - lat0) * s + 20}`, role: 'img',
    'aria-label': t('Map of homecoming requests by district', 'மாவட்ட வாரியான ஊர்வருகைக் கோரிக்கைகள் வரைபடம்') });
  const placed = [];
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => id);
  for (const d of [...cov].sort((a, b) => (counts[a.id] || 0) - (counts[b.id] || 0))) {
    const n = counts[d.id] || 0;
    const r = n ? 4 + Math.sqrt(n / max) * 20 : 3;
    const g = svg('g', { class: `dept-pt${n && !d.nanbars ? ' is-gap' : ''}${mineCounts[d.id] ? ' is-mine' : ''}${n ? '' : ' is-zero'}` },
      svg('title', {}, `${d.name}: ${n} ${t('requests', 'கோரிக்கைகள்')}${d.nanbars ? '' : t(' · no Ooru Nanbar yet', ' · ஊர் நண்பர் இல்லை')}`),
      svg('circle', { cx: x(d.lng).toFixed(1), cy: y(d.lat).toFixed(1), r: r.toFixed(1) }));
    // Labels go right of the circle, or left on the east half so long names are not cut off;
    // if that spot is taken, try the other side, then step down.
    if (top.includes(d.id) || mineCounts[d.id]) {
      const wide = d.name.length * 9, cx = x(d.lng);
      const box = (left, ly) => left ? { x0: cx - r - 3 - wide, x1: cx - r - 3, y: ly, left } : { x0: cx + r + 3, x1: cx + r + 3 + wide, y: ly, left };
      const hit = (q) => placed.some((p) => q.x0 < p.x1 && q.x1 > p.x0 && Math.abs(q.y - p.y) < 18);
      const pref = cx > W / 2;
      let q = box(pref, y(d.lat) + 5);
      if (hit(q)) q = box(!pref, q.y);
      while (hit(q)) q = box(q.left, q.y + 18);
      placed.push(q);
      g.append(svg('text', { x: (q.left ? q.x1 : q.x0).toFixed(1), y: q.y.toFixed(1), 'text-anchor': q.left ? 'end' : 'start' }, d.name));
    }
    root.append(g);
  }
  $('#dept-map').replaceChildren(root);
}

function render() {
  const reqs = requests($('#dept-sample').checked);
  const mine = reqs.filter((r) => r.mine);
  $('#dept-mine').textContent = mine.length
    ? t(`${mine.length} request${mine.length === 1 ? '' : 's'} from this browser, latest ${mine[0].id || ''} to ${mine[0].village}, ${byId(mine[0].district)?.name || ''}.`,
      `இந்த உலாவியிலிருந்து ${mine.length} கோரிக்கை(கள்).`)
    : t('No requests from this browser yet: send one on Find your roots and it appears here.', 'இந்த உலாவியிலிருந்து இன்னும் கோரிக்கை இல்லை.');

  const counts = {}, mineCounts = {}, from = {}, fromMine = {};
  for (const r of reqs) {
    counts[r.district] = (counts[r.district] || 0) + 1;
    const c = country(r.from);
    from[c] = (from[c] || 0) + 1;
    if (r.mine) { mineCounts[r.district] = (mineCounts[r.district] || 0) + 1; fromMine[c] = (fromMine[c] || 0) + 1; }
  }
  map(counts, mineCounts);
  bars(Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, n]) => ({ label: byId(id)?.name || id, n, mine: mineCounts[id] })), $('#dept-districts'));
  bars(Object.entries(from).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([label, n]) => ({ label, n, mine: fromMine[label] })), $('#dept-countries'));

  const gaps = Object.entries(counts).filter(([id]) => byId(id) && !byId(id).nanbars).sort((a, b) => b[1] - a[1]);
  $('#dept-gaps').replaceChildren(...(gaps.length ? gaps.slice(0, 8).map(([id, n]) => {
    const d = byId(id);
    return el('li', { class: mineCounts[id] ? 'is-mine' : null },
      el('b', {}, d.name, ' ', el('span', { lang: 'ta' }, d.ta)),
      el('span', {}, t(`${n} request${n === 1 ? '' : 's'} waiting · ${d.villages.toLocaleString('en-IN')} villages`, `${n} கோரிக்கைகள் · ${d.villages.toLocaleString('en-IN')} ஊர்கள்`)),
      el('a', { class: 'btn btn--sm btn--ghost', href: new URL(`../../join.html?type=ooru-nanbar&district=${id}`, import.meta.url).href }, t('Recruitment form', 'சேர்க்கைப் படிவம்')));
  }) : [el('li', {}, t('Every requested district has an Ooru Nanbar.', 'கோரிக்கை உள்ள எல்லா மாவட்டங்களிலும் ஊர் நண்பர் உள்ளார்.'))]));

  let local = 0, gov = 0, total = 0, nanbarPay = 0;
  for (const r of reqs) {
    const e = estimate({ days: r.days, people: r.people, tier: 'comfortable', kids: r.kids });
    const sp = split(e);
    total += e.total; local += sp[0].amt; gov += sp[1].amt;
    nanbarPay += e.lines.find((l) => l.k === 'nanbar').amt;
  }
  const crore = (v) => (v >= 1e7 ? `₹${(v / 1e7).toFixed(2)} crore` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)} lakh` : money(v));
  const tile = (n, en, ta) => el('li', {}, el('b', {}, n), el('span', {}, t(en, ta)));
  renderExt($('#dept-sample').checked, crore, tile);
  $('#dept-money').replaceChildren(
    tile(String(reqs.length), 'homecoming trips', 'ஊர்வருகைப் பயணங்கள்'),
    tile(crore(total), 'spent in Tamil Nadu', 'தமிழ்நாட்டில் செலவு'),
    tile(crore(local), `to local people (${total ? Math.round((local / total) * 100) : 0}%)`, 'உள்ளூர் மக்களுக்கு'),
    tile(crore(nanbarPay), 'earned by Ooru Nanbars', 'ஊர் நண்பர்கள் வருமானம்'),
    tile(crore(gov), 'to government: GST and tickets', 'அரசுக்கு: ஜிஎஸ்டி, நுழைவுச் சீட்டுகள்'));

  const thin = [...cov].sort((a, b) => (a.places + a.guide) - (b.places + b.guide));
  $('#dept-cov tbody').replaceChildren(...thin.map((d) => el('tr', { class: d.places + d.guide < 12 ? 'is-thin' : null },
    el('th', { scope: 'row' }, el('a', { href: new URL(`../../districts.html#${d.id}`, import.meta.url).href }, d.name), ' ', el('span', { lang: 'ta' }, d.ta)),
    el('td', {}, d.villages.toLocaleString('en-IN')), el('td', {}, String(d.places)), el('td', {}, String(d.guide)),
    el('td', {}, String(d.festivals)), el('td', {}, d.nanbars ? String(d.nanbars) : '–'))));
}

function renderExt(withSample, crore, tile) {
  const mine = (store.get(EXT_KEY, []) || []).map((x) => ({ anchor: x.anchor, lang: x.lang, added: x.added, spend: x.spend, mine: true }));
  // Sample rows: each count is that many visitor groups adding one or two days, about ₹14,000 a day locally.
  const sample = withSample ? SAMPLE_EXT.flatMap(([anchor, lang, n]) => Array.from({ length: n }, (_, i) => ({ anchor, lang, added: 1 + (i % 3 === 0), spend: 14000 * (1 + (i % 3 === 0)) }))) : [];
  const rows = [...sample, ...mine];
  const nights = rows.reduce((s, r) => s + r.added, 0);
  const spend = rows.reduce((s, r) => s + r.spend, 0);
  $('#dept-ext-mine').textContent = mine.length
    ? t(`${mine.length} plan${mine.length === 1 ? '' : 's'} saved on this browser: ${mine.reduce((s, r) => s + r.added, 0)} extra day(s).`, `இந்த உலாவியில் ${mine.length} திட்டம்(கள்).`)
    : t('No Stay longer plans saved on this browser yet: tick extra days on Stay longer and press Save.', 'இந்த உலாவியில் இன்னும் திட்டம் இல்லை.');
  $('#dept-ext-tiles').replaceChildren(
    tile(String(rows.length), 'visitor groups chose to stay longer', 'கூடுதலாகத் தங்கத் தேர்ந்த குழுக்கள்'),
    tile(String(nights), 'extra days in Tamil Nadu', 'கூடுதல் நாட்கள்'),
    tile(rows.length ? (nights / rows.length).toFixed(1) : '0', 'extra days per group', 'குழுவுக்குக் கூடுதல் நாட்கள்'),
    tile(crore(spend), 'extra local spend', 'கூடுதல் உள்ளூர்ச் செலவு'));
  const count = (key, label) => {
    const n = {}, m = {};
    for (const r of rows) { const k = r[key]; n[k] = (n[k] || 0) + r.added; if (r.mine) m[k] = (m[k] || 0) + r.added; }
    return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ label: label(k), n: v, mine: m[k] }));
  };
  bars(count('anchor', (k) => extNames[k] || k), $('#dept-ext-anchors'));
  bars(count('lang', (k) => ORIGIN[k] || k), $('#dept-ext-origin'));
}

Promise.all([fetch(COV_URL).then((r) => r.json()), fetch(EXT_URL).then((r) => r.json()).catch(() => ({ anchors: [] }))]).then(([c, e]) => {
  for (const a of e.anchors) extNames[a.id] = a.name.split(' · ')[0];
  cov = c.districts;
  render();
  $('#dept-sample').addEventListener('change', render);
}).catch((err) => { console.error(err); $('#dept-mine').textContent = 'The dashboard data could not load. Please refresh.'; });

// This what-if calculation never feeds visit counts or live district metrics.
function showScenario() {
  const fields = [...document.querySelectorAll('#day-impact input')];
  const result = $('#impact-result');
  if (fields.some(field=>!field.validity.valid)) {
    result.textContent=t('Enter valid amounts and a percentage from 0 to 100.','சரியான தொகையும் 0 முதல் 100 வரை சதவீதமும் எழுதவும்.');
    return;
  }
  const [visitors,rate,spend]=fields.map(field=>field.valueAsNumber);
  const additional=Math.round(visitors*rate/100);
  result.textContent=additional.toLocaleString('en-IN')+t(' extra visitor-days · ',' கூடுதல் பயண நாட்கள் · ')+'₹'+(additional*spend).toLocaleString('en-IN')+t(' potential spending',' சாத்தியமான செலவு');
}
$('#day-impact').addEventListener('input',showScenario);
showScenario();
