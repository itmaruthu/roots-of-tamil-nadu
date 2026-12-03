# Roots of Tamil Nadu — Bring the Tamil world home

**யாதும் ஊரே · Every town is our town** · by Team M2P Nexus, Madurai · *வேரிலிருந்து வெற்றிவரை — From Roots to Success*

Our entry for the **Tamil Nadu Tourism Innovation Challenge 2026** (stage: POC / prototype).

**Live prototype:** https://itmaruthu.github.io/roots-of-tamil-nadu/

## The idea

Tamil Nadu draws huge numbers of visitors, but most trips are short and little of the spend reaches villages, home cooks and local guides. About 2.2 million people of Tamil Nadu origin live abroad, and many want to show their children the native village and family temple, but have no way to find it or plan the trip. The state's own *Reaching Your Roots* (Vergalai Thedi) scheme does this for 200 diaspora youth a year.

Roots scales that to every family, for the whole state, starting in Madurai:

1. **Find your roots**: a family enters their native district, village and kuladeivam temple.
2. **Ooru Nanbar**: a verified local friend welcomes them, finds the old house and the temple, and introduces the elders.
3. **Homecoming trip**: village, family temple, heritage and the food of the district, day by day.
4. **Live layer for every traveller**: what is open right now on a 24-hour clock, small messes and village hosts, city bus routes, festivals in every season, and **Aatruppadai**, a Tamil–English guide named after the Sangam poems that show travellers the way.

Ideas borrowed from around the world and made Tamil: Ireland's diaspora welcome network (Ooru Nanbar), Copenhagen's CopenPay (Aram rewards), Kyoto's crowd forecasts (Live wait), Japan's stamp rallies (Arupadai Veedu passport) and Kerala's Responsible Tourism (village stays).

## What works today

| Feature | Where |
| --- | --- |
| Find your roots: homecoming planner for all 38 districts | `roots.html` |
| District, taluk and village as type-and-select fields (2011 Census village directory), and a country list for "Travelling from" | `roots.html` |
| Family roots card to share on WhatsApp, and a trip price estimate in rupees and 16 home currencies | `roots.html`, after planning |
| Aatruppadai, the guide, on its own page: quick needs, the Sangam idea in five parts, a five-line "way" to send to a friend, and tips left for the next traveller | `aatruppadai.html` |
| The Ooru Nanbar explained: village report request, five checks, safety and payment, earnings calculator, in English and Tamil | `nanbar.html` |
| Become an Ooru Nanbar / list your place, with district, taluk and town as type-and-select fields | `join.html` |
| 73 places with live hours, 24-hour clock, 3D map, 100 km day trips | home page |
| Beyond Madurai: 45 places in Trichy, Thanjavur, Kumbakonam, Thoothukudi and Chennai, each with its own page | home page, `places/` |
| City bus routes from Periyar, MGR (Mattuthavani) and Arappalayam stands | each place page |
| Aatruppadai guide, Live wait tokens, the Chithirai festival day by day, festivals for every season, approved cabs | home page |

The submitted version is preserved in the private repository `roots-of-tamil-nadu-submission`.

## Quick start

```bash
npm run build      # validates data, then writes dist/
npm run serve      # http://localhost:8080 with production security headers
```

No dependencies to install. You need Node.js 18.17 or newer (`.nvmrc` pins 20).

## Deploy

| Host | How |
| --- | --- |
| Netlify | Connect the repo (uses `netlify.toml`), or drag the `dist/` folder onto app.netlify.com/drop. Headers come from `dist/_headers`. |
| Cloudflare Pages | Build command `npm run build`, output `dist`. Uses `dist/_headers`. |
| Vercel | Import the repo; `vercel.json` sets the build and headers. |
| GitHub Pages / any static host | Upload `dist/`. Each page also carries a CSP `<meta>` tag; add the other headers in your server config if you can. |

Before going live, set your real domain so canonical URLs, Open Graph tags and the sitemap are correct:

```bash
SITE_URL=https://your-domain.in npm run build
```

or edit `siteUrl` in `site.config.json`. Also put your team's address in `public/.well-known/security.txt`.

## Folder structure

