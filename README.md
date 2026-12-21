# Roots of Tamil Nadu — Tamil Nadu, beyond the map

**யாதும் ஊரே · Every town is our town** · by Team M2P Nexus, Madurai · *வேரிலிருந்து வெற்றிவரை — From Roots to Success*

The public homepage supports first-time visitors, local explorers and Tamil families. Run `npm start` and open [the visitor site](http://127.0.0.1:8080/). Run `node tests/product.cjs` against the running server to check destination search, district links, the international planner and rehearsal separation.

The [hackathon rehearsal](http://127.0.0.1:8080/demo.html) is a separate, unlisted page. See [DEMO.md](DEMO.md) for the guided presentation and offline replay. Rehearsal links are public and should only use fictional details.

Place records use `city` for the departure hub. District guides and search use the explicit mappings in `scripts/localities.mjs`, then the address district, then the hub district. Add a mapping for each cross-district excursion whose address lacks its district.

**Live prototype:** https://itmaruthu.github.io/roots-of-tamil-nadu/

## The idea

Tamil Nadu draws huge numbers of visitors, but most trips are short and little of the spend reaches villages, home cooks and local guides. About 2.2 million people of Tamil Nadu origin live abroad, and many want to show their children the native village and family temple, but have no way to find it or plan the trip. The state's own *Reaching Your Roots* (Vergalai Thedi) scheme does this for 200 diaspora youth a year.

Roots scales that to every family, for the whole state, starting in Madurai:

1. **Find your roots**: a family enters their native district, village and kuladeivam temple.
2. **Ooru Nanbar**: a prospective local host welcomes them, finds the old house and the temple, and introduces the elders.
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
npm ci
npm run build      # validates data, then writes dist/
npm run serve      # http://localhost:8080 with production security headers
```

Use Node.js 22 or newer and install the locked dependencies before building. The browser tests use Playwright as a development dependency.

## Regression tests

Run `npm test` for reservation validation and marker grouping. For browser checks, leave `npm start` running on port 8080 and run these commands in a second terminal.

```bash
npm ci
npx playwright install chromium --only-shell
npm run test:browser
```

The Chromium suite checks navigation, Tamil packages, the guided planner, incomplete reservations and map selection at 320, 375, 768 and 1440 pixels. It substitutes local map tiles and a test clipboard to avoid external requests for tiles and changes to your clipboard.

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

The Explore map opens on a street map: [Leaflet](https://leafletjs.com) 1.9.4 (BSD-2-Clause, self-hosted in `src/assets/js/vendor/leaflet/`) on OpenStreetMap tiles from `tile.openstreetmap.org`. No API key or account is needed; the map credits OpenStreetMap contributors as the tile licence requires. The CSP allows tiles in `img-src`. For heavy production traffic, move to a tile provider or self-hosted tiles, as the OpenStreetMap tile usage policy asks. If Leaflet cannot load, the drawn SVG map stands in.

## 3D map

The Explore map is real 3D (WebGL): drag to turn, pinch or use the buttons to zoom, and the sun and moon follow the 24-hour clock. It uses three.js r170 (MIT), self-hosted in `src/assets/js/vendor/` so the renderer loads locally; it loads only when the map nears the screen. Browsers without WebGL get the drawn SVG map. Places stand at their real coordinates; tower heights, hills and the river's width are stylised.

## SEO

- One crawlable page per place (`/places/<slug>.html`) with a unique title, meta description and canonical URL.
- schema.org JSON-LD on every page: `HinduTemple`, `Restaurant`, `FoodEstablishment`, `Hotel`, `TouristAttraction` with `GeoCoordinates`, `PostalAddress` and `OpeningHoursSpecification`; `BreadcrumbList`; `WebSite`, `TouristDestination` and `ItemList` on the home page.
- Open Graph and Twitter cards, a 1200×630 share image, `geo.region`/`geo.placename` meta.
- `sitemap.xml` with image entries, `robots.txt`, server-rendered directory and postcards so every page is linked without JavaScript.
- Fast: no framework, self-hosted fonts with `font-display: swap`, lazy images with `srcset`, long-cache headers on assets.

## Security

- Scripts and fonts load locally. The content security policy allows the project’s Supabase HTTPS and WebSocket endpoints and OpenStreetMap images.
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

## Supabase homecoming pilot

The live workflow uses the Mumbai project `rlyjyditckruurnqhnwo`. The browser uses a publishable key in `src/assets/js/requests.js`. The build copies the SDK from the lockfile. Never place a secret or service-role key in this repository.

1. Build a trip at `roots.html`, add an optional question and choose **Send to M2P Nexus**. The family sees status and the final response. The rehearsal remains a separate simulation.
2. A host applies on `nanbar.html`. After offline checks, authorised M2P Nexus staff open `admin-login.html` and use **Ooru Nanbars → Approve host**. Access is checked by UUID. The admin session uses a separate tab-scoped storage key.
3. Open `admin.html` as an operator. Assign an approved, available host in the same district. The host selects **Start research** in the Assignments tab, then **Submit for admin review**. Only the operator writes and releases the family response. Scheduling opens after delivery. Use **Request history** to track research, review, reply and current visit status. Unfinished research can return to the assignment queue. The Tamil families tab holds private follow-up notes. Approvals, suspensions, follow-up changes and unassignments are logged in roots_private.operator_events.
4. The traveller’s list and the public district totals at `dept.html#live-requests` refresh from aggregate Realtime events, with periodic rechecks. No private request table is published. The charts below remain the existing local demo.

Before deploying, set the production Site URL and allowed confirmation redirects for `/roots.html` and `/nanbar.html` under Supabase Authentication → URL Configuration. Include the exact localhost URLs for testing. Check email delivery and configure a sender before onboarding external users. Use separate test and production projects for a public rollout. When switching projects update the browser config and both CSP definitions in `scripts/build.mjs` and `vercel.json`.

The migration in `supabase/migrations` is already applied to this project. For a fresh Supabase database, apply it once before connecting. Run `supabase/tests/homecoming.sql` in the SQL editor as one transaction to check permissions and acceptance. The test rolls back its fixtures.

## Phase 3 · Guide, village discovery and voice

- Open `aatruppadai.html#personalise` or ask “Plan two days in Madurai with museums and food”, then “make it slower”. The guide fits sparse TF-IDF vectors and category centroids from local place records and bilingual interest terms. It combines relevance, proximity, opening hours and variety to suggest one to five days. This is a local recommendation model with structured responses. No hosted LLM or API key is required. Times are indicative, without traffic, confirmed accessibility, ticket reservations or live closure checks. The package builder imports the stops and independently recalculates routing and cost.
- Open `roots.html#village-finder` and try “கானாடுகாத்தான்” or “Kanadukatan”. Search loads a combined index built from the 38 district directories. Phonetic folding and edit distance identify candidates. Review the taluk and district before selecting. The 2011 directory may omit newer towns. A match cannot verify family history.
- Open `join.html#host-voice`. Use the sample Tamil phrases or dictate labels such as கடை பெயர், மாவட்டம், ஊர், நேரம் and சிறப்பு. Edit the transcript and apply it to the listing. Review all fields before granting consent. Browser speech recognition may process audio remotely. It requires browser support and microphone permission on HTTPS or localhost. The typed fallback uses the same parser. The host application link carries the selected district ID only. Supabase authentication and operator approval remain separate.
- With the local server running, use `npm test`, `npm run test:phase3` and `npm run test:browser`. The Phase 3 browser test simulates Tamil recognition and denial events and checks the hosted aggregate read. It does not create requests, submit listings or use a real microphone.

## Phase 5C · Aatruppadai companion

Start the app with `npm start` and open [the guide](http://127.0.0.1:8080/aatruppadai.html#personalise). Build a plan or ask “Two days in Chennai with temples and food tomorrow”. Follow with “Make it slower”, “Under ₹600”, “Add a day”, “Remove stop 1”, “Swap stop 2”, “Skip temples” or “Undo”. Tamil examples include “மதுரையில் இரண்டு நாட்கள் உணவு” and “மெதுவாக”. Undo retains the last ten edits in memory.

The on-device catalogue ranker uses TF-IDF and category centroids. A rule-based parser recognises trip edits. No hosted language model or API key is required. The homecoming planner can pass the district and duration to the guide in the current tab. Timed outings cover up to five days. The guide saves the latest named-area plan settings, including interest text, in session storage. Clear plan removes them. Location-based plans using device coordinates stay in memory.

The outing budget is per person, divided equally across the selected days unless specified per day. Each suggested stop reserves a planning allowance. Temples and markets reserve ₹100, heritage ₹200, food ₹250 and excursions ₹350. These are illustrative estimates. Accommodation, transport, shopping and other trip costs are excluded. Full trip estimates in Packages and Roots use separate models.

On HTTPS or localhost, wait for “Guide ready offline” before disconnecting. A service worker scoped to the guide caches its public HTML, scripts, styles, images, fonts and reference data. Typed planning and editing can continue after a reload. Speech services, other pages, external links and authenticated requests may still require connectivity. If service workers are unavailable, keep the loaded guide tab open.

Run `npm run test:companion` against the local server for Chromium tests of the district handoff, conversation, budget limits, undo, offline reload, stopping and swapping visits, and clearing state.

## Phase 5D · Extra days, tours and cultural passport

On [Stay longer](http://127.0.0.1:8080/extend.html?who=state&to=madurai#ext-result), choose Food & crafts to surface the Chettinad extension. Choose a maximum preferred distance to prioritise closer options. Rankings favour the distance preference, then matching interests, season and shorter driving distance. Each selection adds one day. The spending estimate uses the group size and the existing comfortable travel assumptions.

[Compare tours](http://127.0.0.1:8080/extend.html#ttdc-tours) searches the bundled TTDC catalogue. A maximum starting fare excludes unknown prices. The displayed daily estimate divides the lowest listed fare by the catalogue duration. Aadi-only tours are seasonal. HR&CE pilgrimages remain separate. Confirm fares, schedules, departure points, inclusions and eligibility on the operator site.

[My Journey](http://127.0.0.1:8080/extend.html#my-journey) stores a local timeline on explicit save. An empty timeline starts with the original days plus selected extensions. An existing timeline receives just the extra days. Aatruppadai, the custom package builder and the homecoming planner can add itinerary summaries. TTDC tours move as a single block. Reordering changes the sequence only. It does not rebook tours, change dates or validate travel times.

Mark a visit after travelling to add a self-reported stamp. Removing the itinerary preserves the stamp. Undo visit removes it. Save keepsake downloads the journey and recorded visits as UTF-8 text. The browser stores these entries locally and does not sync them across devices.

[One more day scenario](http://127.0.0.1:8080/dept.html#day-impact) multiplies a hypothetical count of additional visitors by assumed spending. Editing these figures does not change live demand, bookings or saved plans.

With the site running, use `npm run test:journey` to exercise the bilingual journey, passport, comparison and scenario flows in Chromium.

## Phase 5E · Ooru Nanbar and district intelligence

[Host inbox](http://127.0.0.1:8080/nanbar.html#live-requests) · [Sample profiles](http://127.0.0.1:8080/nanbar.html#profiles) · [Live district dashboard](http://127.0.0.1:8080/dept.html#live-requests)

Apply the migrations in order. Only a database operator can grant admin access by inserting a registered Auth UUID into roots_private.operators. Remove that row to revoke access. Admins can view both sides’ account email and request or host profile data. No passwords or private family notebook contents are shown.

The dashboard receives district totals from roots_demand. Pending covers all stages before release. The historical accepted counter now records replies, with completed visits tracked separately.

Run the SQL tests in rollback transactions. For the opt-in browser test use an isolated project with synthetic Sivaganga users. Provide ROOTS_ADMIN_FILE and ROOTS_QA_ACCOUNTS only through private local files. Never publish credentials.

## Phase 7 · Supervised pilot proposal

Madurai is the gateway. Kanadukathan in Sivaganga is the proposed first site. Ten hosts and 30 families over 90 days are recruitment targets. The 38 district guides describe content coverage. No interviews, revenue, government endorsement or operating host network are claimed here.

### Operator checklist

1. Before recruitment, agree on a public venue, named bilingual safeguarding lead, staffed review hours, retention and deletion rules and an escalation contact. Confirm consent, references, identity, training and local authority requirements offline. Keep documents out of profile text. Set approved only after review. Never use real personal details in judging mode.
2. M2P Nexus assigns each case privately. Hosts see only their assigned research and their own submissions. Pausing availability keeps existing work. Suspended hosts lose access. The family receives the approved response and a host profile snapshot. Keep addresses and phone numbers out of free text.
3. Before every visit check both participants still consent. Arrange a public, accompanied meeting through the supervisor. Cancel if either person feels unsafe. No automatic GPS monitoring, payment processing or emergency dispatch is provided.
4. During staffed hours and before each meeting, a restricted operator must review roots_safety_reports in the Supabase dashboard. There are no alerts. Each participant can file one category per accepted request. Triage privately, pause affected visits, set roots_hosts.approved to false for suspected unsafe hosts, contact participants separately and record the resolution in a restricted case log. Escalate immediate danger to emergency services. Resolve reports before deleting requests because related reports cascade.
5. After the seventh day of each month, a privileged operator may run `select roots_private.publish_spend();` after checking for test activity. Only completed visits with amounts from at least five distinct traveller accounts per district and closed calendar month in India qualify. Released months are frozen. The dashboard sums these snapshots. Counts of requests and completions still refresh live. Hosts see individual amounts for their visits. Small groups and recent reports remain unpublished. This threshold reduces disclosure risk without guaranteeing anonymity.

### Evidence to collect

* Days 1–30. Validate the directory with families and local speakers. Ask what clue they started with, which alternatives looked plausible and what independently confirmed or ruled out a match. Record corrections with consent, omitting names and addresses.
* Days 31–60. Test supervised introductions. Ask hosts about preparation, travel, safety, hours and minimum fair pay. Ask families what they would pay and whether they extended a stay. Track refusals and cancellations too.
* Days 61–90. Report invitations, accepted requests, mutually completed visits, unresolved concerns, participant feedback and verified costs separately. Stop unsupervised expansion if safeguarding or consent is unresolved.
* Illustrative visit model only. ₹2,500 family price less ₹2,200 host payout, ₹50 payment handling, ₹100 coordination and ₹70 contingency leaves ₹80 before acquisition, taxes and fixed costs. Validate each assumption before charging.
* Run `npm run build` then `node scripts/benchmark-villages.mjs`. 3,543 of 15,640 records share a name across districts. For 380 seeded synthetic one-letter deletions, the target appeared in the first three results 311 times without district context and 362 times with it. Try Mllur and then select Ariyalur. These results measure lookup on synthetic inputs. They establish neither demand nor family ancestry.

### Email confirmation and password recovery

In Supabase Authentication → URL Configuration, allow the exact URLs for both account screens.

- https://itmaruthu.github.io/roots-of-tamil-nadu/roots.html
- https://itmaruthu.github.io/roots-of-tamil-nadu/nanbar.html
- http://127.0.0.1:8080/roots.html
- http://127.0.0.1:8080/nanbar.html

Use the standard Supabase confirmation and recovery email links. Configure custom SMTP for delivery to the public. Open signup links in the requesting browser for PKCE. Password resets use a separate, memory-only Supabase session so a mail app can open the newest reset link in a different browser. The optional village, trip details and rehearsal parameters are excluded from the redirect.

Run `node tests/auth.cjs` with the local server running to check the bilingual forms and SDK callback using simulated email endpoints.

## Destination guides

Add editorial routes to `scripts/destinations.mjs`. Use catalogue place IDs, an official reference and the actual district. Label stops on multi-day routes with “Day 1” or “Day 2” so saved journeys retain their grouping. The build generates `guides.html`, the seven destination pages and links from the district guide, search and places. Run `npm run release` to validate metadata and links, then `node tests/guides.cjs` with the local server running.

The default canonical origin is GitHub Pages. Set `SITE_URL` to the full public base URL on another primary host. After publishing, submit the deployed `sitemap.xml` in Search Console for the verified property. Inspect a guide URL and compare impressions and clicks for destination queries. Sitemap submission and structured data do not guarantee search rankings or citations.

## Local experiences

Open [Local experiences](http://127.0.0.1:8080/experiences.html) after starting the local server. Apply the local_experiences migration after the team workspace migration on a new Supabase project. No partner or listing is seeded.

1. In the M2P Nexus team dashboard, open **Ooru Nanbars**. Review the partner’s identity, references and training before approval. The partner must also be available. Test accounts are excluded.
2. Under the approved partner, open **Add verified experience**. Confirm the actual service, capacity, permitted dates, price, safety arrangements, languages and permission to publish with the partner. Enter only public information. Leave private addresses and contact details out of the listing.
3. Publish and verify the public listing. Unpublish before replacing a price or activity. Pausing or suspending the partner hides their listings. Reactivating the partner restores published listings. Unpublishing stops new enquiries and leaves prior requests in the team queue.
4. Travellers sign in and request a date in India. The team reviews each enquiry and assigns it to the listed provider. The partner submits availability privately. The team reviews and sends the response. Use the existing visit controls to agree a time. A request does not reserve a slot or collect payment.

Run `node tests/market.cjs` and `node tests/market-team.cjs` against the local server for browser fixtures. The SQL integration test in `tests/marketplace.sql` uses synthetic accounts inside a transaction. Run the entire file including the rollback in a test environment.

## Family homecoming service

Open [Ancestral research and assisted visits](http://127.0.0.1:8080/roots.html#heritage-service). For a new database, apply the family_homecoming_service migration after local_experiences. Use the updated family, host and admin pages together. Older clients cannot submit plain-text findings or release a plain-text reply for a premium case.

1. Families sign in under **My homecoming requests** and open **Start a private research enquiry**. Choose a report or assisted journey. Enter a likely district, a village or nearest town, public clues and a question. The copy button uses only the district and village from the existing planner. Assisted journeys also request a month, group size and one to seven days.
2. M2P Nexus confirms local coverage, scope, any fees and family agreement before assigning an available, approved district host. No payment or reservation occurs on submission. Use public meeting points. Do not ask for private addresses, identity records or information about living people.
3. The assigned Ooru Nanbar records findings, sources with dates and unresolved clues. The operator checks the evidence and writes a separate family summary. Mark weak or conflicting evidence as possible or unresolved. The outcome describes a village match, never proof of ancestry.
4. For an assisted visit, write a plan for every requested day and note access requirements and rest stops. Release the report after reviewing it for personal information. The family can read or download the report from the signed-in inbox. Only assisted cases use the follow-up visit scheduler. Report-only cases do not reserve a visit.

Run `node tests/family-service.cjs` with the built site running for simulated multi-role browser checks. Run the full `tests/family-service.sql` transaction including its rollback in a test database to check authorization, evidence requirements, report privacy and itinerary completeness.

### P6 · Razorpay sandbox bookings

Apply the booking_ledger and scoped_sandbox_booking migrations after the family service migration. Deploy the booking-payment function with gateway JWT verification disabled for webhook delivery. Its handler checks the caller against Supabase Auth for app operations and verifies the raw request signature for Razorpay events. Keep the service role key server-side.

1. In [Supabase function secrets](https://supabase.com/dashboard/project/rlyjyditckruurnqhnwo/functions/secrets), set RAZORPAY_TEST_KEY_ID and RAZORPAY_TEST_KEY_SECRET from Razorpay Test Mode. The function accepts only an rzp_test_ key ID. Never add credentials to site configuration, Git or browser storage.
2. Set RAZORPAY_TEST_WEBHOOK_SECRET to a separate secret matching a Razorpay Test Mode webhook at `https://rlyjyditckruurnqhnwo.supabase.co/functions/v1/booking-payment`. Subscribe to payment_link.paid, payment_link.cancelled, payment_link.expired, refund.processed and refund.failed. Without webhooks, use **Check payment status** after checkout, cancellation and refund. A visit cancellation alone does not contact Razorpay.
3. Release an assigned case and confirm a future visit with an approved partner. A scoped test host can participate only on its authorised case. In the admin request list choose **Create test booking**. Verify the group price and enter the agreed percentage retained by M2P Nexus. Experience prices use the published rate times party size. Other visits require an explicit total. The ledger uses paise and basis points. It allows one quote per request. Rescheduling voids the quote and a replacement requires a new request.
4. In the traveller inbox use **Pay with Razorpay · Test** more than 16 minutes before the visit. Complete hosted checkout using sandbox details. Return to the inbox and check payment status. The application checks provider records before issuing the downloadable HTML test invoice. Partner earnings accrue only after verified payment and visit completion.
5. Cancel through the visit controls. Check status to close any unpaid link. A late capture or cancellation of a paid booking requires a full refund. The operator selects **Process full test refund** and checks status until processed. A verified refund enables a credit note. If a link cannot be located or a refund fails, review the booking reference in the Razorpay test dashboard before further action. Do not issue duplicate refunds.

Run `npm test` for mocked gateway checks and `node tests/bookings.cjs` with the local build served for simulated browser flows. Run the entire tests/booking-ledger.sql transaction including rollback for database permission and lifecycle checks. A hosted sandbox transaction with real test credentials remains a separate acceptance test.

This release does not move money, settle partner payouts, issue tax invoices or handle partial refunds. Existing free visits remain available. Keep sandbox records separate from any future production ledger.

#### Rehearse bookings without Razorpay credentials

Run `npm run demo:payments` and open [the local simulation](http://127.0.0.1:8096/). Send the sample quote and simulate a decline or success. Download the invoice, then cancel the visit and process the refund for a credit note. Start again and complete a paid visit to check partner earnings. This loopback-only page uses fictional data in memory. It cannot update Supabase or contact a payment gateway. It is excluded from the public build.

The commented placeholders in `supabase/razorpay.env.example` are intentionally disabled. Leave them unchanged. Configure actual sandbox secrets in Supabase only when ready.

### P7 · Admin bookings and revenue

Sign in at [M2P Nexus admin](http://127.0.0.1:8080/admin-login.html) and select **Bookings & revenue**.

- **Supabase · Test mode** shows the signed-in operator's booking records. The tab count always refers to this source. Use **Open request** for the family, host and visit history. Create a quote from a confirmed visit under Requests. Existing test payment checks and refunds still require the Razorpay sandbox configuration.
- **Fictional examples** loads eight sample bookings in memory. Choose **Open refunds**, simulate a refund and simulate confirmation. Select **Refund confirmed** to find its credit note. Reload to reset. Sample actions never call the payment function or write to the database.
- Search by partner, family email, district, request, booking, payment or refund reference. Select a status and original visit month in India time. All totals and partner breakdowns use only the visible selection. These are visit-based summaries, not statements grouped by transaction date.
- Payments received includes captured bookings even after reversal. After all refunds subtracts both confirmed and outstanding refunds. A pending cancellation with no verified payment is excluded. Only completed paid visits contribute earned platform fees and partner earnings. Awaiting completion shows partner share on paid visits still awaiting completion. No money is disbursed.

Run `npm test` for calculation checks and `node tests/bookings.cjs` with the local build served for mobile and desktop dashboard tests with a simulated backend.

### P9 · Visitor journeys and search

Open [Plan my trip](http://127.0.0.1:8080/#journeys) to choose a domestic getaway, a first visit from abroad or a Tamil family homecoming. The two trip forms send only destination, audience, days, travellers, pace and interest to the extra-day planner. The family path supports self-service planning, memory search and a separate assisted research enquiry.

Search uses a local catalogue and English/Tamil phrase matching. Try “3 hours in Madurai”, “cooking class in Madurai”, “wheelchair in Chennai”, “மதுரையில் ௪ மணி நேரம்” or “my grandfather came from Karaikudi”. Raw queries are never added to search links. Gentle pace adjusts time allowances only. Confirm access with the venue. The short outing planner covers up to eight hours. The six starter destinations are a subset of the full planner.

Run `node tests/personalisation.cjs` with the built site running for Chromium and WebKit checks of search, mobile navigation and itinerary handoff.

### P10 · Verified experience calendars

Apply the experience_calendar migration after scoped_sandbox_booking. Release the updated traveller and partner pages together before adding sessions. Earlier clients support flexible enquiries only.

1. An M2P Nexus operator checks the partner, activity, safety arrangements, consent, public description, capacity and price. In **Ooru Nanbars**, approve the partner and publish the reviewed listing. Scoped test hosts cannot publish. Price changes require retiring the old offer and reviewing a replacement.
2. Use **Inventory** in the admin desk, or **Manage experience calendar** in the approved partner inbox. Add future session start times in India time and set the seat limit up to the reviewed capacity. Check a specific date in Daily schedule. Refresh before editing. Overlapping sessions across one partner's listings are rejected. Pause and reopen individual times or use the partner's availability switch to hide all listings.
3. Before its first session, a listing accepts flexible date enquiries. After that it requires a scheduled time, even when all times are full or paused. The traveller's date filter searches scheduled availability only. The India date and group size are validated again on submission. Refresh listings to retrieve the latest availability.
4. Enquiries do not reserve inventory. M2P Nexus routes the enquiry to the listed partner and reviews the reply. After release, the partner selects an available session in Visits. A proposal holds seats until cancellation, a change request or rescheduling. Traveller confirmation preserves the hold. Unanswered proposals have no automatic timeout. Review them manually. Pausing sales preserves reservations. Resolve pending enquiries before retiring a listing.
5. Price calculations and the test-only payment ledger remain separate. Calendar totals show future sessions. Reserved seats include outstanding proposals and confirmed visits. No payouts or real charges occur.

Run `node tests/calendar.cjs` against the built site for mocked operator, partner and traveller browser flows. Run the entire `tests/calendar.sql` transaction including rollback to exercise the database with isolated synthetic accounts and competing enquiries. No sample providers are published to the public marketplace.

### P11 · Family research and heritage books

Apply private_family_rooms after family_homecoming_service. Open [Premium homecoming](http://127.0.0.1:8080/roots.html#heritage-service) to compare self-service planning with two proposed pilot packages. The village report is ₹2,499 and the assisted journey is ₹14,999 per family. Enquiries are free. These figures are indicative service fees, separate from any visit quote. Agree scope and costs before work begins. Transport, stays and admission are extra. Both examples are fictional.

1. A family chooses a package, signs in and submits a research enquiry. Research milestones reflect the existing assignment, research, submission and report release timestamps. A possible match is not proof of ancestry.
2. The requesting account opens the private family room on that ticket and enters a relative's verified account email. Share the generated code through a trusted private channel. The application does not send email. Invitations expire after seven days. There are up to 12 invitations or members per case.
3. The relative signs in with that same verified address under **My homecoming requests**, opens **Join a family room** and enters the code. Use **Refresh memories** to fetch changes. Members see shared notes only. They cannot read the underlying application, report, internal research, member addresses or booking information by joining. No notes are automatically submitted to researchers.
4. A room can hold 100 text memories of up to 800 characters. Ask permission before sharing. Members can remove their own notes. The organiser can moderate notes and revoke invitations. Leaving or revoking removes the contributor's room notes and blocks future reads. Previously viewed or saved copies cannot be recalled. Room notes use Supabase account access controls and are distinct from the optional encrypted on-device postcard notebook.
5. Once a reviewed report is released the organiser may tick individual memories, name the book, preview and download a standalone HTML edition. Unchecked memories and recipient addresses are excluded. The unencrypted download is for private devices only. Open it in a browser and use Print → Save as PDF.

Run `node tests/heritage.cjs` for simulated multi-account mobile and desktop tests. Run the entire tests/family-room.sql transaction with rollback to verify invitation binding, permissions and revocation. The tests do not send emails.

### P12 · International visitor tools

Open [Your Tamil travel kit](http://127.0.0.1:8080/guides.html#visitor-tools) or choose Visiting from abroad on the homepage. The phrasebook includes Tamil script, approximate pronunciation and meanings in English, Hindi, French, German, Spanish and Japanese. The selected reading language is remembered on this device, separately from the website language. Tamil audio uses an installed local Tamil speech voice. If unavailable, show the written card. Translations and pronunciations should receive native-speaker review before commercial use.

Each destination guide and place page includes **Show my driver** with a Tamil request and fare question, a place name, address and district. All 21 featured guide stops have Tamil names as well. Ask venue staff about access, clothing, footwear and photography at each stop.

Download the standalone HTML files for Madurai, Chettinad, Chennai, Thanjavur, Kumbakonam, Ooty and Rameswaram before travelling. Open a saved file in the device browser. Each pack contains a three-stop itinerary, driver cards, etiquette, language reminders and the phrasebook. These static copies contain no accounts, private data, scripts, navigation maps or live information. Recheck hours and access before leaving and download a fresh copy after itinerary updates.

Run `node tests/visitor.cjs` with the local build served. It tests Chromium and WebKit, simulated speech availability, all downloads and opening them with networking and JavaScript disabled. The release checks also enforce standalone pack boundaries.

### P13 · Aatruppadai concierge

Create a timed plan on Aatruppadai. **Partner times** checks approved sessions for the selected district and India date. Choose the party size and activity, then check again. Suggestions flag schedule overlaps and estimated allowance overruns. The marketplace checks the selected session again before a request. Availability is never a seat hold.

**Fix my day** rebuilds the route after delays or closures. Compare and undo in the current tab. Changes do not modify bookings. **Human help** prepares an editable email to M2P Nexus. Travellers send it themselves.

### P14 · Release checks

Run `BASE_PATH=/roots-of-tamil-nadu FORMS_BACKEND="" npm run release`. A push to main publishes the build via Pages. Confirm the deployed asset version before running browser checks. Set `ROOTS_TEST_URL=https://itmaruthu.github.io/roots-of-tamil-nadu/` and run individual suites with `node tests/<name>.cjs`. Start with personalisation, calendar, heritage, visitor and trip-desk. Run suites sequentially and pause on HTTP 429. Check the local simulator separately with `npm run demo:payments` and `node tests/payment-demo.cjs`.

Calendar, heritage, trip-desk and booking browser tests use simulated inventory or accounts. Run the transactional database checks separately with rollback. Keep credentials outside the repository and use the opt-in profile and team checks for live sign-in. Do not use the hosts-live script with real customer requests.
