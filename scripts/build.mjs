#!/usr/bin/env node
// Static site build: src/ + public/ -> dist/
//  - one crawlable HTML page per place with JSON-LD, Open Graph and canonical URLs
//  - home page with server-rendered directory and postcards (works without JS)
//  - sitemap.xml, robots.txt, security headers for Netlify / Cloudflare Pages / Vercel
//  - .preview/ variant for single-page hosts (Claude artifact preview); never deployed
// Requires Node 22+ and the locked build dependencies.
import { driverCard,pack } from './visitor-tools.mjs';
import { transform } from 'esbuild';

import { readFile, writeFile, mkdir, rm, cp, readdir, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './validate.mjs';
import { TYPES, GROUPS, KINDS, labelOf, commonsImage, commonsPage, directionsUrl, busUrl, osmUrl, imageSrc } from '../src/assets/js/modules/catalog.js';
import { DAYS, hoursFor, is24h, formatHour, closedLabel, closedDays } from '../src/assets/js/modules/hours.js';
import { planFor, niceStop, MAIN_STANDS } from '../src/assets/js/modules/bus.js';
import { EMERGENCY, HOSPITALS, nearestHospitals, SEARCHES, PHARMACY_TIP, mapSearch, hospitalSearch } from '../src/assets/js/modules/health.js';
import { railFor } from '../src/assets/js/modules/rail.js';
import { MEENAKSHI, distanceKm, formatKm, nearest, nearestStand, projector, RINGS, VAIGAI } from '../src/assets/js/modules/geo.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');
const config = JSON.parse(await readFile(join(ROOT, 'site.config.json'), 'utf8'));
const SITE = (process.env.SITE_URL || config.siteUrl).replace(/\/$/, '');
// Hosts that serve the site from a sub-folder (GitHub Pages) set BASE_PATH, e.g. /roots-of-tamil-nadu
const BASE_PATH = (process.env.BASE_PATH || '').replace(/\/$/, '');
const FORMS = process.env.FORMS_BACKEND ?? config.formsBackend ?? '';
const data = JSON.parse(await readFile(join(SRC, 'data/places.json'), 'utf8'));
const bus = JSON.parse(await readFile(join(SRC, 'data/bus.json'), 'utf8'));
const festivals = JSON.parse(await readFile(join(SRC, 'data/festivals.json'), 'utf8'));
const cityHome = JSON.parse(await readFile(join(SRC, 'data/cityhome.json'), 'utf8')).cities;
const guide = JSON.parse(await readFile(join(SRC, 'data/guide.json'), 'utf8'));
const districtData = JSON.parse(await readFile(join(SRC, 'data/districts.json'), 'utf8'));
const districtGuide = JSON.parse(await readFile(join(SRC, 'data/districtguide.json'), 'utf8'));
const credits = existsSync(join(SRC, 'data/credits.json')) ? JSON.parse(await readFile(join(SRC, 'data/credits.json'), 'utf8')) : {};
// The home page (clock, map, lists) is Madurai's. Places in other cities carry a `city` and get their own pages.
const allPlaces = data.places;
const places = allPlaces.filter((p) => !p.city);
const cities = data.cities || [];
const cityOf = (p) => cities.find((c) => c.id === p.city);
const cityName = (p) => cityOf(p)?.name || 'Madurai';
const sameCity = (p) => allPlaces.filter((o) => (o.city || '') === (p.city || ''));
import { destinations } from './destinations.mjs';
import { guidePath, travelPage } from './travel-pages.mjs';
const guidePages = [null, ...destinations];
const guideLinks = (predicate, base='') => destinations.filter(predicate).map(g =>
  `<a href="${base}${guidePath(g)}">${esc(g.name)} travel guide · ${g.duration} →</a>`).join(' · ');

