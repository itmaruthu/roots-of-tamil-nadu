# Roots of Tamil Nadu: business validation, UX strategy and site audit

December 2026 · prototype stage · Team M2P Nexus

This document separates three kinds of statement, and labels each:

- **Fact (sourced)**: from a public source, linked.
- **Fact (product)**: true of this codebase or its data today; checkable in the repo.
- **Assumption**: our belief, not yet tested. Each one has a validation experiment in section 9.

We have **no customer data yet**: no interviews, no traffic, no bookings. Nothing below claims validation that has not happened.

---

## 1. The business in one page

| | |
| --- | --- |
| **What Roots offers** | (1) A homecoming trip for Tamil families living outside Tamil Nadu, to the native village and kuladeivam temple, with a local friend (Ooru Nanbar) in the village. (2) Longer trips around the temple a visitor already came for: packages, a build-your-own planner, and a live guide. |
| **Who pays** | The family pays a ₹5,000 coordination fee; hosts pay a 12% commission out of their own price (Fact, product: `src/assets/js/modules/cost.js`). For the challenge, the buyer of a pilot is Tamil Nadu Tourism. |
| **Stage** | Working prototype. Planner, prices and place data work; Ooru Nanbar profiles are samples; no payment or booking happens on the site (Fact, product). |
| **Context** | Built for the Tamil Nadu Tourism Innovation Challenge 2026, run by Tamil Nadu Tourism and StartupTN, which offers pilot opportunities with Tamil Nadu Tourism to winners (Fact, sourced: [StartupGrantsIndia listing](https://www.startupgrantsindia.com/tn-tourism-innovation-challenge-2026); aggregator, confirm on the official site). |

### Two businesses in one: the main strategic risk

The site serves two customers with two different jobs:

1. **B2G**: the Tourism Department wants visitors to stay longer and spend outside the big temple towns (the "How one temple trip becomes five days" section).
2. **B2C**: a diaspora family wants to find the village and take the children home.

Both are legitimate, but until December 2026 the home page hero spoke the Department's language ("most visitors leave in two or three days") to travellers, who do not think about that. **Recommendation:** keep the B2G story on `dept.html` and in "How it works"; make every traveller-facing headline answer the traveller's job. The hero lead was rewritten this way (section 10).

---

## 2. Market facts we could verify

| Statement | Status | Source |
| --- | --- | --- |
| The state runs *Reaching Your Roots* (Vergalai Thedi), a two-week cultural tour for diaspora youth aged 18–30. | Fact (sourced) | [NRT Tamils portal](https://nrtamils.tn.gov.in/en/schemes/reaching-the-roots/) |
| It is planned for about 200 participants a year; the first batch arrived in December 2023; a third phase began 29 December (one report: 38 students from 10 countries). | Fact (sourced), batch sizes vary by report | [NRT Tamils](https://nrtamils.tn.gov.in/pages/view/Reaching-Your-Roots), [DT Next](https://www.dtnext.in/news/tamilnadu/cm-stalin-to-kick-off-3rd-phase-of-reaching-your-roots-tour-on-dec-29-811462) |
| A Centre for Development Studies survey for the NRT Welfare Board put the Tamil Nadu diaspora at about 2.2 million, 410,000 of them in Singapore. | Fact (sourced), 2016 report; no newer official figure found | [Business Standard](https://business-standard.com/article/news-ians/singapore-most-preferred-destination-of-tamil-diaspora-study-116032300371_1.html) |
| India's Ministry of External Affairs runs "Tracing the Roots" for persons of Indian origin, through an appointed agency, with part of the fee paid on success. | Fact (sourced); the agency listing may be out of date | [MEA](https://www.mea.gov.in/tracing-the-roots) |
| Village names repeat: one family's ancestral village name matched two villages in the same district. | Anecdote (sourced) | [Two Circles](https://twocircles.net/?p=170190) |

**What we could not find:** how many diaspora families visit their native village each year, what they spend, or how many fail to find it. These are the numbers that size the market. They are assumptions until the experiments in section 9 run.

---

## 3. Competitors and alternatives

| Alternative | What it does | Where Roots differs | Where it beats Roots |
| --- | --- | --- | --- |
| *Reaching Your Roots* (state) | Free 2-week group tour, youth 18–30, ~200 a year | Every family, any age, own dates, own village | Free; government trust; already running |
| MEA *Tracing the Roots* | Paid document research to trace a PIO's origins | Research plus the trip and a person in the village | Official status; archives access |
| Genealogy research firms (e.g. [Legacy Tree](https://www.legacytree.com/blog/a-discovery-in-india)) | Paid record research worldwide | Local, Tamil-first, ends in a visit | Research depth, established brand |
| Heritage tour operators (e.g. [NRIglobe's guide](https://nriglobe.com/lifestyle/reconnect-with-your-roots-a-guide-to-heritage-tours-for-nris/)) | Custom roots tours, sometimes DNA and record retrieval | Price shown up front; a village friend, not a tour guide | Existing operations, insurance, payments |
| TTDC and online travel agents | Hotels, coaches, standard circuits | Village and temple of *this* family | Inventory, booking, payment |
| Relatives and WhatsApp | Free, trusted | Structure, a plan, someone when no relative is left | Zero cost, zero trust barrier |

**The gap Roots fills (Assumption, to test):** families who know roughly where they come from, have no relatives left to arrange the visit, and are outside the age band or the dates of the state programme.

---

## 4. Value proposition, objections and trust

**Value proposition (current copy):** *Find your native village and kuladeivam temple, even from an old district name, with a local friend waiting there.*

| Likely objection (Assumption) | How the site answers it now |
| --- | --- |
| "We only know the old name: Tanjore, Ramnad." | Old names, old spellings and towns are accepted; a split name asks which district. |
| "We don't even know the district." | "Not sure of the district?" sends what the family remembers as a research request. |
| "Who is this person in the village?" | Five checks are listed; profiles are clearly marked *Sample*. |
| "How much will it cost?" | A line-by-line estimate in the family's currency, before any contact. |
| "Is this the government scheme?" | Now stated plainly: Roots is independent of *Vergalai Thedi* (it previously implied a link). |
| "Will I be charged?" | "Nothing is paid on this site. Nothing is booked until you agree." |
| "How do you make money?" | ₹5,000 fee plus a 12% host commission, shown next to the form. |

**Trust we cannot claim yet:** reviews, testimonials, numbers of families served, partner logos. None exist, so none are shown. The first ten real homecomings, with consent, are the trust evidence to collect.

---

## 5. Personas (hypotheses, not research)

No interviews have been done. These are working hypotheses built from the sourced facts above; treat each as a hypothesis to test in interviews.

| Persona | Job to be done | Main friction |
| --- | --- | --- |
| **Priya, 42, Singapore, second generation.** Two children, some spoken Tamil. | "When the children are old enough to remember, help me show them where their great-grandfather came from, so they know the family is from somewhere." | Knows the old district name, not the village; worried about the trip without relatives. |
| **Raman, 68, Kuala Lumpur.** Last visited the kuladeivam 30 years ago. | "Before I can't travel, let me pray at our family temple once more and see the house." | Needs a gentle pace; no one left in the village to arrange it. |
| **Suresh, 35, Bengaluru, from Andhra Pradesh.** Came for Rameswaram darshan. | "Since I'm already here, show me what's worth one more day nearby." | Doesn't know what's close; one-day trip mindset. |
| **Anna, 29, Germany.** First trip to South India. | "Give me a safe, priced week of temples and food I can trust." | Fear of being cheated; unclear what's included. |
| **Selvi, 50, Madurai.** Cooks Sourashtra meals at home. (supply side) | "Bring paying guests without paperwork I can't do." | Forms; fear of strangers. |

---

## 6. Journeys, information architecture and friction

### Primary journey: homecoming (diaspora)

```
Home hero door "A Tamil family abroad"  ─▶  roots.html form ─┬─▶ plan shown ─▶ "Email the request" ─▶ team replies (2 working days)
            (door_click)            (homecoming_start)       │    (plan_shown)        (request_click)
                                                             └─▶ "Not sure of the district?" ─▶ research request ─▶ email
                                                                      (research_shown)              (request_click)
```

### Secondary journeys

- Packages: package card → "Change the places" → builder → "Ask for this trip" (`package_customise`, `builder_changed`, `request_click`).
- Live guide: Aatruppadai question → answer, or an honest "not yet" (`guide_ask`, answered true/false).
- Supply: "Become an Ooru Nanbar" / "List your place" → join form.

### Sitemap (current)

```
Home ─ Find your roots (roots.html) ─ Plan a trip: Packages · TTDC tours · Stay longer (extend.html)
     ─ Explore: Districts · Map · 24 hours · Festivals
     ─ On the ground: Live wait · Ooru Nanbar (nanbar.html) · Aatruppadai · Cabs · Health & safety
     ─ For partners: List your place (join.html) · For the department (dept.html)
     ─ places/<id>.html × 290
```

### Friction and abandonment points (observed in the rendered site)

| Point | Evidence | Status |
| --- | --- | --- |
| Old district names rejected ("Choose a district from the list") | Tested: Tanjore, Ramnad, Karaikudi all failed | **Fixed** (old names and towns accepted) |
| No path for families who don't know the district | No option existed | **Fixed** (research request) |
| Plan for Sivaganga sent the family to Madurai hotels and food | Day 3–4 of a 10-day plan | **Fixed** (local food, stays, distances from the village) |
| Package price ≠ same places in the builder | Rameswaram ₹5,000 vs ₹8,100 | **Fixed** (all 16 match) |
| Guide gave confident wrong answers | "biryani Dindigul" → Rock Fort | **Fixed** (honest "not yet", new intents) |
| On a phone, the form on Find your roots is below the fold | 375 px screenshot | **Fixed** ("Start with your district" button) |
| Request is an email only: no confirmation that it arrived | `mailto:` | Open: needs a form backend (section 11) |

---

## 7. Conversion goals and KPIs

| Goal | Event(s) | KPI | Target |
| --- | --- | --- | --- |
| **Primary:** homecoming request | `request_click` (kind homecoming or research) | Requests ÷ `plan_shown` | Set after 4 weeks of baseline; no target invented |
| Plan completion | `homecoming_start`, `plan_shown` | `plan_shown` ÷ `door_click` (diaspora) | Baseline first |
| **Secondary:** package or custom trip enquiry | `package_customise`, `builder_changed`, `request_click` (package or custom) | Enquiries ÷ package page visits | Baseline first |
| Supply | join form submit | Verified Ooru Nanbars per district | 5 in Madurai district for a pilot |
| Guide quality | `guide_ask` | Share answered = false (lower is better; each one is a content gap) | Review weekly |
| **Business:** trips | team CRM (off-site) | Requests → confirmed trips; extra nights per trip; share of spend reaching local people (the planner's split) | After first 10 trips |

### How events are recorded (implemented)

`src/assets/js/modules/track.js`. No cookies, no third parties, no free text: only short ids (district, package, days). Events stay in the visitor's tab (sessionStorage) for demos; if the site adds `<meta name="roots-analytics" content="/api/events">`, each event is also sent to that same-origin endpoint with `sendBeacon`. This keeps the footer promise "No cookies, no ads, no trackers" true.

---

## 8. Design system and "AI slop" review

Fact (product): the site already has a specific visual language: kolam line drawings, gopuram silhouettes, a kavi (temple-wall) stripe, zari gold, a Tamil display face, tokens for colour and spacing on `:root` with a dark theme, and weights limited to 400/500/600.

| Check | Finding | Status |
| --- | --- | --- |
| Gradients, glassmorphism, heavy shadows | Only a photo scrim on the hero | OK |
| Fabricated testimonials, logos, statistics | None. Stats on the home page are counts from the data (places with hours, temples) | OK |
| Repetitive card grids | "Every district next" is a 3-column grid of coloured cards with a large Tamil watermark; decorative, but carries real counts | Keep; consider a list on phones |
| Plain tiles where a place has no photo | A drawn gopuram is used instead of a stock image | Intentional; licensed photos needed |
| Marketing clichés | Mostly specific copy. The old hero lead was a policy statement, not a promise | Fixed |
| Implied government endorsement | "…with *Vergalai Thedi*" on the home page and "Alongside the state's scheme" on Stay longer | **Fixed**; now says Roots is independent |

---

## 9. Validation experiments (cheapest first)

| # | Question | Experiment | Success signal | Cost |
| --- | --- | --- | --- | --- |
| 1 | Do diaspora families want this enough to ask? | Share the planner in 5 Tamil association groups (Singapore, Malaysia, Gulf, UK, Canada); measure `plan_shown` → `request_click` | ≥ 20 requests in 4 weeks | Team time only |
| 2 | Can we find villages from what families remember? | Take the first 10 research requests manually; record time spent and whether the family confirms the village | ≥ 7 of 10 confirmed, ≤ 6 hours each | Team time |
| 3 | Will families pay the ₹5,000 fee? | 20 short interviews with families who requested; price-sensitivity questions before showing the fee | Most say the fee is acceptable or low | Team time |
| 4 | Can we recruit and verify Ooru Nanbars? | Recruit 5 in Madurai district; log verification steps, days and cost per person | 5 verified in 6 weeks, cost known | Travel within district |
| 5 | Does a "one more day" message extend stays? (B2G) | The pilot the home page already proposes: message half of one temple's bookings, compare stays | A measurable difference in nights | Needs Department data |

### A/B hypotheses for the site

1. **Hero door order:** putting the diaspora door alone and full-width above the other three will raise `door_click` (diaspora) without lowering the others. Measure door share.
2. **Trust note next to the form:** showing "How Roots works today" beside the district picker (instead of below it) will raise `homecoming_start` ÷ home visits.
3. **District picker in the hero:** a picker in the hero itself will raise `plan_shown` per home visit compared with a door that leads to the form.
4. **Fee shown before the plan vs after:** showing the ₹5,000 fee on the form will lower starts but raise request rate. Measure requests per 100 visitors, not per start.

---

## 10. Audit of the rendered site (mobile 375 px, tablet 768 px, desktop 1280 px)

Reviewed as a first-time visitor, a returning visitor, the business owner and a senior product designer.

| Can a first-time visitor tell… | Before | After |
| --- | --- | --- |
| What Roots offers | Partly: the hero described a tourism problem | Yes: the lead says what Roots plans and that planning is free |
| Who it is for | Four doors, clear | Same, with the diaspora door's promise made concrete |
| Why choose Roots | Implied | Village friend, old names accepted, prices worked out in the open |
| Why trust Roots | Weak, and it implied a government link | "How Roots works today": pilot status, samples labelled, no payment, how we earn, a phone number |
| What to do next | Doors; on a phone, no call to action in the first screen | First door fully in the first screen on a phone; "Start with your district" on Find your roots |

### Changes made in this pass

1. Hero lead rewritten for travellers; the first door's promise made specific; implied *Vergalai Thedi* link removed (home and Stay longer).
2. Phone hero tightened so the first way in fits the first screen (heading size, padding, the long Tamil line under each door hidden on phones; the Tamil title stays).
3. "How Roots works today" trust note beside the homecoming form.
4. "Start with your district" button on Find your roots for phones and tablets.
5. Home page search description and site description corrected (it said "79 temples in Madurai"; the site covers 290 places in 10 cities).
6. Funnel events (section 7).
7. Accessibility: one new landmark issue avoided; heading order fixed on Find your roots and Packages. axe reports no violations on the audited pages.

Verified after the changes: 303 pages, 0 JavaScript errors, 0 horizontal overflow at 375 px, the 16 package prices still match the builder, and the funnel events fire in a scripted journey.

---

## 11. Open issues: what was done

| Priority | Issue | Status |
| --- | --- | --- |
| P1 | Requests were `mailto:` links only, with no confirmation and no count | **Fixed.** One shared request box (`modules/send.js`) on Find your roots (plan and research), every package card and the trip builder: one field (email or WhatsApp number), validated on blur, then Send. On the deployed Netlify site it posts to a Netlify form named `request` and shows a reference (for example R-4K7Q). Where sending is not possible (previews, GitHub Pages) it says so and offers the same request by email, Gmail or copy. Events: `request_sent`, `request_unsent`, `request_click`. Tested both paths in a browser; **not yet tested against real Netlify Forms**, which needs one live submission after deploy. |
| P1 | "Verified local friend" claimed before anyone was verified | **Fixed.** Copy now describes the process ("met and checked in person by the Roots team"), on the home page, Find your roots, Ooru Nanbar, the guide and the plan. Standards lists (what a companion must pass) are unchanged. |
| P2 | 32–39 px tap targets | **Fixed on touch screens.** Under `(pointer: coarse)` every button, chip, summary, list link, breadcrumb, table link and slider is at least 44 px; the mouse layout keeps its compact sizes (all above WCAG 2.2's 24 px). Re-measured on 11 pages at 375 px with touch: none below 44 px apart from checkboxes inside 44 px labels and links inside sentences (exempt). |
| P2 | Many places have no licensed photo | **Not fixable in code.** Needs photographs with permission, best taken during Ooru Nanbar verification visits. |
| P3 | Home page is long | **Measuring first.** `section_seen` records which home sections people reach; cut the ones few reach after four weeks of data. |