```
├── site.config.json          Site name, URL, description, data-check date
├── src/
│   ├── data/places.json      The single source of truth: places, hours, coordinates, stories
│   ├── templates/            index.html and place.html, with {{tokens}} filled by the build
│   └── assets/
│       ├── css/main.css      Design tokens (light + dark), layout, components
│       ├── js/app.js         Home page: 24-hour clock, filters, live list, map, day planner
│       ├── js/place.js       Place pages: live open/closed status, distance from you
│       ├── js/modules/       Shared ES modules (hours, geo, map, catalog, sky, host demo, live wait, concierge, DOM helpers)
│       ├── img/              Logo, favicon, app icons, Open Graph image, icon sprite
│       └── fonts/            Self-hosted Hind Madurai, Playfair Display, IBM Plex Mono (SIL OFL)
├── public/                   Copied as-is: manifest, 404, security.txt
├── scripts/
│   ├── build.mjs             Generates dist/: home, 32 place pages, sitemap, robots, headers
│   ├── validate.mjs          Checks places.json (ids, coordinates, hours ranges, alt text)
│   ├── serve.mjs             Local server with production headers and a path-traversal guard
│   └── fetch-images.mjs      Downloads Commons photos, self-hosts them, records author + licence
├── netlify.toml, vercel.json Hosting config
└── dist/                     Build output (git-ignored)
```

## Tamil and voice