/* ---------- helpers ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// JSON inside <script type="application/ld+json">: neutralise "</script>" and HTML-significant chars.
const jsonld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')}</script>`;
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in vars)) throw new Error(`Template variable {{${k}}} missing`);
  return vars[k];
});
const iconSvg = (base, id, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="${base}assets/img/icons.svg#${id}"/></svg>`;
const groupOf = (p) => (p.trip ? 'trips' : TYPES[p.type].group);
const hhmm = (x) => { x = ((x % 24) + 24) % 24; const h = Math.floor(x); const m = Math.round((x - h) * 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; };
const placeUrl = (p) => `${SITE}/places/${p.id}.html`;
const absImage = (p) => p.image.local ? `${SITE}/${p.image.local}` : commonsImage(p.image.file, 1600);
const isCommons = (img) => !img.local || credits[img.file];
const hero = { file: 'Temple atop the Dindigul Fort.jpg', alt: 'Stone temple at the summit of Dindigul Rock Fort' };

function imageCredit(file) {
  const c = credits[file];
  const who = c ? `${esc(c.artist)}, ${esc(c.license)}` : 'Wikimedia Commons';
  return `Photo: <a href="${esc(commonsPage(file))}" rel="noopener noreferrer" target="_blank">${who}</a>`;
}

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "media-src 'self' blob:",
  "img-src 'self' data: https://tile.openstreetmap.org",
  "font-src 'self'",
  "connect-src 'self' https://rlyjyditckruurnqhnwo.supabase.co wss://rlyjyditckruurnqhnwo.supabase.co",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests'
].join('; ');

function head({ geoName = 'Tamil Nadu', title, description, path, base, image, imageAlt, type = 'website', extra = '' }) {
  const url = `${SITE}${path}`;
  const og = image || `${SITE}/assets/img/brand/og-image.png`;
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<link rel="alternate" hreflang="en-IN" href="${esc(url)}">
<meta name="robots" content="${['/demo.html','/dept.html','/table.html'].includes(path) ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}">
<meta name="theme-color" content="#2A1416">
<meta name="color-scheme" content="light dark">
<meta property="og:site_name" content="${esc(config.name)}">
<meta property="og:locale" content="en_IN">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:alt" content="${esc(imageAlt || config.name)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="geo.region" content="IN-TN">
<meta name="geo.placename" content="${esc(geoName)}">
<link rel="icon" href="${base}assets/img/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${base}assets/img/brand/icon-192.png" sizes="192x192" type="image/png">
<link rel="apple-touch-icon" href="${base}assets/img/brand/icon-192.png">
<link rel="manifest" href="${base}manifest.webmanifest">
<link rel="preload" href="${base}assets/fonts/hind-madurai-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}assets/fonts/bodoni-moda-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}assets/fonts/noto-serif-tamil-tamil-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}assets/css/main.css">
<link rel="stylesheet" href="${base}assets/css/heritage.css">
${extra}`;
}

// The menu: "Find my roots" on its own, then three groups. Each link is [href, English, Tamil, English hint, Tamil hint].
const NAV_GROUPS = [
  ['Explore', 'சுற்றிப் பார்க்க', [
    ['guides.html', 'Travel guides', 'பயண வழிகாட்டிகள்', 'One and two day itineraries', 'ஒன்று அல்லது இரண்டு நாள் பயணம்'],
    ['guides.html#visitor-tools','Visitor tools','பயணி உதவி','Tamil phrases, etiquette and offline packs','தமிழ் சொற்றொடர்கள், வழக்கங்கள், இணையமில்லா வழிகாட்டிகள்'],
    ['index.html#first-visit', 'First visit', 'முதல் பயணம்', 'International visitor guide', 'வெளிநாட்டுப் பயணிகளுக்கு'],
    ['districts.html', 'Districts', 'மாவட்டங்கள்', 'Explore all 38 districts', '38 மாவட்டங்கள்'],
    ['index.html#explore', 'Map', 'வரைபடம்', "What's open, and exactly where", 'திறந்திருக்கும் இடங்கள்'],
    ['index.html#nearby', 'Nearby outings', 'அருகில்', 'Fit a visit into your free time', 'நேரத்திற்கேற்ற இடங்கள்'],
    ['index.html#clock', '24 hours', '24 மணி நேரம்', 'What to do at any hour', 'நேரத்திற்கேற்ற இடங்கள்']]],
  ['Plan a trip', 'பயணம்', [
    ['aatruppadai.html', 'Travel companion', 'ஆற்றுப்படை', 'Ask Aatruppadai', 'பயண ஆலோசனை'],
    ['packages.html', 'Trip packages', 'பயணத் தொகுப்புகள்', '1 to 7 days, estimated prices', 'ஒருவருக்கான கட்டணம், 1 முதல் 7 நாட்கள்'],
    ['extend.html#ttdc-tours', 'Official TTDC tours', 'அரசுச் சுற்றுலாக்கள் (TTDC)', 'Government tours, booked on ttdcbooking.com', 'அரசுச் சுற்றுலாவை முன்பதிவு செய்யுங்கள்'],
    ['extend.html', 'One more day', 'இன்னும் ஒரு நாள்', 'Compare time and group costs', 'கோயிலுக்கு அருகே இன்னொரு நாள்'],
    ['index.html#cabs', 'Cabs', 'வாடகை வண்டி', 'Fair fares and trusted drivers', 'வண்டிகளும் கட்டணங்களும்'],
    ['health.html', 'Health &amp; safety', 'உடல்நலம் &amp; பாதுகாப்பு', 'Hospitals and emergency numbers', 'மருத்துவமனைகள், அவசர எண்கள்']]],
  ['Experiences', 'அனுபவங்கள்', [
    ['experiences.html', 'Local experiences', 'உள்ளூர் அனுபவங்கள்', 'Workshops, cooking and village visits', 'கைவினை, சமையல், கிராமம்'],
    ['index.html#experiences', 'Local highlights', 'சிறப்புகள்', 'Heritage, crafts and nature', 'மரபு, கைவினை, இயற்கை'],
    ['index.html#festivals', 'Festivals', 'திருவிழாக்கள்', 'In every season', 'ஒவ்வொரு பருவத்திலும்'],
    ['roots.html#heritage-service', 'Family homecoming', 'குடும்ப ஊர் ஆய்வு', 'Village research and assisted visits', 'ஊர் அறிக்கை மற்றும் பயணம்'],
    ['nanbar.html', 'Ooru Nanbar', 'ஊர் நண்பர்', 'A local friend in your village', 'உங்கள் ஊரில் ஒரு நண்பர்']]]
];
const PARTNERS = [['join.html', 'List your place', 'இடத்தைச் சேர்க்க'], ['index.html#first-visit', 'Visitor guide', 'வழிகாட்டி']];
const navLinks = (base, links) => links.map(([href, label, ta, hint, taHint]) => `<a href="${base}${href}"><b data-ta="${ta}">${label}</b><span data-ta="${esc(taHint)}">${esc(hint)}</span></a>`).join('');
const header = (base) => `<header class="site-header">
  <div class="wrap">
    <a class="brand" href="${base}index.html"><img src="${base}assets/img/brand/logo.svg" alt="" width="36" height="36"><span>Roots <small>of Tamil Nadu</small></span></a>
    <nav class="nav" aria-label="Primary">

      ${NAV_GROUPS.map(([label, ta, links]) => `<details class="nav-group">
        <summary data-ta="${ta}">${label}</summary>
        <div class="nav-panel">${navLinks(base, links)}</div>
      </details>`).join('\n      ')}
      <a class="nav-top" href="${base}roots.html" data-ta="வேர்களைத் தேடி">Find my roots</a>
      <a class="nav-cta" href="${base}extend.html#my-journey" data-ta="என் பயணம்">My trips</a>
    </nav>
    <button id="easy-read" type="button" aria-label="Aa · Easy reading" title="Easy reading" aria-pressed="false">Aa</button>
    <button class="lang-btn" id="lang-btn" type="button" hidden></button>
    <details class="nav-menu">
      <summary aria-label="Menu"><span class="nav-burger" aria-hidden="true"></span><span data-ta="பட்டியல்">Menu</span></summary>
      <nav class="nav-drop" aria-label="Menu">
        <a class="nav-drop-top" href="${base}index.html#journeys" data-ta="பயணம் திட்டமிட">Plan my journey</a>
        <a class="nav-drop-top" href="${base}experiences.html" data-ta="உள்ளூர் அனுபவங்கள்">Local experiences</a>
        ${NAV_GROUPS.map(([label, ta, links]) => `<details class="nav-fold"><summary data-ta="${ta}">${label}</summary>${navLinks(base, links.filter(([href])=>href!=='experiences.html'))}</details>`).join('\n        ')}
        <p class="nav-drop-h" data-ta="கூட்டாளிகளுக்கு">For partners</p>
        <div class="nav-drop-small">${PARTNERS.map(([href, label, ta]) => `<a href="${base}${href}" data-ta="${ta}">${label}</a>`).join('')}</div>
        <a class="nav-top" href="${base}roots.html" data-ta="வேர்களைத் தேடி">Find my roots</a>
      <a class="nav-cta" href="${base}extend.html#my-journey" data-ta="என் பயணம்">My trips</a>
      </nav>
    </details>
  </div>
  <nav class="quick-nav" aria-label="Shortcuts">
    ${[['index.html','home','Home','முகப்பு'],['index.html#explore','pin','Explore','வரைபடம்'],['index.html#journeys','route','Plan','திட்டம்'],['roots.html','temple','Roots','வேர்கள்'],['extend.html#my-journey','clock','My trips','பயணம்']].map(([href,id,en,ta]) => `<a href="${base}${href}">${iconSvg(base,id)}<span data-ta="${ta}">${en}</span></a>`).join('')}
  </nav>
  <nav id="easy-links" hidden aria-label="Easy reading">
    <a href="${base}roots.html#family-story" data-ta="பாட்டியிடம் கேள்">Ask Paati</a>
    <a href="${base}roots.html#living-card" data-ta="குடும்ப அட்டை">Family postcard</a>
    <a href="${base}aatruppadai.html#ask" data-ta="வழிகாட்டி">Ask the guide</a>
  </nav>
  <script type="module" src="${base}assets/js/nav.js"></script>
</header>`;

function footer(base) {
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-note">
      <a class="brand" href="${base}index.html"><img src="${base}assets/img/brand/logo.svg" alt="" width="36" height="36"><span>Roots <small>of Tamil Nadu</small></span></a>
      <p>Explore Tamil Nadu’s places, local traditions and family histories with M2P Nexus.</p>
      <p>Opening hours come from public listings and shop signboards (last checked ${esc(config.dataCheckedOn)}). Hosts confirm their own details before launch; always check before you travel.</p>
      <p>No cookies, no ads, no trackers. "Near me" uses your location only on your device.</p>
      <p>Built by Team M2P Nexus, Madurai. <a href="mailto:${esc(config.contactEmail)}">${esc(config.contactEmail)}</a> · <a href="tel:${esc(config.contactPhone.replace(/\s/g, ''))}">${esc(config.contactPhone)}</a></p>
      <p><a href="${base}admin-login.html" data-ta="M2P Nexus நிர்வாக உள்நுழைவு">M2P Nexus team sign in</a></p>
      <p>For partners: ${PARTNERS.map(([href, label]) => `<a href="${base}${href}">${label}</a>`).join(' · ')}</p>
      <p>© ${new Date().getFullYear()} Roots of Tamil Nadu. <a href="${base}health.html">Health &amp; safety</a> · <a href="${base}credits.html">Photo credits</a></p>
    </div>
  </div>
</footer>`;
}

// Health & safety block: live map searches (around a point or the visitor), emergency numbers,
// and Madurai's 24-hour hospital emergency departments when the point is near Madurai.
function healthHtml(base, { lat, lng, label, showHospitals = true, heading = 'h3', page = false } = {}) {
  const ico = (id) => `<svg class="i" aria-hidden="true"><use href="${base}assets/img/icons.svg#${id}"/></svg>`;
  const here = lat != null ? { lat, lng } : null;
  // A place shows its own city's hospitals, nearest first; the health page shows every city.
  // A place lists the three hospitals nearest it, from every city in reach; the health page lists each city.
  const areas = Object.values(HOSPITALS).filter((a) => !here || distanceKm(a.centre, here) < a.km);
  const btns = SEARCHES.map((s) => `<a class="btn btn--sm btn--ghost" href="${esc(mapSearch(s.q, lat, lng))}" target="_blank" rel="noopener noreferrer">${ico(s.icon)}${esc(s.label)}</a>`).join('');
  const me = here ? `<a class="btn btn--sm" href="${esc(mapSearch('24 hour hospital'))}" target="_blank" rel="noopener noreferrer">${ico('locate')}Hospitals near my location</a>` : '';
  const numList = [...EMERGENCY, ...areas.flatMap((a) => a.numbers)].filter((x, i, all) => all.findIndex((y) => y.n === x.n) === i);
  const nums = numList.map((e) => `<li><a class="health-num" href="tel:${e.n}">${ico('phone')}<b>${e.n}</b></a><span>${esc(e.label)}</span></li>`).join('');
  const row = ({ h, km }) => `<li><a href="${esc(hospitalSearch(h, 'Tamil Nadu'))}" target="_blank" rel="noopener noreferrer">${esc(h.name)}</a><span>${esc(h.area)}${km != null ? ` · ${esc(formatKm(km))} away` : ''} · ${esc(h.note)}</span></li>`;
  const near = here ? nearestHospitals(here) : [];
  const hosp = !showHospitals ? ''
    : here ? (near.length ? `<div class="health-hosp"><p class="health-l">Nearest hospitals to ${esc(label || 'here')}</p><ul>${near.map(row).join('')}</ul></div>` : '')
      : areas.map((a) => `<div class="health-hosp"><p class="health-l">24-hour emergency in and around ${esc(a.name)}</p><ul>${a.list.map((h) => row({ h, km: null })).join('')}</ul></div>`).join('');
  // The Health & safety page: numbers first, then a grid of hospitals for every city.
  if (page) return `<div class="health health--page" id="health">
            <div class="health-top"><p class="health-l">Emergency numbers</p>
            <ul class="health-nums">${nums}</ul><div class="chips">${me}${btns}</div></div>
            <h2 class="health-h">24-hour hospitals by city</h2>
            <div class="health-grid">${hosp}</div>
            <p class="note">${esc(PHARMACY_TIP)} Map searches open Google Maps around you.</p>
          </div>`;
  return `<div class="health" id="health">
            <${heading}>${ico('health')}Health &amp; safety${label ? ` near ${esc(label)}` : ''}</${heading}>
            <div class="chips">${me}${btns}</div>
            ${hosp}
            <p class="health-l">Emergency numbers</p>
            <ul class="health-nums">${nums}</ul>
            <p class="note">${esc(PHARMACY_TIP)} Map searches open Google Maps around ${label ? esc(label) : 'you'}.</p>
          </div>`;
}

const BOARDS = ['maroon', 'teal', 'indigo', 'ochre'];
function busPlanHtml(plan) {
  if (!plan) return '';
  const legs = plan.legs.map((l, i) => `<li>${i ? `Change at <b>${esc(niceStop(l.from))}</b>:` : 'Take'} bus ${l.buses.map((b) => `<span class="busno">${esc(b)}</span>`).join(' ')} to ${esc(niceStop(l.to))} · ${l.stops} stops</li>`).join('');
  return `<div class="bus-from"><p class="bus-head">From ${esc(niceStop(plan.from))} <span lang="ta">(${esc(bus.ta[plan.from] || '')})</span></p><p class="bus-meta">${plan.direct ? 'Direct bus' : 'One change'}</p><ol class="bus-legs">${legs}</ol><a class="bus-more" href="${esc(plan.url)}" target="_blank" rel="noopener noreferrer">Full route and live buses on MaduraiOne</a></div>`;
}

function boardColour(p) {
  if (p.board) return p.board;
  if (p.type === 'stay') return 'green';
  if (TYPES[p.type].group === 'market') return 'street';
  let h = 0; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BOARDS[h % BOARDS.length];
}
function signboard(p) {
  return `<span class="board board--${boardColour(p)}" role="img" aria-label="${esc(`${p.name} signboard; photo coming from the host`)}"><span class="board-name">${esc(p.name.replace(/\s*\(.*\)$/, ''))}</span><span class="board-sub">${p.since ? `Since ${esc(p.since)} · ` : ''}${esc(p.area)}</span><span class="board-note">Photo coming from the host</span></span>`;
}

function picture(p, base, width, sizes, eager = false) {
  const src = imageSrc(p, width, base);
  if (!src) return ['eat', 'stay', 'market'].includes(groupOf(p)) ? signboard(p) : '';
  const srcset = p.image.local
    ? (p.image.thumb ? ` srcset="${esc(base + p.image.thumb)} 480w, ${esc(base + p.image.local)} 1200w" sizes="${sizes}"` : '')
    : ` srcset="${[480, 960, 1600].map((w) => `${esc(commonsImage(p.image.file, w))} ${w}w`).join(', ')}" sizes="${sizes}"`;
  return `<img src="${esc(src)}"${srcset} alt="${esc(p.image.alt)}" width="${width}" height="${Math.round(width * 0.75)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer">`;
}

/* ---------- schema.org ---------- */
function openingSpec(p) {
  const specs = [];
  for (let d = 0; d < 7; d++) {
    for (const [o, c] of hoursFor(p, d)) {
      specs.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${DAYS[d]}`, opens: hhmm(o), closes: c >= 24 && c - 24 < 0.01 ? '23:59' : hhmm(c) });
    }
  }
  return specs;
}
function address(p) {
  const pin = (p.address.match(/\b(6\d{5})\b/) || [])[1];
  return { '@type': 'PostalAddress', streetAddress: p.address.replace(/,?\s*(Madurai\s*)?6\d{5}$/, '').trim(), addressLocality: localities.get(p.id)?.town || undefined, addressRegion: 'Tamil Nadu', postalCode: pin, addressCountry: 'IN' };
}
function placeSchema(p) {
  const schemaType = { museum: 'Museum', beach: 'Beach' }[p.kind] || TYPES[p.type].schema;
  const obj = {
    '@context': 'https://schema.org', '@type': schemaType, '@id': `${placeUrl(p)}#place`, name: p.name, description: p.story,
    url: placeUrl(p), address: address(p), geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng },
    hasMap: directionsUrl(p), containedInPlace: { '@type': 'AdministrativeArea', name: districtLabel(p) }
  };
  if (p.image) obj.image = absImage(p);
  if (!['TouristAttraction'].includes(schemaType)) obj.openingHoursSpecification = openingSpec(p);
  if (TYPES[p.type].group === 'eat') { obj.servesCuisine = p.city ? 'South Indian' : 'South Indian, Madurai'; if (p.since) obj.foundingDate = p.since; }
  if (schemaType === 'TouristAttraction') obj.touristType = ['Cultural tourism', 'Heritage tourism'];
  return obj;
}

/* ---------- static locator map (build-time SVG) ---------- */
// Other cities: a simple plan of that city's places, scaled to fit them all, north up.
function cityLocator(p) {
  const pool = sameCity(p), c = cityOf(p);
  const kx = 111.32 * Math.cos((c.lat * Math.PI) / 180);
  const pts = pool.map((o) => ({ o, x: (o.lng - c.lng) * kx, y: -(o.lat - c.lat) * 110.6 }));
  const half = Math.max(1.5, ...pts.map((q) => Math.max(Math.abs(q.x), Math.abs(q.y)))) * 1.15;
  const at = (v) => (200 + (v / half) * 180).toFixed(1);
  const me = pts.find((q) => q.o.id === p.id);
  const dots = pts.filter((q) => q !== me).map((q) => `<circle cx="${at(q.x)}" cy="${at(q.y)}" r="4" fill="currentColor" opacity=".25"/>`).join('');
  const barKm = half > 30 ? 20 : half > 12 ? 10 : half > 5 ? 5 : 1;
  return `<svg class="locator" viewBox="0 0 400 400" role="img" aria-label="${esc(`Location of ${p.name} in ${districtLabel(p)}, relative to ${c.name}`)}">${dots}<rect x="194" y="194" width="12" height="12" rx="2" class="ref"/><text x="210" y="192" class="map-label">${esc(c.name)} centre</text><circle cx="${at(me.x)}" cy="${at(me.y)}" r="11" class="here"/><line x1="20" y1="380" x2="${(20 + (barKm / half) * 180).toFixed(1)}" y2="380" class="map-scale"/><text x="20" y="372" class="map-label">${barKm} km</text><text x="380" y="30" class="map-label" text-anchor="end">N ↑</text></svg>`;
}