`join.html`, `roots.html` and `aatruppadai.html` offer a தமிழ் / English switch in the header. Tamil wording sits beside the English in the templates as `data-ta` (and `data-ta-ph` for placeholders); `nav.js` applies it, and scripts pick wording with `t(english, tamil)` from `modules/dom.js`. The choice is remembered on the device. Generated text (the homecoming plan, the guide's answers, place stories) is still English.

On the Aatruppadai page the guide can be asked aloud and can read its answers aloud. Both use the browser's own speech service (SpeechRecognition and speechSynthesis), in Tamil or English after the page language; nothing is sent by Roots itself. Browsers without speech recognition simply show the typing box.

## Street map

The Explore map opens on a street map: [Leaflet](https://leafletjs.com) 1.9.4 (BSD-2-Clause, self-hosted in `src/assets/js/vendor/leaflet/`) on OpenStreetMap tiles from `tile.openstreetmap.org`. No API key or account is needed; the map credits OpenStreetMap contributors as the tile licence requires. The tiles are the site's only third-party requests, allowed in the CSP `img-src`. For heavy production traffic, move to a tile provider or self-hosted tiles, as the OpenStreetMap tile usage policy asks. If Leaflet cannot load, the drawn SVG map stands in.

## 3D map

The Explore map is real 3D (WebGL): drag to turn, pinch or use the buttons to zoom, and the sun and moon follow the 24-hour clock. It uses three.js r170 (MIT), self-hosted in `src/assets/js/vendor/` so the site still makes no third-party requests; it loads only when the map nears the screen. Browsers without WebGL get the drawn SVG map. Places stand at their real coordinates; tower heights, hills and the river's width are stylised.

## SEO

- One crawlable page per place (`/places/<slug>.html`) with a unique title, meta description and canonical URL.
- schema.org JSON-LD on every page: `HinduTemple`, `Restaurant`, `FoodEstablishment`, `Hotel`, `TouristAttraction` with `GeoCoordinates`, `PostalAddress` and `OpeningHoursSpecification`; `BreadcrumbList`; `WebSite`, `TouristDestination` and `ItemList` on the home page.
- Open Graph and Twitter cards, a 1200×630 share image, `geo.region`/`geo.placename` meta.
- `sitemap.xml` with image entries, `robots.txt`, server-rendered directory and postcards so every page is linked without JavaScript.
- Fast: no framework, self-hosted fonts with `font-display: swap`, lazy images with `srcset`, long-cache headers on assets.

## Security

- Strict Content Security Policy: scripts, styles, fonts, images and data all come from the site itself. No inline scripts or styles, no `eval`, no third-party requests.
- HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY` + `frame-ancestors 'none'`, strict referrer policy, `Permissions-Policy` (only geolocation, only for this site), COOP/CORP.
- All data is written to the page with `textContent`/`setAttribute`; nothing goes through `innerHTML`. JSON-LD is escaped at build time.
- External links use `rel="noopener noreferrer"`; photos load with `referrerpolicy="no-referrer"`.
- No cookies, analytics or third-party trackers. "Near me" is opt-in and the position never leaves the device. The day plan lives in `localStorage` only.
- `security.txt` for responsible disclosure. Data validated on every build.

## Photos

28 of the 32 places have a photo, self-hosted as optimised WebP in `src/assets/img/places/` (1200 px plus a 480 px thumbnail). All are freely licensed from Wikimedia Commons (CC0, CC BY or CC BY-SA). The author and licence for each are in `src/data/credits.json` and are shown on the place page and in the footer. Where Commons has no photo of a specific eatery, a photo of the dish it is known for stands in; its alt text and credit say "representative photo".

**Your own photos are the best upgrade**, especially of the shops themselves. Save them as `src/assets/img/places/<place-id>.webp` (and a `-480.webp` thumbnail), then point the place's `image` at them in `places.json`:

```json
"image": { "file": "own", "alt": "Kari dosai on the tawa at Konar Kadai", "local": "assets/img/places/konar-kadai.webp", "thumb": "assets/img/places/konar-kadai-480.webp" }
```

Use only photos you took or have written permission to use, and get consent from anyone shown. `npm run images` can also fetch more Commons photos with their credits.

## Theme fit and the free implementation path

| Challenge brief | In this prototype | Implementation phase (free / open tools) |
| --- | --- | --- |
| Food trails, culinary experiences | 24-hour clock, map, place pages, host demo | Same static site on Netlify or Cloudflare Pages free tier |
| Cooking networks | Voice-note-to-listing demo | Madurai Cooks Network: WhatsApp Cloud API or Telegram bot, Whisper speech-to-text, AI4Bharat IndicTrans2 for Tamil–English |
| Gourmet & craft commerce | Planned (Taste & Craft) | Product pages plus UPI intent links paid straight to the host |
| AR/VR heritage guides | Planned | WebXR with A-Frame and MindAR in the phone browser, no app install |
| Immersive storytelling, discovery | Stories on every place, street-ring map | Recorded audio stories hosted as static files |
| Trip planning | Open-now list, "My Madurai day" | Add saved plans to a Supabase free-tier database |
| AI chatbot | "Ask Roots" concierge (rule-based, in the browser) | Same answers over WhatsApp or Telegram, plus an open-weight language model for free-form questions |
| Traffic, waiting system, queue display | Live wait: darshan estimate, crowd status set by the owner (simulated), family table requests by WhatsApp with a one-tap owner page (`table.html`) and an answer link back to the guest (working, no server) | Supabase Realtime for the crowd status; WhatsApp Business messages with reply buttons so the guest's page updates by itself |

The darshan wait (for every Madurai temple, on its real opening hours) and the crowd status are simulated. Table requests are real WhatsApp messages: every eatery uses the demo owner number 63804 65605 until each owner's number is added to `places.json` as `"wa": "91XXXXXXXXXX"`. Links in the messages point to the public site address in `site.config.json` in this prototype and labelled as such on the page.

## Host sign-up (join.html)

"List your place" lets home kitchens, messes, restaurants, hotels, guides and artisans register. On Netlify the form is captured by **Netlify Forms** (free tier, no server code); submissions appear under Site → Forms, and you can turn on email notifications there. On other hosts the page shows the details so they can be copied or sent on WhatsApp. Set your team's WhatsApp number in `site.config.json` (`joinWhatsApp`, digits with country code, e.g. `919876543210`) to switch on the "Send a voice note" button. A hidden honeypot field filters spam; the consent box is required.

## Bus routes (src/data/bus.json)

City bus numbers and stops come from the MaduraiOne community transit map (maduraione.in). Fares are not shown. The file holds the best route from 20 main stops to each place's nearest stop. Place pages show the route from the main bus stand, and "Buses from my location" picks the visitor's nearest main stop in the browser (location never leaves the device). Refresh the file from MaduraiOne's API before launch and every few months; it is community data, so spot-check a few routes.

## Other cities

A place with a `"city"` (one of the ids in `cities` in `places.json`) is outside the Madurai region. It gets its own page and appears in "Beyond Madurai" and in homecoming plans, but not on the Madurai clock or map. These places were compiled from public listings and guides in November 2026: hours and coordinates are approximate, each page says so, and Directions searches by name and address rather than by coordinates. They have no photos yet. Confirm each with the host and replace the coordinates before launch.

## Updating places

Edit `src/data/places.json`. Hours are decimal IST hours (`21.5` = 9:30 pm); a range may run past 24 for after-midnight closing (`[8, 25]` = 8 am–1 am). `days` overrides a weekday (`"0"` = Sunday) and `[]` means closed. Run `npm run validate`.

All hours were last checked against public listings on 15 October 2026. Confirm each with the host before launch.