function locator(p) {
  if (p.city) return cityLocator(p);
  const fromCentre = distanceKm(p, MEENAKSHI);
  const view = fromCentre < 1.1 ? 'old' : fromCentre < 4.5 ? 'city' : 'region';
  const project = projector(view, 400);
  const [cx, cy] = project(MEENAKSHI.lat, MEENAKSHI.lng);
  const rings = RINGS.map((r) => { const h = r.km * project.scale; return `<rect x="${(cx - h).toFixed(1)}" y="${(cy - h).toFixed(1)}" width="${(2 * h).toFixed(1)}" height="${(2 * h).toFixed(1)}" class="map-ring"/>`; }).join('');
  const river = VAIGAI.map(([a, b]) => project(a, b).map((n) => n.toFixed(1)).join(',')).join(' ');
  const others = places.filter((o) => o.id !== p.id).map((o) => { const [x, y] = project(o.lat, o.lng); return x > 0 && x < 400 && y > 0 && y < 400 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="currentColor" opacity=".25"/>` : ''; }).join('');
  const [x, y] = project(p.lat, p.lng);
  const ref = p.id === 'meenakshi-amman-temple' ? '' : `<rect x="${(cx - 6).toFixed(1)}" y="${(cy - 6).toFixed(1)}" width="12" height="12" rx="2" class="ref"/><text x="${(cx + 10).toFixed(1)}" y="${(cy - 8).toFixed(1)}" class="map-label">Meenakshi</text>`;
  return `<svg class="locator" viewBox="0 0 400 400" role="img" aria-label="${esc(`Location of ${p.name} in ${districtLabel(p)}`)}"><polyline points="${river}" class="map-river"/>${rings}${others}${ref}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" class="here"/></svg>`;
}

/* ---------- pages ---------- */
function postcards(base) {
  const ids = ['meenakshi-amman-temple', 'thirumalai-nayakkar-mahal', 'thiruparankundram-murugan-temple', 'kallazhagar-temple-alagar-kovil', 'koodal-azhagar-temple',
    'vandiyur-mariamman-teppakulam', 'samanar-hills', 'yoga-narasimha-temple-yanaimalai', 'gandhi-memorial-museum', 'konar-kadai'];
  return ids.map((id, i) => {
    const p = places.find((x) => x.id === id);
    const wide = i === 0 || i === 7 ? ' postcard--wide' : '';
    return `        <a class="postcard${wide}" href="${base}places/${p.id}.html" data-group="${groupOf(p)}">
          <span class="ph">${iconSvg(base, p.type)}${picture(p, base, wide ? 960 : 480, wide ? '(max-width: 960px) 100vw, 600px' : '(max-width: 960px) 50vw, 300px')}</span>
          <span class="postcard-body"><b>${esc(p.name)}</b><span>${esc(p.area)}${p.since ? ` · since ${esc(p.since)}` : ''}</span></span>
        </a>`;
  }).join('\n');
}

function directory(base) {
  return Object.entries(GROUPS).map(([key, g]) => {
    const items = places.filter((p) => groupOf(p) === key)
      .map((p) => `<li><a href="${base}places/${p.id}.html">${esc(p.name)}</a></li>`).join('');
    return `        <div data-group="${key}"><h3>${iconSvg(base, g.icon)}${esc(g.label)}</h3><ul>${items}</ul></div>`;
  }).join('\n');
}

function homeSchema() {
  return [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: config.name, url: `${SITE}/`, inLanguage: 'en-IN', description: config.description },
    { '@context': 'https://schema.org', '@type': 'TouristDestination', name: 'Madurai', description: 'The temple city of Tamil Nadu, known for the Meenakshi Amman Temple and its round-the-clock food culture.',
      geo: { '@type': 'GeoCoordinates', latitude: MEENAKSHI.lat, longitude: MEENAKSHI.lng }, touristType: ['Culinary tourism', 'Heritage tourism', 'Pilgrimage'] },
    { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Places in and around Madurai',
      itemListElement: places.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: placeUrl(p), name: p.name })) }
  ];
}

// Temple line art for cards without a photo. pathLength="1" lets CSS draw the strokes in.
const GOPURAM = '<svg class="feature-mark" viewBox="0 0 120 160" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path pathLength="1" d="M14 158h92M22 158V128h76v30M50 158v-18a10 10 0 0 1 20 0v18M28 128l6-20h52l6 20M36 108l5-18h38l5 18M42 90l5-17h26l5 17M48 73l4-15h16l4 15M52 58l4-14h8l4 14M56 44c0-10 8-10 8-22 0 12 8 12 8 22z"/><path class="feature-mark-ledges" pathLength="1" d="M40 118h40M46 99h28M51 81h18"/></g></svg>';

// Photo-led temple card: caption over the photo, the details folded away.
function featureCard(p, base, { tag, why, facts, first }) {
  const sizes = first ? '(max-width: 700px) 86vw, (max-width: 1100px) 100vw, 50vw' : '(max-width: 700px) 86vw, (max-width: 1100px) 50vw, 25vw';
  const img = p.image ? picture(p, base, 960, sizes) : '';
  const dl = facts.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
  return `<article class="feature">
      <div class="feature-photo${img ? '' : ' is-plain'}">
        ${img || GOPURAM}
        <p class="feature-live" data-live="${esc(p.id)}"></p>
        <div class="feature-cap">
          <p class="feature-tag">${esc(tag)}</p>
          <h3><a class="feature-link" href="${base}places/${esc(p.id)}.html">${esc(p.name)}</a></h3>
        </div>
      </div>
      <div class="feature-body">
        <p>${esc(why)}</p>
        <details class="feature-more"><summary>Where, festival and getting there</summary>
          <dl class="feature-facts">${dl}</dl>
        </details>
      </div>
    </article>`;
}

// Day-trip card: one photo (the first stop that has one), two stops, the rest folded.
function tripCard(name, note, stops, base, meta) {
  const withImg = stops.find((p) => p.image && p.image.local);
  const img = withImg ? picture(withImg, base, 960, '(max-width: 700px) 86vw, (max-width: 1100px) 50vw, 33vw') : '';
  const li = (p) => `<li><a href="${base}places/${esc(p.id)}.html"><span class="c-name">${esc(p.name)}</span><span class="c-meta">${meta(p)}</span></a></li>`;
  const shown = stops.length > 3 ? 2 : stops.length;
  const rest = stops.slice(shown);
  return `<article class="circuit trip">
      <div class="feature-photo trip-photo${img ? '' : ' is-plain'}">${img || GOPURAM}
        <div class="feature-cap"><h3>${esc(name)}</h3><p class="trip-note">${esc(note)}</p></div>
      </div>
      <ul>${stops.slice(0, shown).map(li).join('')}</ul>${rest.length ? `<details class="circuit-more"><summary>${rest.length} more stops</summary><ul>${rest.map(li).join('')}</ul></details>` : ''}
    </article>`;
}

const FEATURED = [
  { id: 'meenakshi-amman-temple', tag: 'The heart of the city', why: 'Fourteen gopurams, the Hall of a Thousand Pillars and the goddess who rules Madurai. The old city is laid out in squares around it.' },
  { id: 'thiruparankundram-murugan-temple', tag: 'First of Murugan’s six abodes', why: 'A temple cut into the rock of a sacred hill, where Murugan married Deivanai. Kanda Sashti here is unforgettable.' },
  { id: 'pazhamudircholai-murugan-temple', tag: 'Sixth of Murugan’s six abodes', why: 'High on the forest road above Alagar Kovil, where boy-Murugan tested the poet Avvaiyar. Cool forest air and monkeys all the way up.' },
  { id: 'kallazhagar-temple-alagar-kovil', tag: 'Alagar’s forest hill', why: 'Vishnu as Kallazhagar, Meenakshi’s brother, in a temple at the foot of the Alagar hills. Climb on to Pazhamudircholai.' },
  { id: 'pandi-muneeswarar-temple', tag: 'Madurai’s guardian', why: 'Believed to be the Pandya king Nedunchezhiyan, worshipped with pongal and offerings. A living folk temple, busy and joyful.' }
];

function featured(base) {
  return FEATURED.map(({ id, tag, why }, i) => {
    const p = places.find((x) => x.id === id);
    if (!p) return '';
    const fest = festivals.seasons.flatMap((s) => s.festivals).find((f) => f.place === id && f.big) || festivals.seasons.flatMap((s) => s.festivals).find((f) => f.place === id);
    const plan = planFor(bus, id, 'PERIYAR BUS STAND');
    const uphill = id === 'pazhamudircholai-murugan-temple' ? places.find((x) => x.id === 'kallazhagar-temple-alagar-kovil') : null;
    const busLine = uphill && plan ? `${plan.legs[0].buses.slice(0, 4).join(', ')} from Periyar to Alagar Kovil, then up the hill road` : plan ? `${plan.legs[0].buses.slice(0, 4).join(', ')} from Periyar${plan.direct ? '' : `, change at ${niceStop(plan.legs[1].from)}`}` : 'Walk from Periyar Bus Stand';
    return featureCard(p, base, { tag, why, first: i === 0, facts: [['Where', p.area], fest && ['Festival', `${fest.name} · ${fest.month}`], ['Bus', busLine]] });
  }).join('\n');
}

const HIGHLIGHTS = [
  { id: 'keeladi-museum', stat: '2,000+', unit: 'years', tag: 'Keeladi · Sangam-age town', title: 'Keeladi: where Tamil history was dug up',
    text: 'A brick-built town on the Vaigai with ring wells, drains and pottery scratched with Tamil-Brahmi letters. The museum tells the story; the open-air dig site is a kilometre away.' },
  { id: 'alanganallur-jallikattu-vadivasal', stat: '3', unit: 'villages, 3 days', tag: 'Jallikattu · every Pongal', title: 'Jallikattu: Madurai’s bull-taming festival',
    text: 'Every Pongal in mid-January, three villages hold jallikattu on consecutive days: Avaniyapuram first, Palamedu on Mattu Pongal, then the most famous of all at Alanganallur. Any time of year you can stand at the vadivasals or walk the new 67-acre arena.',
    villages: [['avaniyapuram-jallikattu', 'Day 1 · Thai Pongal', 'Avaniyapuram'], ['palamedu-jallikattu-vadivasal', 'Day 2 · Mattu Pongal', 'Palamedu'], ['alanganallur-jallikattu-vadivasal', 'Day 3', 'Alanganallur'], ['jallikattu-arena-alanganallur', 'Open all year', 'Kalaignar Centenary Jallikattu Arena']] },
  { id: 'pathu-thoon-ten-pillars', stat: '12 m', unit: 'granite pillars', tag: 'Pathu Thoon · Nayak palace', title: 'Pathu Thoon: the Ten Pillars',
    text: 'Ten giant pillars of Thirumalai Nayak’s lost Rangavilasam palace, standing in a lane of textile shops behind the Mahal. Most visitors walk past without knowing.' }
];

function highlightsHtml(base) {
  return HIGHLIGHTS.map((h) => {
    const p = places.find((x) => x.id === h.id);
    if (!p) return '';
    const plan = planFor(bus, h.id, 'PERIYAR BUS STAND');
    const busLine = plan ? `Bus ${plan.legs.map((l) => l.buses.slice(0, 3).join(', ')).join(' then ')} from Periyar to ${niceStop(plan.to)}` : '';
    return `<article class="highlight">
      <a class="highlight-media" href="${base}places/${esc(h.id)}.html" tabindex="-1" aria-hidden="true">${picture(p, base, 480, '(max-width: 700px) 100vw, 33vw')}</a>
      <p class="highlight-stat"><b>${esc(h.stat)}</b> <span>${esc(h.unit)}</span></p>
      <p class="eyebrow">${esc(h.tag)}</p>
      <h3><a href="${base}places/${esc(h.id)}.html">${esc(h.title)}</a></h3>
      <p>${esc(h.text)}</p>
      ${h.villages ? `<ul class="villages">${h.villages.map(([id, when, label]) => {
        const v = places.find((x) => x.id === id); if (!v) return '';
        const vp = planFor(bus, id, 'PERIYAR BUS STAND');
        return `<li><a href="${base}places/${esc(id)}.html"><span class="v-when">${esc(when)}</span><span class="v-name">${esc(label)}</span><span class="v-meta">${esc(v.area)}${vp ? ` · bus ${esc(vp.legs[0].buses.slice(0, 2).join(', '))} from Periyar` : ''}</span></a></li>`;
      }).join('')}</ul>` : `<dl class="feature-facts">
        <dt>Where</dt><dd>${esc(p.area)}</dd>
        <dt>Hours</dt><dd>${esc(p.hours)}</dd>
        ${busLine ? `<dt>Bus</dt><dd>${esc(busLine)}</dd>` : ''}
      </dl>
      <div class="chips"><a class="btn btn--sm" href="${base}places/${esc(h.id)}.html">Plan a visit</a></div>`}
    </article>`;
  }).join('\n');
}

const CIRCUITS = [
  { name: 'Close to Madurai', note: 'Under an hour: birds, rock hills and a poet-saint\u2019s temple', ids: ['arittapatti-biodiversity-site', 'thiruvathavur-thirumarainathar-temple', 'vettangudi-bird-sanctuary'] },
  { name: 'Chettinad', note: 'Merchant palaces, handmade tiles, rock-cut Ganesha and a hill fort', ids: ['pillayarpatti-karpaga-vinayagar-temple', 'kundrakudi-murugan-temple', 'kanadukathan-chettinad-palace', 'athangudi-tiles', 'thirumayam-fort'] },
  { name: 'Dindigul', note: 'A 17th-century fort on one giant rock', ids: ['dindigul-rock-fort'] },
  { name: 'Waterfalls', note: 'Forest pools and cliffs of the Western Ghats; best after the rains', ids: ['kumbakkarai-falls', 'suruli-falls', 'thalaiyar-falls', 'ayyanar-falls', 'kutladampatti-falls'] },
  { name: 'Hills', note: 'Cool air above the plains: Kodaikanal, Meghamalai and Murugan\u2019s Palani', ids: ['kodaikanal', 'palani-murugan-temple', 'meghamalai', 'sirumalai-hills'] },
  { name: 'Western Ghats temples & dam', note: 'Andal\u2019s tower, a pilgrim trek and the Vaigai dam', ids: ['srivilliputhur-andal-temple', 'sathuragiri-hills', 'vaigai-dam'] },
  { name: 'Rock-cut wonders', note: 'Temples and paintings carved into living rock', ids: ['kazhugumalai-vettuvan-koil', 'sittanavasal-cave', 'pillayarpatti-karpaga-vinayagar-temple'] },
  { name: 'Sivaganga & Thiruchuli', note: 'Rebel queens, the Marudhu brothers and Ramana\u2019s birthplace', ids: ['sivaganga-palace', 'kalayarkoil-temple', 'thiruchuli-thirumeninathar-temple'] }
];

function tripsHtml(base) {
  return CIRCUITS.map((c) => tripCard(c.name, c.note, c.ids.map((id) => places.find((x) => x.id === id)).filter(Boolean), base, (p) => `${esc(p.area)} · ${esc(guide[p.id]?.hook || '')}`)).join('\n');
}

// Beyond Madurai: the other cities on Roots, each with its places grouped by kind.
function beyondHtml(base) {
  const KINDS = [['temple', 'Temples'], ['heritage', 'Heritage'], ['eat', 'Eat and drink'], ['market', 'Shops and crafts'], ['stay', 'Stay'], ['trips', 'Outdoors']];
  const madurai = { id: 'madurai', name: 'Madurai', ta: 'மதுரை', district: 'madurai', lat: MEENAKSHI.lat, lng: MEENAKSHI.lng, line: 'The temple city: Meenakshi, jasmine, jigarthanda and food through the night' };
  const highlights = {
    madurai:['Meenakshi’s temple streets, jasmine markets and late-night parotta.','மீனாட்சி கோயில் வீதிகள், மல்லிகைச் சந்தை, இரவு பரோட்டா.'],
    trichy:['Climb the Rock Fort, then wander the temple streets of Srirangam.','மலைக்கோட்டையில் ஏறி, ஸ்ரீரங்கம் கோயில் வீதிகளில் உலாவுங்கள்.'],
    thanjavur:['Chola architecture, palace manuscripts and the sound of the veena.','சோழர் கட்டிடக்கலை, அரண்மனைச் சுவடிகள், வீணையின் இசை.'],
    kumbakonam:['Discover brass workshops and temple lanes over a cup of degree coffee.','பித்தளைப் பட்டறைகள், கோயில் வீதிகள், டிகிரி காபி.'],
    thoothukudi:['Seaside shrines, historic churches and the city’s famous macaroons.','கடற்கரைக் கோயில்கள், பழைய தேவாலயங்கள், மக்ரூன் இனிப்புகள்.'],
    chennai:['Start in Mylapore and follow the sea breeze to Marina Beach.','மயிலாப்பூரில் தொடங்கி மெரினா கடற்கரை வரை உலாவுங்கள்.'],
    coimbatore:['Taste Kongu cooking and head for the hills of Marudhamalai.','கொங்கு உணவைச் சுவைத்து மருதமலைக்குச் செல்லுங்கள்.'],
    ooty:['Ride the mountain railway through the tea country of the Nilgiris.','நீலகிரி தேயிலைத் தோட்டங்கள் வழியே மலை ரயிலில் பயணியுங்கள்.'],
    kanyakumari:['Watch the sunrise and look out to the monuments beyond the shore.','சூரிய உதயத்தையும் கடலில் அமைந்துள்ள நினைவுச் சின்னங்களையும் கண்டு மகிழுங்கள்.'],
    rameswaram:['Explore the temple corridors and the shores of Dhanushkodi.','கோயில் பிரகாரங்களையும் தனுஷ்கோடி கடற்கரையையும் காணுங்கள்.']
  };
  return [madurai, ...cities].map((c) => {
    const here = allPlaces.filter((p) => (p.city || 'madurai') === c.id);
    const groups = KINDS.map(([key, label]) => [label, here.filter((p) => groupOf(p) === key)]).filter(([, list]) => list.length);
    const [line,ta] = highlights[c.id] || [c.line,c.line];
    const art = c.id === 'kumbakonam' ? c.id : c.district;
    return `<article class="circuit city" id="beyond-${esc(c.id)}" data-other="${esc(c.id)}" data-count="${here.length}" data-lat="${c.lat}" data-lng="${c.lng}"${c.id === 'madurai' ? ' hidden' : ''}>
      <a class="city-print" href="${base}districts.html#${esc(c.district)}" aria-label="${esc(c.name)} ${esc(c.ta)} · District guide">
        <img loading="lazy" width="1000" height="400" src="${base}assets/img/districts/${esc(art)}.svg" alt="">
        <h3>${esc(c.name)} <span lang="ta">${esc(c.ta)}</span></h3>
        <span aria-hidden="true">↗</span>
      </a>
      <div class="city-copy">
        <span class="city-km">${Math.round(distanceKm(c, MEENAKSHI) / 5) * 5} km from Madurai</span>
        <p data-ta="${esc(ta)}">${esc(line)}</p>
      </div>
      <div class="city-acts"><a class="btn btn--sm" href="${base}index.html?city=${esc(c.id)}#clock" data-ta="நகரம் காண்க">Explore city</a><a href="${base}index.html?city=${esc(c.id)}#explore" data-ta="வரைபடம்">View map</a></div>
      <details class="city-more"><summary data-ta="${here.length} இடங்கள்">See all ${here.length} places</summary>
      ${groups.map(([label, list]) => `<p class="city-kind">${esc(label)} · ${list.length}</p><ul>${list.map((p) => `<li><a href="${base}places/${esc(p.id)}.html"><span class="c-name">${esc(p.short || p.name)}</span><span class="c-meta">${esc(p.area)}</span></a></li>`).join('')}</ul>`).join('\n      ')}
      </details>
    </article>`;
  }).join('\n');
}

// District guide. Roots places join their district's lists as page links; the rest open a map search.
const GUIDE_CAT = { heritage: "heritage", temple: "temple", nature: "nature", streetfood: 'street', meal: 'eat', sweet: 'eat', drink: 'eat', stay: 'stay', museum: 'museum', archaeology: 'archaeology',
  beach: 'beach', dam: 'dam', vegetable: 'market', market: 'market', grocery: 'market', shopstreet: 'shopping', dress: 'shopping', jewel: 'shopping', homeware: 'shopping' };
import { districtLine, districtPrint } from './district-art.mjs';
import { localities } from './localities.mjs';
const DISTRICT_ALIAS = { thiruvallur:'tiruvallur', kanchipuram: 'kancheepuram', villupuram: 'viluppuram', kanyakumari: 'kanniyakumari', trichy: 'tiruchirappalli', tuticorin: 'thoothukudi', tiruchirapalli: 'tiruchirappalli' };
const districtFor = p => districtData.districts.find(d => d.id === districtOf(p));
const districtLabel = p => districtFor(p).name + ' district';
function districtOf(p) {
  if (localities.has(p.id)) return localities.get(p.id).district;
  const m = /([A-Za-z]+) district/i.exec(p.address || '');
  if (m) { const k = m[1].toLowerCase(); const id = DISTRICT_ALIAS[k] || k; if (districtData.districts.some((d) => d.id === id)) return id; }
  const c = cities.find((x) => x.id === p.city);
  return c ? c.district : 'madurai';
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function districtsPage() {
  const ico = (id) => `<svg class="i" aria-hidden="true"><use href="assets/img/icons.svg#${id}"/></svg>`;
  const byDistrict = {};
  for (const p of allPlaces) {
    const cat = GUIDE_CAT[p.kind || p.type];
    if (!cat) continue;
    ((byDistrict[districtOf(p)] ||= {})[cat] ||= []).push(p);
  }
  const cityOf = { madurai: 'madurai' };
  for (const c of cities) cityOf[c.district] ||= c.id;
  let total = 0;
  const counts = {};
  const sections = districtData.districts.map((d, position) => {
    const g = districtGuide.districts[d.id] || {};
    const cats = districtGuide.categories.map(([key, label, icon]) => {
      const roots = (byDistrict[d.id]?.[key] || []);
      // A guide entry already on Roots (in any of the district's lists) is not repeated.
      const rootNames = Object.values(byDistrict[d.id] || {}).flat().flatMap((p) => [norm(p.name), norm(p.short || p.name)]);
      const two = (s) => s.split(' ').slice(0, 2).join(' ');
      const isRoots = (n) => { const x = norm(n); return rootNames.some((r) => r.length > 4 && (x.includes(r) || r.includes(x) || (two(x).length > 8 && two(x) === two(r)))); };
      const items = [
        ...roots.map((p) => `<li><a href="places/${esc(p.id)}.html">${esc(p.name)}</a><span>${esc(p.area)} · on Roots</span></li>`),
        // Festivals link to a web search, for this year's dates; everything else opens on the map.
        ...(g[key] || []).filter(([n]) => key === 'festivals' || !isRoots(n)).map(([n, note]) => `<li><a href="${esc(key === 'festivals'
          ? `https://www.google.com/search?q=${encodeURIComponent(`${n} ${d.name} dates`)}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${n}, ${d.name} district, Tamil Nadu`)}`)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a><span>${esc(note)}</span></li>`)
      ];
      total += items.length; counts[d.id] = (counts[d.id] || 0) + items.length;
      if (!items.length) return '';
      const more = items.slice(2);
      return `<div class="dg-cat" data-cat="${key}">
        <h3>${ico(icon)}${esc(label)}<small>${items.length}</small></h3>
        <ul>${items.slice(0,2).join('')}</ul>
        ${more.length ? `<details><summary data-ta="மேலும் ${more.length}">${more.length} more in ${esc(label)}</summary><ul>${more.join('')}</ul></details>` : ''}
      </div>`;
    }).join('');
    const city = cityOf[d.id];
    const tour = guideLinks(g => g.district === d.id);
    const facts = [['Known for',d.known,'heritage'],['Taste',d.food,'meal'],['Take home',d.shop,'bag']];
    return `<section class="dg" id="${esc(d.id)}" aria-labelledby="dg-${esc(d.id)}">
    <header class="district-print${d.name.length>11?' long-name':''}">
      <img src="assets/img/districts/${esc(d.id)}.svg" alt="" width="1000" height="400" loading="lazy">
      <div>
        <span class="district-no">Tamil Nadu &nbsp; / &nbsp; ${String(position+1).padStart(2,'0')} of 38</span>
        <h2 id="dg-${esc(d.id)}">${esc(d.name)} <span lang="ta">${esc(d.ta)}</span></h2>
        <p>${esc(districtLine(d.id))}</p>
      </div>
    </header>
    <dl class="district-notes">${facts.filter(([,items])=>items.length).map(([label,items,icon])=>
      `<div><dt>${ico(icon)}${label}</dt><dd>${items.map(esc).join(' · ')}</dd></div>`).join('')}</dl>
    <div class="dg-links">${city ? `<a class="btn" href="index.html?city=${esc(city)}#explore">Explore the map</a>` : ''}
      <a class="${city?'district-local':'btn'}" href="experiences.html?district=${esc(d.id)}" data-ta="உள்ளூர் அனுபவங்கள்">Local experiences</a>
      ${tour ? `<div class="district-guides">${tour}</div>` : ''}
    </div>
    <div class="district-results"><h3>Explore ${esc(d.name)}</h3><span>${counts[d.id]} listings</span></div>
    <div class="dg-cats">${cats}</div>
    <a class="district-family" href="roots.html?district=${esc(d.id)}" data-ta="குடும்ப ஊரைத் தேடுங்கள்">Find family roots in ${esc(d.name)} →</a>
    <nav class="district-turn" aria-label="More districts">${[-1,1].map(step=>{
      const list = districtData.districts;
      const next = list[(position+step+list.length)%list.length];
      return `<a href="#${esc(next.id)}"><small>${step<0?'← Previous':'Next →'}</small>${esc(next.name)}</a>`;
    }).join('')}</nav>
  </section>`;
  }).join('\n  ');
  const aliases = {...DISTRICT_ALIAS,ooty:'nilgiris',tanjore:'thanjavur',madras:'chennai',kovai:'coimbatore'};
  const terms = d => [d.name,d.ta,d.id,...Object.keys(aliases).filter(key=>aliases[key]===d.id),...d.known,...d.food,...d.shop].join(' ').toLowerCase();
  const index = districtData.districts.map((d) => `<li><a href="#${esc(d.id)}" data-name="${esc(terms(d))}"><span>${esc(d.name)} <span lang="ta">${esc(d.ta)}</span></span><small>${counts[d.id] || 0}</small></a></li>`).join('');
  const options = districtData.districts.map((d) => `<option value="${esc(d.id)}">${esc(d.name)} · ${esc(d.ta)}</option>`).join('');
  const jump = districtGuide.categories.map(([key, label, icon]) => `<label class="chip chip--sm"><input type="checkbox" name="cat" value="${key}" checked>${ico(icon)}${esc(label)}</label>`).join('');
  return `<!doctype html>
<html lang="en-IN" data-sprite="assets/img/icons.svg">
<head>
${head({ title: 'District guide: street food, restaurants, hotels, museums, beaches and dams in all 38 districts | Roots of Tamil Nadu', description: 'Every district of Tamil Nadu in one guide: festivals and events, famous street food, restaurants and messes, hotels, museums, archaeological sites, beaches, dams and falls, markets and shopping streets, with map links.', path: '/districts.html', base: '' })}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header('')}
<main id="main" class="wrap dg-page">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Roots of Tamil Nadu</a> › <span aria-current="page">District guide</span></nav>
  <header class="district-title">
    <h1>District guide</h1>
    <div class="district-switch">
      <span>38 districts · ${total} listings</span>
      <a href="#krishnagiri" id="district-prev" aria-label="Previous district">←</a>
      <a href="#mayiladuthurai" id="district-next" aria-label="Next district">→</a>
    </div>
  </header>
  <div class="dg-layout">
    <nav class="dg-list" aria-label="Districts">
      <label class="dg-find"><span class="sr-only">Find a district</span><input type="search" id="dg-search" placeholder="Search…" autocomplete="off"></label>
      <p hidden id="dg-empty" role="status">No matches. Try a district name in Tamil or English.</p>
      <ul id="dg-index">${index}</ul>
      <label class="dg-pick field"><span>District</span><select id="dg-pick">${options}</select></label>
    </nav>
    <div class="dg-detail">
      <details class="interest-picker">
        <summary>Filter by interest <span id="interest-count"></span></summary>
        <form class="dg-filter" id="dg-filter" aria-label="Show only"><div class="chips">${jump}</div><button class="chip" type="reset">Show all interests</button></form>
      </details>
      ${sections}
      <p class="dg-none note" id="dg-none" hidden>No matches in this district. <button class="chip" type="reset" form="dg-filter">Show all interests</button></p>
    </div>
  </div>
  <p class="note">${esc(districtGuide.note)}</p>
</main>
${footer('')}
<script type="module" src="assets/js/districts.js"></script>
</body>
</html>
`;
}

function festivalsHtml(base) {
  return festivals.seasons.map((s) => `<article class="season" data-months="${s.months.join(',')}">
      <header><p class="season-range">${esc(s.range)}</p><h3>${esc(s.name)} <span lang="ta">${esc(s.ta)}</span></h3><p class="season-weather">${esc(s.weather)}</p><span class="season-now" hidden>Now</span></header>
      <ul>${s.festivals.map((f) => `<li class="${f.big ? 'is-big' : ''}"><p class="fest-month">${esc(f.month)}</p><p class="fest-name">${f.place ? `<a href="${base}places/${esc(f.place)}.html">${esc(f.name)}</a>` : esc(f.name)}</p><p class="fest-where">${esc(f.where)}</p><p class="fest-text">${esc(f.text)}</p></li>`).join('')}</ul>
    </article>`).join('\n');
}

/* ---------- the home page for other cities: the same sections, with the city's own content ---------- */
const placeById = (id) => allPlaces.find((x) => x.id === id);
const mustPlace = (c, id) => { const p = placeById(id); if (!p) throw new Error(`cityhome.json ${c}: no place "${id}"`); return p; };
const boldOnly = (s) => esc(s).replace(/&lt;(\/?)b&gt;/g, '<$1b>'); // cityhome.json may bold a phrase, nothing else
function section(sec, cls, c, inner) {
  return `  <section id="${sec}-${esc(c)}" class="section${cls ? ` ${cls}` : ''}" data-city="${esc(c)}" data-sec="${sec}" aria-labelledby="${sec}-title-${esc(c)}" hidden>
    <div class="wrap">
${inner}
    </div>
  </section>`;
}
const sectionHead = (sec, c, { eyebrow, title, lead }) => `      <div class="section-head">
        <p class="eyebrow">${esc(eyebrow)}</p>
        <h2 id="${sec}-title-${esc(c)}">${esc(title)}</h2>
        ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}
      </div>`;
const cityFests = (c) => cityHome[c].festivals.list;

function altTemples(base) {
  return Object.entries(cityHome).map(([c, h]) => section('temples', '', c, `${sectionHead('temples', c, h.temples)}
      <div class="features">
${h.temples.items.map(({ id, tag, why }, i) => {
    const p = mustPlace(c, id);
    const fest = cityFests(c).find((f) => f.place === id && f.big) || cityFests(c).find((f) => f.place === id);
    return featureCard(p, base, { tag, why, first: i === 0, facts: [['Where', p.area], fest && ['Festival', `${fest.name} · ${fest.month}`], ['Hours', p.hours]] });
  }).join('\n')}
      </div>`)).join('\n\n');
}

function altOnly(base) {
  return Object.entries(cityHome).map(([c, h]) => section('only', 'only', c, `${sectionHead('only', c, h.only)}
      <div class="highlights">
${h.only.items.map((x) => {
    const p = mustPlace(c, x.id);
    return `<article class="highlight">
      <a class="highlight-media" href="${base}places/${esc(x.id)}.html" tabindex="-1" aria-hidden="true">${picture(p, base, 480, '(max-width: 700px) 100vw, 33vw')}</a>
      <p class="highlight-stat"><b>${esc(x.stat)}</b> <span>${esc(x.unit)}</span></p>
      <p class="eyebrow">${esc(x.tag)}</p>
      <h3><a href="${base}places/${esc(x.id)}.html">${esc(x.title)}</a></h3>
      <p>${esc(x.text)}</p>
      <dl class="feature-facts">
        <dt>Where</dt><dd>${esc(p.area)}</dd>
        <dt>Hours</dt><dd>${esc(p.hours)}</dd>
      </dl>
      <div class="chips"><a class="btn btn--sm" href="${base}places/${esc(x.id)}.html">Plan a visit</a></div>
    </article>`;
  }).join('\n')}
      </div>`)).join('\n\n');
}

function altTrips(base) {
  return Object.entries(cityHome).map(([c, h]) => section('trips', '', c, `${sectionHead('trips', c, h.trips)}
      <div class="circuits">
${h.trips.circuits.map((k) => tripCard(k.name, k.note, k.ids.map((id) => mustPlace(c, id)), base, (p) => `${esc(p.area)}${guide[p.id]?.hook ? ` · ${esc(guide[p.id].hook)}` : ''}`)).join('\n')}
      </div>`)).join('\n\n');
}

function altFest(base) {
  return Object.entries(cityHome).map(([c, h]) => {
    const f = h.fest;
    const district = cities.find((x) => x.id === c)?.district || f.plan;
    return section('chithirai', 'chithirai', c, `${sectionHead('chithirai', c, f)}
      <ol class="pongal-days fest-days">
        ${f.days.map(([when, name, ta, text]) => `<li data-when="${esc(when)}"><p class="pd-name">${esc(name)}</p>${ta ? `<p class="pd-ta" lang="ta">${esc(ta)}</p>` : ''}<p>${esc(text)}</p></li>`).join('\n        ')}
      </ol>
      <div class="pongal-cta">
        <p>${boldOnly(f.cta)} See <a href="${base}health.html">Health &amp; safety</a> before you travel.</p>
        <a class="btn" href="${base}roots.html?district=${esc(district)}">Plan a festival homecoming</a>
        ${f.links.map(([id, label]) => { mustPlace(c, id); return `<a class="btn btn--ghost" href="${base}places/${esc(id)}.html">${esc(label)}</a>`; }).join('\n        ')}
      </div>`);
  }).join('\n\n');
}

function altFestivals(base) {
  return Object.entries(cityHome).map(([c, h]) => section('festivals', '', c, `${sectionHead('festivals', c, { eyebrow: 'When to come', title: 'Festivals in every season', lead: h.festivals.lead })}
      <div class="seasons">
${festivals.seasons.map((s) => {
    const list = h.festivals.list.filter((f) => f.season === s.id);
    if (!list.length) return '';
    return `<article class="season" data-months="${s.months.join(',')}">
      <header><p class="season-range">${esc(s.range)}</p><h3>${esc(s.id === 'monsoon' ? 'Monsoon' : s.name)} <span lang="ta">${esc(s.ta)}</span></h3><p class="season-weather">${esc(h.festivals.weather[s.id] || '')}</p><span class="season-now" hidden>Now</span></header>
      <ul>${list.map((f) => { if (f.place) mustPlace(c, f.place); return `<li class="${f.big ? 'is-big' : ''}"><p class="fest-month">${esc(f.month)}</p><p class="fest-name">${f.place ? `<a href="${base}places/${esc(f.place)}.html">${esc(f.name)}</a>` : esc(f.name)}</p><p class="fest-where">${esc(f.where)}</p><p class="fest-text">${esc(f.text)}</p></li>`; }).join('')}</ul>
    </article>`;
  }).filter(Boolean).join('\n')}
      </div>
      <p class="note">Festival dates follow the Tamil calendar and move each year; months shown are approximate. Confirm dates with the temple or church before you travel. Highlighted festivals draw the biggest crowds.</p>`)).join('\n\n');
}

function altPostcards(base) {
  return Object.entries(cityHome).map(([c, h]) => section('postcards', '', c, `${sectionHead('postcards', c, { eyebrow: 'Postcards', title: h.postcards.title })}
      <div class="postcards">
${h.postcards.ids.map((id, i) => {
    const p = mustPlace(c, id);
    const wide = i === 0 ? ' postcard--wide' : '';
    return `        <a class="postcard${wide}" href="${base}places/${p.id}.html" data-group="${groupOf(p)}">
          <span class="ph">${iconSvg(base, p.type)}${picture(p, base, wide ? 960 : 480, wide ? '(max-width: 960px) 100vw, 600px' : '(max-width: 960px) 50vw, 300px')}</span>
          <span class="postcard-body"><b>${esc(p.name)}</b><span>${esc(p.area)}${p.since ? ` · since ${esc(p.since)}` : ''}</span></span>
        </a>`;
  }).join('\n')}
      </div>`)).join('\n\n');
}

function altCabs(base) {
  return Object.entries(cityHome).map(([c, h]) => `        <article class="panel cab" data-city="${esc(c)}" hidden>
          <h3>${iconSvg(base, 'car')}Airport taxi</h3>
          <p>${esc(h.transport.airport)}</p>
          <a class="btn btn--sm btn--ghost" href="https://www.google.com/maps/search/?api=1&amp;query=${esc(h.transport.airportQuery)}" target="_blank" rel="noopener noreferrer">Directions</a>
        </article>
        <article class="panel cab" data-city="${esc(c)}" hidden>
          <h3>${iconSvg(base, 'route')}TTDC tours and coaches</h3>
          <p>Tamil Nadu Tourism Development Corporation, the state's own tourism company, runs package tours and arranges coaches for groups on request, and runs Hotel Tamil Nadu stays in many tourist towns.</p>
          <p class="cab-tel">Tamil Nadu Tourism toll-free: <b>1800 425 31111</b></p>
        </article>
        <article class="panel cab" data-city="${esc(c)}" hidden>
          <h3>${iconSvg(base, 'bus')}TNSTC and city buses</h3>
          <p>${boldOnly(h.transport.bus)}</p>
        </article>`).join('\n');
}

function altDirectory(base) {
  return Object.keys(cityHome).map((c) => `      <div class="directory" data-city="${esc(c)}" hidden>
${Object.entries(GROUPS).map(([key, g]) => {
    const items = allPlaces.filter((p) => p.city === c && groupOf(p) === key).map((p) => `<li><a href="${base}places/${p.id}.html">${esc(p.name)}</a></li>`).join('');
    return items ? `        <div data-group="${key}"><h3>${iconSvg(base, g.icon)}${esc(g.label)}</h3><ul>${items}</ul></div>` : '';
  }).filter(Boolean).join('\n')}
      </div>`).join('\n');
}

function starter(who) {
  const international=who==='abroad';
  return `<form class="trip-starter panel" action="extend.html#ext-result">
    <input type="hidden" name="who" value="${who}">
    <label class="field"><span data-ta="செல்லும் இடம்">Destination</span><select name="to">
      <option value="madurai" data-ta="மதுரை">Madurai</option>
      <option value="chennai" data-ta="சென்னை">Chennai</option>
      <option value="ooty" data-ta="உதகமண்டலம்">Ooty</option>
      <option value="rameswaram" data-ta="இராமேஸ்வரம்">Rameswaram</option>
      <option value="kanyakumari" data-ta="கன்னியாகுமரி">Kanyakumari</option>
      <option value="kanchipuram" data-ta="காஞ்சிபுரம்">Kanchipuram</option>
    </select></label>
    <label class="field"><span data-ta="திட்டமிட்ட நாட்கள்">Days planned</span><select name="days"><option>1</option><option selected>2</option><option>3</option></select></label>
    <label class="field"><span data-ta="பயணிகள்">Travellers</span><select name="people">${[1,2,3,4,5,6,8,10].map(n=>`<option${n===(international?2:4)?' selected':''}>${n}</option>`).join('')}</select></label>
    <label class="field"><span data-ta="விருப்பம்">Interest</span><select name="interest">
      <option value="" data-ta="எல்லாம்">Any interest</option>
      <option value="heritage" data-ta="மரபு" ${international?'selected':''}>Heritage</option>
      <option value="nature" data-ta="இயற்கை">Nature</option>
      <option value="culture" data-ta="உணவு, கைவினை">Food &amp; crafts</option>
      <option value="spiritual" data-ta="ஆன்மிகம்">Spirituality</option>
    </select></label>
    <label class="field"><span data-ta="வேகம்">Pace</span><select name="pace"><option value="standard" data-ta="இயல்பு">Standard</option><option value="gentle" data-ta="மெதுவாக">Gentle</option></select></label>
    <button class="btn" data-ta="கூடுதல் நாளை ஒப்பிடு">Compare an extra day</button>
  </form>`;
}

async function renderHome(base, path) {
  let tpl = await readFile(join(SRC, 'templates/index.html'), 'utf8');
  const demo = path === '/demo.html';
  if (demo) tpl = tpl.replace('<main id="main">', `<main id="main">
    <aside class="wrap arrival-guide"><h2>Hackathon rehearsal</h2>
      <p>Use fictional details. Simulated queues and sample host listings are for demonstration only. Normal account pages use live services.</p>
      <div class="travel-paths"><a href="index.html?pitch=1">Five-minute tour</a>
      <a href="nanbar.html?judge=1#live-requests">Two-device simulation</a>
      <a href="#how">Concept</a><a href="#live">Queue simulation</a>
      <a href="#hosts">Host simulation</a><a href="dept.html?pitch=8">Department dashboard</a>
      <a href="index.html">Exit demo</a></div></aside>`);
  else tpl = tpl.replace('<main id="main">', '<main id="main" class="tourist-home">')
    .replace(/<!-- demo:start -->[\s\S]*?<!-- demo:end -->/g, '');
  return fill(tpl, {
    domesticPlan: starter('state'), internationalPlan: starter('abroad'),
    districtOptions: districtData.districts.map((d) => `<option value="${esc(d.id)}">${esc(d.name)} · ${esc(d.ta)}</option>`).join(''),
    base,
    site: esc(`${SITE}/`),
    head: head({
      title: demo ? 'Hackathon rehearsal | Roots of Tamil Nadu' : 'Roots of Tamil Nadu · Travel guides, experiences and family journeys',
      description: `Explore 38 districts, plan a first visit to Tamil Nadu, discover crafts and food or trace your family village.`,
      path, base, imageAlt: 'Roots of Tamil Nadu',
      extra: [`<link rel="preload" as="image" href="${esc(base + credits[hero.file].local)}" imagesrcset="${esc(base + credits[hero.file].thumb)} 480w, ${esc(base + credits[hero.file].local)} 1200w" imagesizes="(max-width: 720px) 100vw, 74vw">`, ...homeSchema().map(jsonld)].join('\n')
    }),
    header: header(base),
    footer: footer(base),
    heroSrc: esc(base + credits[hero.file].local),
    heroSrcset: `${esc(base + credits[hero.file].thumb)} 480w, ${esc(base + credits[hero.file].local)} 1200w`,
    heroAlt: esc(hero.alt),
    heroCredit: '',
    count: String(places.length),
    beyond: beyondHtml(base), beyondCount: String(allPlaces.length - places.length), cityCount: String(cities.length),
    templeCount: String(places.filter((p) => p.type === 'temple').length),
    postcards: postcards(base),
    heroKolam: readFileSync(join(ROOT, 'src/templates/hero-kolam.svg'), 'utf8').trim(),
    featured: featured(base),
    highlights: highlightsHtml(base),
    trips: tripsHtml(base),
    festivals: festivalsHtml(base),
    directory: directory(base),
    altTemples: altTemples(base), altOnly: altOnly(base), altTrips: altTrips(base), altFest: altFest(base),
    altFestivals: altFestivals(base), altPostcards: altPostcards(base), altCabs: altCabs(base), altDirectory: altDirectory(base)
  });
}

function whyHtml(p, base) {
  const g = guide[p.id];
  if (!g) return '';
  const pairs = (g.pair || []).map((id) => places.find((x) => x.id === id)).filter(Boolean);
  return `<section class="why" aria-labelledby="why-title">
        <div class="why-main">
          <h2 id="why-title">Why visit ${esc(p.name.replace(/\s*\(.*\)$/, ''))}</h2>
          <p class="why-lead">${esc(g.why)}</p>
          ${g.know ? `<p class="why-know"><b>Good to know:</b> ${esc(g.know)}</p>` : ''}
        </div>
        <div class="why-grid">
          <div class="why-box"><h3>Don't miss</h3><ul class="why-list">${g.see.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
          <div class="why-box"><h3>Plan it</h3><dl class="why-plan"><dt>Best time</dt><dd>${esc(g.best)}</dd><dt>Time needed</dt><dd>${esc(g.spend)}</dd><dt>Hours</dt><dd>${esc(p.hours)}</dd></dl></div>
          ${pairs.length ? `<div class="why-box"><h3>Make a day of it</h3><ul class="why-pairs">${pairs.map((o) => `<li><a href="${base}places/${esc(o.id)}.html"><span class="why-pair-name">${esc(o.name)}</span><span class="why-pair-meta">${esc(labelOf(o))} · ${esc(formatKm(distanceKm(p, o)))} away</span></a></li>`).join('')}</ul></div>` : ''}
        </div>
      </section>`;
}

async function renderPlace(p) {
  const tpl = await readFile(join(SRC, 'templates/place.html'), 'utf8');
  const base = '../';
  const t = TYPES[p.type];
  const rows = [1, 2, 3, 4, 5, 6, 0].map((d) => {
    const h = hoursFor(p, d);
    const text = !h.length ? 'Closed' : is24h(h) ? 'Open 24 hours' : h.map(([o, c]) => `${formatHour(o)}–${formatHour(c)}`).join(', ');
    return `<tr data-day="${d}"><th scope="row">${DAYS[d]}</th><td>${esc(text)}</td></tr>`;
  }).join('');
  const near = nearest(p, sameCity(p), 6).map(({ place: o, km }) =>
    `<li><a href="${o.id}.html" data-group="${groupOf(o)}"><span class="tile">${iconSvg(base, o.type)}</span><span><b>${esc(o.name)}</b><small>${esc(labelOf(o))} · ${formatKm(km)} away</small></span></a></li>`).join('');
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: districtLabel(p), item: `${SITE}/districts.html#${districtOf(p)}` },
    { '@type': 'ListItem', position: 2, name: GROUPS[t.group].label, item: `${SITE}/#explore` },
    { '@type': 'ListItem', position: 3, name: p.name, item: placeUrl(p) }] };
  const kind = p.kind ? KINDS[p.kind].one : { meal: 'Restaurant', sweet: 'Sweets & snacks', drink: 'Drinks', temple: 'Temple', heritage: 'Heritage site', market: 'Market', stay: 'Hotel', nature: 'Nature & falls' }[p.type] || `Shopping · ${TYPES[p.type].label}`;
  const gd = guide[p.id];
  const description = (gd ? `${gd.hook}. ${gd.why}` : `${p.name}, ${p.area}, ${districtLabel(p)}: ${p.story} Hours: ${p.hours}.`).slice(0, 300);
  return fill(tpl, {
    driverCard: driverCard(p,districtFor(p),esc),
    why: whyHtml(p, base),
    hook: guide[p.id] ? `<p class="hook">${esc(guide[p.id].hook)}</p>` : '',
    base,
    head: head({
      geoName: districtLabel(p),
      title: `${p.name}, ${districtLabel(p)} — hours, location & story | Roots of Tamil Nadu`,
      description, path: `/places/${p.id}.html`, base, type: 'place',
      image: p.image ? absImage(p) : null, imageAlt: p.image?.alt,
      extra: [jsonld(placeSchema(p)), jsonld(crumbs),
        `<meta property="place:location:latitude" content="${p.lat}">`, `<meta property="place:location:longitude" content="${p.lng}">`].join('\n')
    }),
    header: header(base),
    footer: footer(base),
    id: esc(p.id),
    routeLinks: guideLinks(g => g.stops.some(([,id]) => id === p.id), base),
    group: groupOf(p),
    name: esc(p.name),
    groupLabel: esc(p.city && t.group === 'trips' ? 'Nature' : GROUPS[t.group].label),
    mapHash: `?city=${p.city || 'madurai'}#explore`, mapLabel: p.city ? `Explore from ${esc(cityName(p))}` : 'See it on the live map',
    cityName: esc(districtLabel(p)), cityHash: `#${districtOf(p)}`, groupHash: `?city=${p.city || 'madurai'}#explore`,
    kind: esc(kind.charAt(0).toUpperCase() + kind.slice(1)),
    area: esc(p.area),
    since: p.since ? ` · since ${esc(p.since)}` : '',
    diet: p.diet ? `<span class="badge badge--${p.diet}">${p.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}</span>` : '',
    photo: `<span class="ph">${iconSvg(base, p.type)}${picture(p, base, 960, '(max-width: 860px) 100vw, 580px', true)}</span>`,
    photoCredit: '',
    story: esc(p.story),
    hoursText: esc(p.hours),
    hoursRows: rows,
    tips: p.tips ? `<div class="card"><h2 class="h3">Good to know</h2><ul class="tips">${p.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '',
    address: esc(p.address),
    lat: String(p.lat), lng: String(p.lng),
    directions: esc(directionsUrl(p)),
    bus: esc(busUrl(p)),
    busClass: bus.places[p.id] ? '' : ' bus--trip',
    busTitle: bus.places[p.id] ? 'By bus' : 'Getting there',
    busSub: bus.places[p.id] ? '<p class="bus-sub">From the three main bus stands</p>' : '',
    busStop: (() => {
      const stop = bus.places[p.id];
      if (!stop) return guide[p.id]?.getting ? esc(guide[p.id].getting) : 'Use Google Maps transit below for buses from where you are.';
      const hub = bus.hubs[stop] || bus.stopCoords?.[stop];
      const walk = hub ? distanceKm(p, hub) : null;
      return `Get off at <b>${esc(niceStop(stop))}</b> <span lang="ta">(${esc(bus.ta[stop] || '')})</span>${walk === null || walk <= 0.15 ? '' : walk > 1.5 ? `, then about ${esc(formatKm(walk))} by auto or on foot` : `, about ${esc(formatKm(walk))} on foot from here`}.`;
    })(),
    busPlan: MAIN_STANDS.map((h) => bus.places[p.id] === h
      ? `<div class="bus-from"><p class="bus-head">${esc(niceStop(h))}</p><p>This place is at the bus stand. Walk from here.</p></div>`
      : busPlanHtml(planFor(bus, p.id, h))).join(''),
    health: healthHtml('../', { lat: p.lat, lng: p.lng, label: p.short || p.name }),
    closedPill: closedHtml(p, base),
    rail: railHtml(p, base),
    busFetched: esc(new Date(bus.fetched).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })),
    osm: esc(osmUrl(p)),
    fromTemple: p.city ? `${formatKm(distanceKm(p, cityOf(p)))} from the centre of ${cityName(p)} · ${formatKm(distanceKm(p, MEENAKSHI))} from Madurai. The pin is approximate; use Directions for the exact spot.`
      : p.id === 'meenakshi-amman-temple' ? 'The centre of the old city' : `${formatKm(distanceKm(p, MEENAKSHI))} from Meenakshi Amman Temple`,
    locator: locator(p),
    nearby: near
  });
}

/** A loud weekly-closure pill: "Closed Fridays". */
function closedHtml(p, base) {
  const label = closedLabel(p);
  return label ? `<p class="closed-pill" data-closed="${closedDays(p).join(' ')}"><svg class="i" aria-hidden="true"><use href="${base}assets/img/icons.svg#clock"/></svg>${esc(label)}</p>` : '';
}

/** Nearest suburban, MRTS or Metro station for Chennai-area places. */
function railHtml(p, base) {
  const r = railFor(p);
  if (!r) return '';
  const body = r.note
    ? `<p>${esc(r.note)}.</p>`
    : r.suburban
      ? `<p>Nearest station: <b>${esc(r.name)}</b> (${esc(r.line)}), ${esc(formatKm(r.km))}, ${r.how === 'walk' ? 'a short walk' : 'an auto ride'}.</p>`
      : `<p>Nearest railway station: <b>${esc(r.name)}</b>, ${esc(formatKm(r.km))}, ${r.how === 'walk' ? 'a short walk' : 'an auto ride'}.</p>`;
  const note = r.suburban
    ? 'Suburban trains run about 4 am to midnight: tickets on the UTS app or at the counter. Metro: the Chennai Metro app or a QR ticket. Station pins are approximate.'
    : 'Book long-distance trains on IRCTC; unreserved and passenger-train tickets on the UTS app or at the counter. Station pins are approximate.';
  return `<div class="rail" id="rail"><h3><svg class="i" aria-hidden="true"><use href="${base}assets/img/icons.svg#train"/></svg>By train</h3>${body}<p class="note">${note}</p></div>`;
}

/* ---------- build ---------- */
async function build() {
  const problems = validate(data);
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

  await rm(DIST, { recursive: true, force: true });
  await mkdir(join(DIST, 'places'), { recursive: true });
  await cp(join(SRC, 'assets'), join(DIST, 'assets'), { recursive: true });
  await cp(join(ROOT, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js'), join(DIST, 'assets/js/vendor/supabase.js'));
  await cp(join(ROOT, 'node_modules/@supabase/supabase-js/LICENSE'), join(DIST, 'assets/js/vendor/LICENSE-supabase.txt'));
  await cp(join(SRC, 'data'), join(DIST, 'data'), { recursive: true });
  // Keep the full catalogue for cross-city search. The map needs only its active city.
  await mkdir(join(DIST, 'data/cities'), { recursive: true });
  for (const id of ['madurai', ...cities.map(c => c.id)]) {
    const local = allPlaces.filter(p => (p.city || 'madurai') === id);
    await writeFile(join(DIST, 'data/cities', id + '.json'), JSON.stringify({
      cities, moments: data.moments, places: local
    }));
  }
  await cp(join(ROOT, 'public'), DIST, { recursive: true });
  if (BASE_PATH) {
    // The 404 page is served at any depth, so it uses root-absolute links; point them at the sub-folder.
    const nf = join(DIST, '404.html');
    await writeFile(nf, (await readFile(nf, 'utf8')).replace(/(href|src)="\/(?!\/)/g, `$1="${BASE_PATH}/`));
  }

  await mkdir(join(DIST,'guides'), {recursive:true});
  const {anchors} = JSON.parse(await readFile(join(SRC,'data/extend.json'),'utf8'));
  await mkdir(join(DIST,'packs'),{recursive:true});
  for (const g of guidePages) {
    if(g)await writeFile(join(DIST,'packs',g.id+'.html'),pack(g,allPlaces,districtData.districts.find(d=>d.id===g.district),esc));
    await writeFile(join(DIST,guidePath(g)), travelPage(g, {
      head,header,footer,esc,jsonld,allPlaces,districtData,districtOf,SITE,anchors
    }));
  }
  await writeFile(join(DIST, 'demo.html'), await renderHome('', '/demo.html'));
  const search = allPlaces.map(p => {
    const d = districtFor(p);
    return [p.id, p.name, d.name, [p.area, p.kind, p.type, d.ta, localities.get(p.id)?.town].join(' ')];
  });
  const districts = districtData.districts.map(d => [d.id, d.name, d.ta]);
  await writeFile(join(DIST, 'data/discover.json'), JSON.stringify({search, districts,
    cities:[['madurai','Madurai','மதுரை'],...data.cities.map(c=>[c.id,c.name,c.ta])],
    anchors:anchors.map(a=>[a.id,a.who]),routes:destinations.map(g=>[g.id,g.name,g.ta,g.theme])}));
  await writeFile(join(DIST, 'index.html'), await renderHome('', '/'));
  {
    const seen = new Set();
    const imaged = [hero, ...places.filter((p) => p.image && isCommons(p.image)).map((p) => p.image)].filter((img) => !seen.has(img.file) && seen.add(img.file));
    const items = imaged.map((img) => `<li>${esc(img.alt)}. ${imageCredit(img.file)}</li>`).join('\n        ');
    await writeFile(join(DIST, 'credits.html'), `<!doctype html>
<html lang="en-IN" data-sprite="assets/img/icons.svg">
<head>
${head({ title: 'Photo credits | Roots of Tamil Nadu', description: 'Photographers and licences for the photos used on Roots of Tamil Nadu.', path: '/credits.html', base: '' })}
</head>
<body>
${header('')}
<main id="main" class="wrap credits-page">
  <header class="page-head"><h1>Photo credits</h1></header>
  <p class="note">Temple, heritage and nature photos are freely licensed on Wikimedia Commons; follow each link for the author and licence. Shop and hotel photos were gathered by the Roots team for this prototype and will be replaced with photos shared by each host.</p>
  <ul class="credits">
        ${items}
  </ul>
</main>
${footer('')}
</body>
</html>
`);
  }
  const teamTpl=await readFile(join(SRC,'templates/team.html'),'utf8');
  for(const [file,title] of [['admin-login.html','Team sign in'],['admin.html','Homecoming dashboard']]) {
    const meta=head({title:title+' | M2P Nexus',description:'Private homecoming operations for M2P Nexus.',path:'/'+file,base:''});
    await writeFile(join(DIST,file),fill(teamTpl,{head:meta.replace('index, follow, max-image-preview:large','noindex, nofollow')}));
  }
  await writeFile(join(DIST,'experiences.html'),fill(await readFile(join(SRC,'templates/experiences.html'),'utf8'),{
    head:head({title:'Local experiences in Tamil Nadu | Roots of Tamil Nadu',
      description:'Explore artisan workshops, cooking sessions, village visits and cultural activities. Request dates through M2P Nexus.',
      base:'',path:'/experiences.html'}),
    header:header(''),footer:footer(''),
    districtOptions:districtData.districts.map(d=>`<option value="${esc(d.id)}">${esc(d.name)} · ${esc(d.ta)}</option>`).join(''),
    partyOptions:Array.from({length:30},(_,i)=>`<option>${i+1}</option>`).join('')
  }));
  const rootsTpl = await readFile(join(SRC, 'templates/roots.html'), 'utf8');
  await writeFile(join(DIST, 'roots.html'), fill(rootsTpl, {
    base: '',
    head: head({ title: 'Find my roots: plan a homecoming to your native village | Roots of Tamil Nadu', description: 'Tamil families abroad: tell us your native district, village and kuladeivam temple and get a homecoming trip with a prospective local host, the Ooru Nanbar.', path: '/roots.html', base: '' }),
    header: header(''), footer: footer(''),
    email: esc(config.contactEmail),
    districtOptions: districtData.districts.map((d) => `<option value="${esc(d.id)}">${esc(d.name)} · ${esc(d.ta)}</option>`).join('')
  }));
  const nbTpl = await readFile(join(SRC, 'templates/nanbar.html'), 'utf8');
  await writeFile(join(DIST, 'nanbar.html'), fill(nbTpl, {
    base: '',
    head: head({ title: 'Ooru Nanbar: a friend in your own village | Roots of Tamil Nadu', description: 'An Ooru Nanbar is a potential host in your native village who finds the family temple and the old house, welcomes you home and looks after things between visits. How it works, the five checks, and how villagers can join.', path: '/nanbar.html', base: '' }),
    header: header(''), footer: footer(''), email: esc(config.contactEmail)
  }));
  // The owner's answer page for a family table request. Opened from a WhatsApp link; not listed in the menu or sitemap.
  const tbTpl = await readFile(join(SRC, 'templates/table.html'), 'utf8');
  await writeFile(join(DIST, 'table.html'), fill(tbTpl, {
    base: '', site: esc(`${SITE}/`),
    head: head({ title: 'Table request | Roots of Tamil Nadu', description: 'Answer a family table request with one tap. The answer goes to the guest on WhatsApp.', path: '/table.html', base: '' }),
    header: header(''), footer: footer('')
  }));
  const aatTpl = await readFile(join(SRC, 'templates/aatruppadai.html'), 'utf8');
  await writeFile(join(DIST, 'aatruppadai.html'), fill(aatTpl, {
    base: '',
    head: head({ title: 'Aatruppadai: ask the way, the Sangam way | Roots of Tamil Nadu', description: 'The Roots guide, named after the Sangam poems in which a bard shows a traveller the road: ask where to eat, what a town is famous for, what is open near you and how to come home.', path: '/aatruppadai.html', base: '', image: `${SITE}/assets/img/aatruppadai.webp`, imageAlt: 'A Sangam bard pointing a traveller towards a town at sunrise' }),
    header: header(''), footer: footer('')
  }));
  await writeFile(join(DIST, 'health.html'), `<!doctype html>
<html lang="en-IN" data-sprite="assets/img/icons.svg">
<head>
${head({ title: 'Health & safety: 24-hour hospitals, clinics and pharmacies | Roots of Tamil Nadu', description: 'Emergency numbers for Tamil Nadu, 24-hour hospital emergency departments in Madurai, Chennai, Trichy, Thanjavur, Kumbakonam and Thoothukudi, and live map searches for hospitals, clinics and pharmacies open near you.', path: '/health.html', base: '' })}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header('')}
<main id="main" class="wrap health-page">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Roots of Tamil Nadu</a> › <span aria-current="page">Health &amp; safety</span></nav>
  <header class="page-head">
  <p class="eyebrow">Travel with peace of mind</p>
  <h1>Health &amp; safety</h1>
  <p class="lead">In an emergency, call <a href="tel:108"><b>108</b></a> for a free ambulance anywhere in Tamil Nadu, or <a href="tel:112"><b>112</b></a>. For a hospital, clinic or pharmacy, tap a button below: it opens the map around your current location, with what is open now.</p>
  </header>
  ${healthHtml('', { page: true })}
</main>
${footer('')}
</body>
</html>
`);
  const prints = join(DIST,'assets/img/districts');
  await mkdir(prints,{recursive:true});
  for (const [i,d] of districtData.districts.entries()) {
    await writeFile(join(prints,d.id+'.svg'),districtPrint(d.id,i));
  }
  await writeFile(join(prints,'kumbakonam.svg'),districtPrint('kumbakonam',38));
  await writeFile(join(DIST, 'districts.html'), districtsPage());
  // Tourism Department dashboard: real coverage per district, written as data for dept.js.
  const nanbarData = JSON.parse(await readFile(join(SRC, 'data/nanbars.json'), 'utf8'));
  const coverage = [], villageDirectory = {};
  for (const d of districtData.districts) {
    let villages = 0;
    const v = JSON.parse(await readFile(join(SRC, `data/villages/${d.id}.json`), 'utf8'));
    villageDirectory[d.id] = v.taluks;
    villages = Object.values(v.taluks).reduce((n, l) => n + l.length, 0);
    const g = districtGuide.districts[d.id] || {};
    coverage.push({ id: d.id, name: d.name, ta: d.ta, lat: d.lat, lng: d.lng, villages,
      places: allPlaces.filter((p) => districtOf(p) === d.id).length,
      guide: Object.values(g).reduce((n, l) => n + l.length, 0),
      festivals: (g.festivals || []).length,
      nanbars: nanbarData.nanbars.filter((n) => n.district === d.id).length });
  }
  await writeFile(join(DIST, 'data/village-directory.json'), JSON.stringify(villageDirectory));
  const sum = (k) => coverage.reduce((n, c) => n + c[k], 0);
  await writeFile(join(DIST, 'data', 'coverage.json'), JSON.stringify({ districts: coverage }));
  // Stay longer: check every stop that looks like a place id really is one.
  const extendData = JSON.parse(await readFile(join(SRC, 'data/extend.json'), 'utf8'));
  const placeIds = new Set(allPlaces.map((p) => p.id));
  for (const a of extendData.anchors) for (const s of [...a.core, ...a.ext.flatMap((x) => x.stops)])
    if (/^[a-z0-9-]+$/.test(s) && !placeIds.has(s)) throw new Error(`extend.json: ${a.id} names unknown place ${s}`);
  const extTpl = await readFile(join(SRC, 'templates/extend.html'), 'utf8');
  await writeFile(join(DIST, 'extend.html'), fill(extTpl, {
    base: '',
    head: head({ title: 'Stay longer in Tamil Nadu: what is an hour from Madurai, Rameswaram, Tiruvannamalai, Velankanni and more | Roots of Tamil Nadu', description: 'Going to one temple or hill station? See what lies an hour away and why it is worth one more night: for visitors from abroad, from other states, and weekends for people in Tamil Nadu.', path: '/extend.html', base: '' }),
    header: header(''), footer: footer('')
  }));
  // Trip packages: the prices are worked out in the browser from data/packages.json.
  const pkData = JSON.parse(await readFile(join(SRC, 'data/packages.json'), 'utf8'));
  for (const pk of pkData.packages) for (const id of pk.plan.flatMap((d) => d.stops))
    if (!placeIds.has(id)) throw new Error(`packages.json: ${pk.id} names unknown place ${id}`);
  const pkTpl = await readFile(join(SRC, 'templates/packages.html'), 'utf8');
  await writeFile(join(DIST, 'packages.html'), fill(pkTpl, {
    base: '',
    head: head({ title: 'Trip packages: 1 to 7 days with stay, food, pickup and a travel companion | Roots of Tamil Nadu', description: 'Budget Tamil Nadu trips from one day to a week: hotel, three meals, cab with pickup and drop, entry tickets and a proposed companion with you all the time. Separate prices for Indian visitors, international visitors and Tamil families abroad.', path: '/packages.html', base: '' }),
    header: header(''), footer: footer(''), email: esc(config.contactEmail)
  }));
  const deptTpl = await readFile(join(SRC, 'templates/dept.html'), 'utf8');
  await writeFile(join(DIST, 'dept.html'), fill(deptTpl, {
    base: '',
    head: head({ title: 'For the Tourism Department: homecoming demand, Ooru Nanbar gaps and data coverage | Roots of Tamil Nadu', description: 'What Roots shows Tamil Nadu Tourism: where diaspora families want to come home, which districts need Ooru Nanbars next, how much of each trip reaches villages, and data coverage for all 38 districts.', path: '/dept.html', base: '' }),
    header: header(''), footer: footer(''),
    nDistricts: String(coverage.length), nVillages: sum('villages').toLocaleString('en-IN'), nPlaces: String(allPlaces.length),
    nGuide: String(sum('guide')), nFestivals: String(sum('festivals')), nNanbars: String(sum('nanbars'))
  }));
  const joinTpl = await readFile(join(SRC, 'templates/join.html'), 'utf8');
  await writeFile(join(DIST, 'join.html'), fill(joinTpl, {
    base: '',
    head: head({ title: 'List your place on Roots — free for Madurai hosts | Roots of Tamil Nadu', description: 'Home kitchens, messes, restaurants, sweet shops, hotels, guides and artisans in Madurai: join Roots free, get verified and appear on the live map with free Live wait tokens.', path: '/join.html', base: '' }),
    header: header(''), footer: footer(''),
    whatsapp: esc(config.joinWhatsApp || ''), email: esc(config.contactEmail), phone: esc(config.contactPhone), tel: esc(config.contactPhone.replace(/\s/g, '')), forms: esc(FORMS)
  }));
  for (const p of allPlaces) await writeFile(join(DIST, 'places', `${p.id}.html`), await renderPlace(p));

  const urls = [{loc:SITE+'/experiences.html',pri:'0.9'},...guidePages.map(g=>({loc:SITE+'/'+guidePath(g),pri:'0.9'})), { loc: `${SITE}/`, pri: '1.0' }, { loc: `${SITE}/roots.html`, pri: '0.9' }, { loc: `${SITE}/aatruppadai.html`, pri: '0.8' }, { loc: `${SITE}/nanbar.html`, pri: '0.9' }, { loc: `${SITE}/health.html`, pri: '0.6' }, { loc: `${SITE}/districts.html`, pri: '0.8' }, { loc: `${SITE}/extend.html`, pri: '0.9' }, { loc: `${SITE}/packages.html`, pri: '0.9' }, { loc: `${SITE}/join.html`, pri: '0.8' }, ...allPlaces.map((p) => ({ loc: placeUrl(p), pri: p.featured ? '0.9' : '0.7', img: p.image && absImage(p) }))];
  await writeFile(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><priority>${u.pri}</priority>${u.img ? `<image:image><image:loc>${esc(u.img)}</image:loc></image:image>` : ''}</url>`).join('\n')}
</urlset>
`);
  await writeFile(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);

  // Security headers for hosts that read them (Netlify, Cloudflare Pages). vercel.json mirrors these.
  await writeFile(join(DIST, '_headers'), `/*
  Content-Security-Policy: ${CSP}; frame-ancestors 'none'
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: geolocation=(self), camera=(), microphone=(self), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin

/guide-worker.js
  Cache-Control: no-cache

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/assets/img/*
  Cache-Control: public, max-age=604800

/assets/js-*
  Cache-Control: public, max-age=31536000, immutable

/assets/css-*
  Cache-Control: public, max-age=31536000, immutable

/*.html
  Cache-Control: public, max-age=0, must-revalidate

/
  Cache-Control: public, max-age=0, must-revalidate

/data/*
  Cache-Control: public, max-age=300
`);

  // Preview variant: same page without the document wrapper (for hosts that add their own).
  const home = await renderHome('', '/');
  const headPart = home.slice(home.indexOf('<head>') + 6, home.indexOf('</head>'))
    .replace(/<meta charset[^>]*>\n|<meta name="viewport"[^>]*>\n|<meta http-equiv="Content-Security-Policy"[^>]*>\n/g, '')
    .replace('<title>', '<meta name="claude:viewport-fit-sides" content="cover">\n<title>');
  const bodyPart = home.slice(home.indexOf('<body>') + 6, home.indexOf('</body>'));
  await mkdir(join(ROOT, '.preview'), { recursive: true });
  await writeFile(join(ROOT, '.preview', 'index.html'), `<title>${esc(config.name)}</title>\n${headPart.replace(/<title>[^<]*<\/title>\n?/, '')}\n<div data-sprite-root>${bodyPart}</div>\n`);

  // Cache busting: JS and CSS live in content-hashed folders, so browsers never mix a new page with old code.
  const hash = createHash('sha256');
  // Preserve the module structure for import.meta.url and the offline manifest.
  for (const dir of ['js','js/modules','css']) {
    const folder=join(DIST,'assets',dir);
    await Promise.all((await readdir(folder)).filter(f=>/\.(js|css)$/.test(f)).map(async file=>{
      const path=join(folder,file);
      const {code}=await transform(await readFile(path,'utf8'),{
        loader:file.endsWith('.css')?'css':'js',target:'es2022',minify:true,charset:'utf8'
      });
      await writeFile(path,code);
    }));
  }
  hash.update(await readFile(join(DIST, 'assets/js/vendor/supabase.js')));
  for (const dir of ['js', 'js/modules', 'css']) {
    for (const f of (await readdir(join(SRC, 'assets', dir))).sort()) if (/\.(js|css)$/.test(f)) hash.update(await readFile(join(DIST, 'assets', dir, f)));
  }
  const v = hash.digest('hex').slice(0, 10);
  await rename(join(DIST, 'assets/js'), join(DIST, `assets/js-${v}`));
  await rename(join(DIST, 'assets/css'), join(DIST, `assets/css-${v}`));
  const htmlFiles = ['experiences.html',...guidePages.map(guidePath),'demo.html','admin-login.html','admin.html','index.html', 'join.html', 'roots.html', 'aatruppadai.html', 'nanbar.html', 'table.html', 'health.html', 'districts.html', 'dept.html', 'extend.html', 'packages.html', 'credits.html', '404.html', ...(await readdir(join(DIST, 'places'))).map((f) => `places/${f}`)].map((f) => join(DIST, f));
  htmlFiles.push(join(ROOT, '.preview', 'index.html'));
  for (const f of htmlFiles) {
    if (!existsSync(f)) continue;
    const s = await readFile(f, 'utf8');
    await writeFile(f, s.replaceAll('assets/js/', `assets/js-${v}/`).replaceAll('assets/css/', `assets/css-${v}/`));
  }

  // Precache only the public guide and its dependencies, never authenticated responses.
  const guideFiles = new Set(['aatruppadai.html', 'manifest.webmanifest',
    'assets/img/brand/logo.svg', 'assets/img/brand/favicon.svg', 'assets/img/icons.svg',
    'assets/img/aatruppadai.webp', 'assets/img/aatruppadai-768.webp',
    'data/places.json','data/districts.json','data/guide.json','data/festivals.json',
    `assets/css-${v}/main.css`,`assets/css-${v}/heritage.css`]);
  for (const font of await readdir(join(DIST,'assets/fonts'))) {
    if (font.endsWith('.woff2')) guideFiles.add('assets/fonts/'+font);
  }
  async function includeModule(file) {
    if (guideFiles.has(file)) return;
    guideFiles.add(file);
    const source = await readFile(join(SRC,file.replace('js-'+v+'/','js/')),'utf8');
    for (const [,path] of source.matchAll(/from ['"](\.[^'"]+\.js)['"]/g)) {
      await includeModule(join(dirname(file),path).replaceAll('\\','/'));
    }
  }
  for (const entry of ['nav','aatruppadai']) await includeModule(`assets/js-${v}/${entry}.js`);
  const digest = createHash('sha256');
  for (const file of guideFiles) digest.update(file).update(await readFile(join(DIST,file)));
  const worker = await readFile(join(SRC,'guide-worker.js'),'utf8');
  await writeFile(join(DIST,'guide-worker.js'),
    `const VERSION = '${digest.digest('hex')}';\nconst FILES = ${JSON.stringify([...guideFiles])};\n` + worker);

  const pages = htmlFiles.length - 1;
  console.log(`Built ${pages} pages and ${destinations.length} offline packs for ${SITE} → dist/`);
}

await build();
