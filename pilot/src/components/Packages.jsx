// Trip packages, as one React tree. Pricing and route planning come from the same modules the
// vanilla page uses (cost.js, tripbuilder.js), so both versions give the same numbers.
// The server renders the packages with the default choices; the browser hydrates and takes over.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cabFor, money, CURRENCIES, RATES_AS_OF, ROOM, FOOD, NANBAR_DAY, COMPANION_NIGHT, AIRPORT_TRANSFER, SIM, COORDINATION_FEE, TEMPLE } from '../../../src/assets/js/modules/cost.js';
import { planTrip, GATEWAYS, KM_PER_DAY } from '../../../src/assets/js/modules/tripbuilder.js';

// Language: English at build time (so hydration matches), then Tamil after hydration if the visitor chose it.
// nav.js leaves this tree alone (data-lang-owner) and React draws the Tamil wording itself.
const Lang = createContext('en');
const useT = () => { const lang = useContext(Lang); return (en, ta) => (lang === 'ta' && ta ? ta : en); };
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const PLACE = (id) => `places/${id}.html`;
const MAX_PICKS = 15;
const TYPE_LABEL = { temple: 'Temple', heritage: 'Heritage', nature: 'Nature', meal: 'Food', sweet: 'Sweets', drink: 'Drinks', dress: 'Textiles', jewel: 'Jewellery', homeware: 'Crafts', market: 'Market', grocery: 'Market', vegetable: 'Market' };
const WHO_NOTE = {
  india: 'Prices for Indian citizens. Pickup and drop at the airport, railway station or bus stand of the start town.',
  intl: 'Includes airport meet-and-greet at both ends, an Indian SIM with data, and foreigner ticket rates at monuments. Your hotel registers your passport (Form C), as Indian law requires.',
  diaspora: 'Like an international trip, but OCI card holders pay Indian ticket rates. Choose Homecoming, or add a roots day to any package: we find your village and Kuladeivam temple before you fly.'
};
const WHO = [
  ['india', 'From India', 'இந்தியாவிலிருந்து', 'Tamil Nadu or another state', 'தமிழ்நாடு அல்லது பிற மாநிலம்'],
  ['intl', 'International visitor', 'வெளிநாட்டுப் பயணி', 'Foreign passport', 'வெளிநாட்டுக் கடவுச்சீட்டு'],
  ['diaspora', 'Tamil diaspora', 'புலம்பெயர் தமிழர்', 'A Tamil family abroad', 'வெளிநாட்டில் வாழும் தமிழ்க் குடும்பம்'],
];
const LENGTHS = [['all', 'All', 'எல்லாம்'], ['1', '1 day', 'ஒரு நாள்'], ['2', '2 days', '2 நாள்'], ['3', '3 days', '3 நாள்'], ['5', '5 days', '5 நாள்'], ['7', 'A week', 'ஒரு வாரம்'], ['roots', 'Homecoming', 'வேர்ப் பயணம்']];
const AIRPORTS = {
  MAA: ['Chennai', 12.99, 80.17], TRZ: ['Tiruchirappalli', 10.765, 78.71], IXM: ['Madurai', 9.834, 78.093],
  CJB: ['Coimbatore', 11.03, 77.043], TCR: ['Thoothukudi', 8.724, 78.026], TRV: ['Thiruvananthapuram', 8.482, 76.92]
};
const whoLabel = (s) => (s.who === 'india' ? 'From India' : s.who === 'intl' ? 'International' : 'Tamil diaspora');
const fxTickets = (s) => s.who === 'intl' || (s.who === 'diaspora' && !s.oci);
const roundPer = (per) => money(Math.ceil(per / 50) * 50);

/** Line items for one trip for the chosen travellers. Prices are per group, then per person. */
function price(A, p, s, extraRootsDay = false) {
  const n = s.mode === 'group' ? A.group_size : s.people;
  const days = p.days + (extraRootsDay ? 1 : 0);
  const nights = days - 1;
  const rooms = n === 1 ? 1 : Math.ceil(n / 2);
  const cab = cabFor(n);
  const abroad = s.who !== 'india';
  const food = FOOD[abroad ? 'abroad' : 'india'];
  const foodDay = food.breakfast + food.lunch + food.dinner + food.extras;
  const fx = fxTickets(s);
  const lines = [
    { label: nights ? `Stay: ${pl(rooms, 'room')} × ${pl(nights, 'night')}, twin share` : 'Stay: none, back the same evening', amt: rooms * ROOM * nights },
    { label: `Meals: ${n} × ${pl(days, 'day')} at ${money(foodDay)} a day (breakfast ${money(food.breakfast)}, lunch ${money(food.lunch)}, dinner ${money(food.dinner)}, tea, water and snacks ${money(food.extras)})`, amt: n * foodDay * days },
    { label: `${cab.kind} with driver, pickup to drop × ${pl(days, 'day')}`, amt: cab.day * days },
    { label: `Payana Nanbar with you × ${pl(days, 'day')}${nights ? ', and their stay' : ''}`, amt: NANBAR_DAY * days + COMPANION_NIGHT * nights },
    { label: `Entry tickets, ${fx ? 'foreigner' : 'Indian'} rates`, amt: n * (fx ? p.tickets.fx : p.tickets.in) }
  ];
  if (p.km > KM_PER_DAY * days) {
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

const totalText = (inr, s) => (s.who === 'india' || s.cur === 'INR' ? money(inr) : `${money(inr)} · about ${money(inr, s.cur)}`);
const hm = (h) => { if (h < 0.75) return `${Math.max(5, Math.round(h * 12) * 5)} min`; const m = Math.round(h * 4) * 15; return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };

function Breakdown({ pr, s }) {
  return (
    <table className="pk-break"><tbody>
      {pr.lines.map((l) => <tr key={l.label}><td>{l.label}</td><td>{money(l.amt)}</td></tr>)}
      <tr className="pk-total"><td>{`Total for ${pl(pr.n, 'person')}`}</td><td>{totalText(pr.total, s)}</td></tr>
    </tbody></table>
  );
}

function PerPerson({ per, s }) {
  return s.who !== 'india' && s.cur !== 'INR' ? <small>{`about ${money(per, s.cur)}`}</small> : null;
}

function PackageCard({ p, A, s, names, email, onCustomise, onFlights }) {
  const pr = price(A, p, s);
  const gw = p.roots ? p.airportName : `${p.airportName} (${p.airport})`;
  const mail = email && `mailto:${email}?subject=${encodeURIComponent(`Package enquiry: ${p.title}`)}&body=${encodeURIComponent(
    `Package: ${p.title} (${pl(p.days, 'day')})\nTravellers: ${whoLabel(s)}, ${s.mode === 'group' ? 'small group' : pl(s.people, 'person')}\nEstimate shown: ${money(pr.per)} per person\nPreferred dates: \nPhone or WhatsApp: \n`)}`;
  const rootsExtra = s.who === 'diaspora' && !p.roots ? price(A, p, s, true).total - pr.total : 0;
  return (
    <article className={`pk-card${p.diaspora ? ' pk-card--roots' : ''}`} id={`pk-${p.id}`}>
      <div className="pk-top">
        <span className="pk-days">{pl(p.days, 'day')}</span>
        <h3>{p.title}</h3>
        <p className="pk-ta" lang="ta">{p.ta}</p>
        <p className="pk-sum">{p.summary}</p>
      </div>
      <div className="pk-price">
        <strong>{roundPer(pr.per)}</strong>
        <span>{s.mode === 'group' ? ' per person, small group' : ' per person'}</span>
        <PerPerson per={pr.per} s={s} />
        <small>{s.mode === 'group' ? `Shared with others: a group of ${pr.n}, twin share. Leaves when the group fills.` : `${money(pr.total)} for ${pl(pr.n, 'person')}`}</small>
      </div>
      <ul className="pk-inc">
        <li>{p.days > 1 ? `${pl(p.days - 1, 'night')} in budget hotels, twin share` : 'Day trip, no hotel'}</li>
        <li>Breakfast, lunch and dinner</li>
        <li>{`Pickup and drop: ${s.who === 'india' ? `${p.rail} or ${gw}` : gw}`}</li>
        <li>Payana Nanbar with you all the time</li>
        <li>Entry tickets</li>
      </ul>
      <details className="pk-more">
        <summary>Day-by-day plan and price breakdown</summary>
        <ol className="pk-plan">
          {p.plan.map((d, i) => (
            <li key={i}>
              <b>{`Day ${i + 1}. ${d.title}`}</b>
              {d.stops.length ? <ul className="pk-stops">{d.stops.map((id) => <li key={id}><a href={PLACE(id)}>{names[id] || id}</a></li>)}</ul> : null}
              {d.night ? <small>{`Night: ${d.night}`}</small> : null}
            </li>
          ))}
        </ol>
        <Breakdown pr={pr} s={s} />
        <p className="note">{`Flights to Tamil Nadu are not included. Prices are GST-inclusive planning estimates. ${s.who !== 'india' ? `Exchange rates as of ${RATES_AS_OF}.` : ''}`}</p>
      </details>
      <p className="pk-ttdc"><b>Compare: </b>{p.ttdc}</p>
      {rootsExtra ? (
        <p className="pk-roots"><b>Add a roots day: </b>{`+${money(rootsExtra)} for your group. A day in your ancestral village with an Ooru Nanbar and a pongal at your Kuladeivam temple. `}<a href="roots.html">Find your roots →</a></p>
      ) : null}
      <div className="pk-actions">
        {mail ? <a className="btn btn--sm" href={mail}>Ask for this package</a> : null}
        {p.roots ? null : <a className="btn btn--sm btn--ghost" href="#build" onClick={() => onCustomise(p)}>Change the places</a>}
        {s.who !== 'india' ? <a className="btn btn--sm btn--ghost" href="#flights" onClick={() => onFlights(p.airport)}>{`Flights to ${p.airport}`}</a> : null}
      </div>
    </article>
  );
}

function TripPlan({ picks, start, A, s, areaName, email }) {
  const plan = useMemo(() => planTrip(picks, start), [picks, start]);
  if (!plan) return null;
  const days = plan.days.length;
  const pr = price(A, { days, km: plan.km, tickets: { in: plan.ticketsIn, fx: plan.ticketsFx } }, s);
  const driveH = plan.days.reduce((t, d) => t + d.driveH, 0);
  const travelDays = plan.days.filter((d) => d.driveH >= 5).length;
  const dayTitle = (d) => {
    const areas = [...new Set(d.stops.filter((x) => !x.final && !x.via).map((x) => areaName(x.place)))].join(' and ');
    const onRoad = d.driveH >= 5;
    return areas ? `${areas}${onRoad ? ', with a long drive' : ''}` : onRoad ? 'On the road' : 'Drop';
  };
  const spread = plan.longestLeg.km;
  const verdict = spread > 300
    ? `Your places are far apart. The longest drive, ${plan.longestLeg.from} to ${plan.longestLeg.to}, is about ${Math.round(spread / 10) * 10} km${travelDays ? `, and ${travelDays} of the ${days} days are mostly driving` : ''}. The extra days, hotel nights and fuel are in the price below.`
    : spread > 120
      ? `Your places are spread over one region. The longest drive is about ${Math.round(spread / 10) * 10} km, ${plan.longestLeg.from} to ${plan.longestLeg.to}.`
      : 'Your places are close together, so most of the day goes to seeing them, not driving.';
  const gw = (g) => (s.who === 'india' ? `${g.name} (${g.rail} or ${g.id} airport)` : `${g.name} airport (${g.id})`);
  const mail = email && `mailto:${email}?subject=${encodeURIComponent(`Custom trip: ${pl(days, 'day')}, ${pl(picks.length, 'place')}`)}&body=${encodeURIComponent(
    `Places: ${picks.map((p) => p.name).join(', ')}\nStart: ${plan.start.name}, end: ${plan.end.name}\nDays: ${days}, about ${Math.round(plan.km)} km\nTravellers: ${whoLabel(s)}, ${s.mode === 'group' ? 'small group' : pl(s.people, 'person')}\nEstimate shown: ${money(pr.per)} per person\nPreferred dates: \nPhone or WhatsApp: \n`)}`;
  return (
    <>
      <div className="pb-sum">
        <dl className="pb-stats">
          <div><dt>Days</dt><dd>{days}</dd></div>
          <div><dt>Driving</dt><dd>{`${Math.round(plan.km / 10) * 10} km`}</dd></div>
          <div><dt>On the road</dt><dd>{hm(driveH)}</dd></div>
          <div className="pb-per"><dt>{s.mode === 'group' ? 'Per person, small group' : 'Per person'}</dt><dd>{roundPer(pr.per)}<PerPerson per={pr.per} s={s} /></dd></div>
        </dl>
        <p className={`pb-verdict${spread > 300 ? ' is-far' : ''}`}>{verdict}</p>
      </div>
      <div className="pb-detail">
        <div>
          <h3>Day by day</h3>
          <p className="note">{`Pickup at ${gw(plan.start)}. Drop at ${gw(plan.end)}${plan.end.id === plan.start.id ? '' : ', the nearest to your last stop, so you do not drive back'}.`}</p>
          <ol className="pk-plan pb-plan">
            {plan.days.map((d, i) => (
              <li key={i}>
                <b>{`Day ${i + 1}. ${dayTitle(d)}`}</b>
                <ul className="pk-stops">
                  {d.stops.map((x, j) => (
                    <li key={j}>
                      {x.final ? `Drop at ${x.place.name}${s.who === 'india' ? '' : ' airport'}` : x.via ? `Drive towards ${x.place.name}` : <a href={PLACE(x.place.id)}>{x.place.name}</a>}
                      <small>{x.km < 1 ? ' · next door' : ` · ${Math.round(x.km)} km, ${hm(x.hours)}${x.travel ? ' on the road' : ''}`}</small>
                    </li>
                  ))}
                </ul>
                <small>{`${Math.round(d.km)} km · ${hm(d.driveH)} driving${d.night ? ` · Night: ${d.night}` : ''}`}</small>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3>How the price is worked out</h3>
          <Breakdown pr={pr} s={s} />
          <p className="note">{`Planned at about 45 km/h door to door and up to 9 hours a day of driving and visiting. Ticket prices use ${fxTickets(s) ? 'foreigner' : 'Indian'} rates. Flights are not included. A planning estimate, not a quote.`}</p>
          <div className="pk-actions">{mail ? <a className="btn" href={mail}>Ask for this trip</a> : null}</div>
        </div>
      </div>
    </>
  );
}

function Builder({ A, s, places, cities, picks, setPicks, start, setStart, qRef }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [area, setArea] = useState('');
  const city = useMemo(() => new Map([...cities.map((c) => [c.id, c.name]), ['madurai', 'Madurai']]), [cities]);
  const areaOf = (p) => p.city || 'madurai';
  const areaName = (p) => city.get(areaOf(p)) || 'Madurai';
  const chosen = new Set(picks.map((p) => p.id));
  const needle = q.trim().toLowerCase();
  const hits = places.filter((p) => (!area || areaOf(p) === area) && (!needle || `${p.name} ${areaName(p)} ${TYPE_LABEL[p.type] || ''}`.toLowerCase().includes(needle)));
  const shown = hits.slice(0, 12);
  const full = picks.length >= MAX_PICKS;
  const add = (p) => { if (!full && !chosen.has(p.id)) setPicks([...picks, p]); };
  const remove = (id) => setPicks(picks.filter((p) => p.id !== id));
  return (
    <section className="pk-build" id="build" aria-labelledby="build-title">
      <div className="section-head">
        <p className="eyebrow">{t("Build your own trip", "உங்கள் பயணத்தை நீங்களே அமையுங்கள்")}</p>
        <h2 id="build-title">{t("Pick the places, we plan the days and the price", "நீங்கள் பார்க்க விரும்பும் இடங்களைத் தேர்ந்தெடுங்கள்")}</h2>
        <p className="lead">{t("Add the places you want to see. We put them in the order with the least driving, split them into days and price the trip the same way as the packages above. Places close together cost less; the two ends of the state add driving days and kilometres, and the price shows it.", "இடங்களைச் சேர்த்தால், குறைந்த தூரப் பாதையில் நாள் வாரியாகத் திட்டமிட்டு விலையைக் காட்டுகிறோம். அருகிலுள்ள இடங்கள் குறைந்த செலவு; மாநிலத்தின் இரு முனைகள் என்றால் பயண நாள்களும் கிலோமீட்டர்களும் கூடும்.")}</p>
      </div>
      <div className="pb-grid">
        <div className="panel pb-pick">
          <div className="pb-search">
            <div className="field"><label htmlFor="pb-q">{t("Search places", "இடத்தைத் தேடுங்கள்")}</label><input id="pb-q" ref={qRef} type="search" placeholder="Temple, palace, beach, town…" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="field"><label htmlFor="pb-area">{t("Area", "பகுதி")}</label>
              <select id="pb-area" value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="">All of Tamil Nadu</option>
                {[...city].sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select></div>
          </div>
          <ul className="pb-results" id="pb-results" aria-live="polite" aria-label="Matching places">
            {shown.map((p) => (
              <li key={p.id}>
                <span className="pb-name"><b>{p.name}</b><small>{`${TYPE_LABEL[p.type] || 'Place'} · ${areaName(p)}`}</small></span>
                {chosen.has(p.id)
                  ? <button className="btn btn--sm btn--ghost" type="button" data-del={p.id} aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}>Added ✓</button>
                  : <button className="btn btn--sm" type="button" data-add={p.id} disabled={full} aria-label={`Add ${p.name}`} onClick={() => add(p)}>Add</button>}
              </li>
            ))}
            {places.length && hits.length > shown.length ? <li className="pb-more">{`${hits.length - shown.length} more. Type a name or pick an area to narrow the list.`}</li> : null}
            {places.length && !hits.length ? <li className="pb-more">No place matches. Try a town name, or “temple”.</li> : null}
          </ul>
        </div>
        <div className="panel pb-chosen">
          <div className="pb-head">
            <h3>Your places <span id="pb-count">{picks.length ? `(${picks.length}${full ? ', the most for one trip' : ''})` : ''}</span></h3>
            {picks.length ? <button className="btn btn--sm btn--ghost" type="button" id="pb-clear" onClick={() => { setPicks([]); qRef.current?.focus(); }}>Clear all</button> : null}
          </div>
          <ul className="pb-chips" id="pb-chips" aria-label="Chosen places">
            {picks.length ? picks.map((p) => (
              <li key={p.id}><span>{p.name}<small>{areaName(p)}</small></span><button type="button" className="pb-x" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}>×</button></li>
            )) : <li className="pb-empty">Nothing added yet. Search on the left, or press “Change the places” on any package to start from its plan.</li>}
          </ul>
          <div className="field"><label htmlFor="pb-start">{t("Start from", "எங்கிருந்து தொடங்குவது")}</label>
            <select id="pb-start" value={start} onChange={(e) => setStart(e.target.value)}>
              <option value="">Nearest airport or station to my places</option>
              {GATEWAYS.map((g) => <option key={g.id} value={g.id}>{`${g.name} (${g.id})`}</option>)}
            </select></div>
        </div>
      </div>
      <div className="pb-out" id="pb-out" aria-live="polite">
        <TripPlan picks={picks} start={start} A={A} s={s} areaName={areaName} email={s.email} />
      </div>
    </section>
  );
}

/** Rough road time between two airports: straight line × 1.1, at 58 km/h. */
function drive(a, b) {
  if (a === b) return 'Your package starts here';
  const [, la1, lo1] = AIRPORTS[a], [, la2, lo2] = AIRPORTS[b];
  const r = Math.PI / 180, x = (lo2 - lo1) * r * Math.cos(((la1 + la2) / 2) * r), y = (la2 - la1) * r;
  const km = Math.hypot(x, y) * 6371 * 1.1, mins = Math.round((km / 58) * 60 / 15) * 15;
  return `${Math.round(km / 10) * 10} km drive, about ${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
}

function Flights({ s, to, setTo, fromRef, hidden }) {
  const t = useT();
  const [from, setFrom] = useState('');
  const [month, setMonth] = useState('');
  const [months, setMonths] = useState([]);
  const [origins, setOrigins] = useState([]);
  const [res, setRes] = useState(null); // { state: 'loading' | 'error' | 'done', data }
  const run = useRef(0);
  const asked = useRef(false);
  const gf = (f, t) => `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights to ${t} from ${f}${month ? ` in ${month}` : ''}`)}&curr=${s.cur === 'INR' ? 'INR' : s.cur}`;
  const fareText = (inr) => (s.cur === 'INR' ? money(inr) : `${money(inr, s.cur)} · ${money(inr)}`);

  useEffect(() => {
    // Months depend on today's date, so they are filled in the browser, not at build time.
    const now = new Date();
    setMonths(Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() + i, 1).toLocaleString('en', { month: 'long', year: 'numeric' })));
    import('../../../src/assets/js/modules/fares.js').then((m) => m.sampleOrigins()).then(setOrigins).catch(() => {});
  }, []);

  async function compare() {
    if (!from.trim()) { setRes(null); return; }
    asked.current = true;
    const id = ++run.current;
    setRes({ state: 'loading' });
    try {
      const { getFares, sampleOrigins } = await import('../../../src/assets/js/modules/fares.js');
      const data = await getFares(from.trim(), month);
      if (data.unknown) data.known = await sampleOrigins();
      if (id === run.current) setRes({ state: 'done', data });
    } catch (err) {
      console.error(err);
      if (id === run.current) setRes({ state: 'error' });
    }
  }
  // Re-run when the destination, month or currency changes after a first search.
  useEffect(() => { if (asked.current) compare(); }, [to, month, s.cur]); // eslint-disable-line react-hooks/exhaustive-deps

  let result = null;
  if (res?.state === 'loading') result = <p className="note">Comparing fares…</p>;
  else if (res?.state === 'error') result = <p className="note">Fares could not load just now. <a href={gf(from, to)} target="_blank" rel="noopener">Check on Google Flights →</a></p>;
  else if (res?.state === 'done' && res.data.unknown) result = <p className="note">{`The sample fares cover ${res.data.known.join(', ')}. For ${from}, `}<a href={gf(from, to)} target="_blank" rel="noopener">check Google Flights →</a></p>;
  else if (res?.state === 'done') {
    const { data } = res;
    const cheapest = data.fares[0]?.price;
    result = (
      <>
        <p className={`note fly-src${data.live ? '' : ' is-sample'}`}>{data.live
          ? 'Live fares at the time of search. Prices change by the hour; confirm on the airline or booking site before you pay.'
          : 'Sample fares for this prototype, not live prices. Live fares need a fare service connected to this page; until then, use the Google Flights links to see today\'s prices.'}</p>
        <div className="fly-table-wrap"><table className="fly-table">
          <caption>{`One-way economy from ${data.origin || from}${month ? `, ${month}` : ''}, cheapest first`}</caption>
          <thead><tr><th scope="col">Land at</th><th scope="col">Fare</th><th scope="col">Stops</th><th scope="col">{`To ${AIRPORTS[to][0]}`}</th><th scope="col"><span className="sr-only">Book</span></th></tr></thead>
          <tbody>
            {data.fares.filter((f) => AIRPORTS[f.to]).map((f) => (
              <tr key={f.to} className={f.price === cheapest ? 'is-best' : undefined}>
                <th scope="row">{`${AIRPORTS[f.to][0]} (${f.to})`}{f.price === cheapest ? <span className="fly-tag">Cheapest</span> : null}{f.to === to && f.price !== cheapest ? <span className="fly-tag fly-tag--near">Closest</span> : null}</th>
                <td className="fly-price">{fareText(f.price)}{f.price !== cheapest ? <small>{`+${money(f.price - cheapest)}`}</small> : null}</td>
                <td>{f.stops ? `${f.stops} stop${f.stops > 1 ? 's' : ''}` : 'Direct'}{f.airline ? ` · ${f.airline}` : ''}</td>
                <td>{drive(f.to, to)}</td>
                <td><a href={gf(data.origin || from, f.to)} target="_blank" rel="noopener">Book on Google Flights</a></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </>
    );
  }

  return (
    <section className="pk-flights" id="flights" aria-labelledby="flights-title" hidden={hidden}>
      <div className="section-head">
        <p className="eyebrow">{t("Flights", "விமானக் கட்டணம்")}</p>
        <h2 id="flights-title">{t("Find a fair flight fare", "மலிவான விமானச் சீட்டைக் கண்டுபிடிக்க")}</h2>
        <p className="lead">{t("Tell us where you fly from. We compare the fare to every Tamil Nadu airport and show the cheapest first, with the drive to your package.", "நீங்கள் புறப்படும் நகரிலிருந்து தமிழ்நாட்டின் ஒவ்வொரு விமான நிலையத்துக்குமான கட்டணத்தை ஒப்பிட்டு, மலிவானதைக் காட்டுகிறோம்.")}</p>
      </div>
      <form className="panel pk-flyform" id="pk-fly" onSubmit={(e) => { e.preventDefault(); compare(); }}>
        <div className="field"><label htmlFor="fly-from">{t("Flying from", "எங்கிருந்து")}</label><input id="fly-from" ref={fromRef} list="fly-origins" placeholder="Singapore, Dubai, London…" autoComplete="off" required value={from} onChange={(e) => setFrom(e.target.value)} /><datalist id="fly-origins">{origins.map((o) => <option key={o} value={o} />)}</datalist></div>
        <div className="field"><label htmlFor="fly-to">{t("Your package starts near", "உங்கள் தொகுப்பு தொடங்கும் இடம்")}</label>
          <select id="fly-to" value={to} onChange={(e) => setTo(e.target.value)}>
            {Object.entries(AIRPORTS).map(([code, [name]]) => <option key={code} value={code}>{`${name} (${code})${code === 'TRV' ? ', for Kanyakumari' : ''}`}</option>)}
          </select></div>
        <div className="field"><label htmlFor="fly-month">{t("Month", "மாதம்")}</label>
          <select id="fly-month" value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">Any month</option>
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select></div>
        <button className="btn" type="submit">{t("Compare fares", "கட்டணங்களை ஒப்பிடுக")}</button>
      </form>
      <div className="fly-result" id="fly-result" aria-live="polite">{result}</div>
    </section>
  );
}

// Static: who the Payana Nanbar is. In the tree only so it keeps its place between builder and flights.
function Companion() {
  const t = useT();
  return (
    <section className="pk-nanbar" id="companion" aria-labelledby="companion-title">
      <div className="section-head">
        <p className="eyebrow">{t("Payana Nanbar · your travel companion", "பயண நண்பர்")}</p>
        <h2 id="companion-title">{t("One reliable person with you, all the time", "முழு நேரமும் உங்களுடன் ஒரு நம்பகமான நபர்")}</h2>
        <p className="lead">{t("From the moment you are picked up to the moment you are dropped, one named person travels with you, guides you and handles any emergency.", "வழிகாட்டவும் அவசர நேரத்தில் உதவவும், அழைத்துச் செல்வதிலிருந்து விடைபெறும் வரை ஒருவர் உங்களுடனே இருப்பார்.")}</p>
      </div>
      <ul className="pk-checks">
        <li><b>{t("Verified", "சரிபார்க்கப்பட்டவர்")}</b><span>{t("Police verification, government ID and reviews from past travellers, the same five checks as an Ooru Nanbar.", "காவல்துறைச் சரிபார்ப்பு, அடையாள அட்டை, முந்தைய பயணிகளின் மதிப்பீடு.")}</span></li>
        <li><b>{t("First-aid trained", "முதலுதவிப் பயிற்சி")}</b><span>{t("Carries a first-aid kit and knows the nearest hospital in every town on your route.", "முதலுதவிப் பெட்டியுடன்; ஒவ்வொரு ஊரிலும் அருகிலுள்ள மருத்துவமனை தெரியும்.")}</span></li>
        <li><b>{t("Speaks your language", "உங்கள் மொழியில்")}</b><span>{t("Tamil and English, and Hindi, Telugu, Kannada or Malay on request.", "தமிழ், ஆங்கிலம், தேவைப்பட்டால் இந்தி, தெலுங்கு, கன்னடம், மலாய்.")}</span></li>
        <li><b>{t("24-hour contact", "24 மணி நேரத் தொடர்பு")}</b><span>{t("Stays at or near your hotel and answers the phone at night. A Roots duty manager backs them up.", "இரவிலும் ஒரு தொலைபேசி அழைப்பில்; ஹோட்டல் அருகிலேயே தங்குவார்.")}</span></li>
        <li><b>{t("Safety first", "பாதுகாப்பு முதலில்")}</b><span>{t("A woman companion on request for families and women travelling alone. Daily check-in message to someone at home, if you want.", "குடும்பங்களுக்கும் தனியாகப் பயணிக்கும் பெண்களுக்கும் பெண் துணை கிடைக்கும்.")}</span></li>
      </ul>
      <p className="note">Emergency numbers in India: <b>112</b> (all emergencies), <b>108</b> (ambulance), <b>1363</b> (India tourist helpline). <a href="health.html">Hospitals and safety, city by city →</a></p>
    </section>
  );
}

export default function Packages({ data, names, email }) {
  const A = data.assumptions;
  const [s, setS] = useState({ who: 'india', mode: 'group', people: 2, oci: true, cur: 'INR', len: 'all', email });
  const [places, setPlaces] = useState([]);
  const [cities, setCities] = useState([]);
  const [picks, setPicks] = useState([]);
  const [start, setStart] = useState('');
  const [flyTo, setFlyTo] = useState('MAA');
  const qRef = useRef(null);
  const fromRef = useRef(null);
  const set = (patch) => setS((old) => ({ ...old, ...patch }));
  const [lang, setLang] = useState('en');
  const t = (en, ta) => (lang === 'ta' && ta ? ta : en);

  useEffect(() => {
    // ?who= is read after hydration so the server and browser render the same first page.
    if (document.documentElement.dataset.lang === 'ta') setLang('ta');
    const who = new URLSearchParams(location.search).get('who');
    if (['intl', 'diaspora'].includes(who)) set({ who, cur: 'USD' });
    // The full place list (240 KB) is only needed for the builder, so it loads after first paint.
    fetch(new URL('data/places.json', document.baseURI)).then((r) => r.json()).then((d) => {
      setPlaces(d.places.filter((p) => p.type !== 'stay' && Number.isFinite(p.lat) && Number.isFinite(p.lng)));
      setCities(d.cities);
    }).catch((err) => console.error(err));
  }, []);

  const chooseWho = (who) => set({ who, cur: who === 'india' ? 'INR' : s.cur === 'INR' ? 'USD' : s.cur, len: s.len === 'roots' && who !== 'diaspora' ? 'all' : s.len });
  const list = data.packages.filter((p) => !p.diaspora || s.who === 'diaspora').sort((a, b) => (b.diaspora ? 1 : 0) - (a.diaspora ? 1 : 0) || a.days - b.days);
  const shown = list.filter((p) => s.len === 'all' || (s.len === 'roots' ? p.diaspora : !p.diaspora && String(p.days) === s.len));
  const customise = (p) => {
    const ids = p.plan.flatMap((d) => d.stops);
    setPicks(ids.map((id) => places.find((x) => x.id === id)).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).slice(0, MAX_PICKS));
    setStart(GATEWAYS.some((g) => g.id === p.airport) ? p.airport : '');
  };
  const flightsTo = (code) => { setFlyTo(code); if (!fromRef.current?.value.trim()) setTimeout(() => fromRef.current?.focus(), 0); };

  return (
    <Lang.Provider value={lang}>
      <form className="panel pk-form" id="pk-form" aria-label="Who is travelling" onSubmit={(e) => e.preventDefault()}>
        <fieldset className="pk-who">
          <legend>{t("Who is travelling?", "யார் பயணம் செய்கிறார்கள்?")}</legend>
          {WHO.map(([v, b, bt, sm, st]) => (
            <label key={v}><input type="radio" name="who" value={v} checked={s.who === v} onChange={() => chooseWho(v)} /> <span><b>{t(b, bt)}</b><small>{t(sm, st)}</small></span></label>
          ))}
        </fieldset>
        <div className="field"><label htmlFor="pk-mode">{t("Travel style", "பயண வகை")}</label>
          <select id="pk-mode" value={s.mode} onChange={(e) => set({ mode: e.target.value })}><option value="group">Small group: join others (cheapest)</option><option value="private">Private: just your group</option></select></div>
        <div className="field" id="pk-people-f" hidden={s.mode === 'group'}><label htmlFor="pk-people">{t("People", "நபர்கள்")}</label>
          <select id="pk-people" value={s.people} onChange={(e) => set({ people: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
        <div className="field" id="pk-cur-f" hidden={s.who === 'india'}><label htmlFor="pk-cur">{t("Also show in", "நாணயம்")}</label>
          <select id="pk-cur" value={s.cur} onChange={(e) => set({ cur: e.target.value })}>{Object.entries(CURRENCIES).map(([code, c]) => <option key={code} value={code}>{`${code} · ${c.name}`}</option>)}</select></div>
        <label className="pk-oci" id="pk-oci-f" hidden={s.who !== 'diaspora'}><input type="checkbox" id="pk-oci" checked={s.oci} onChange={(e) => set({ oci: e.target.checked })} /> <span>{t("We hold OCI cards (Indian ticket rates at monuments)", "OCI அட்டை உள்ளது (நினைவுச் சின்னங்களில் இந்தியக் கட்டணம்)")}</span></label>
      </form>
      <p className="note pk-whonote" id="pk-whonote" aria-live="polite">{WHO_NOTE[s.who]}</p>

      <fieldset className="pk-len" id="pk-len">
        <legend>{t("Trip length", "பயண நாள்கள்")}</legend>
        {LENGTHS.map(([v, en, tl]) => (
          <label key={v} hidden={v === 'roots' && s.who !== 'diaspora'}><input type="radio" name="len" value={v} checked={s.len === v} onChange={() => set({ len: v })} /> <span>{t(en, tl)}</span></label>
        ))}
      </fieldset>

      <section className="pk-list" id="pk-list" aria-live="polite" aria-label="Packages">
        <p className="pk-count">{`${shown.length} ${shown.length === 1 ? 'package' : 'packages'}${s.len === 'all' && shown.length > 1 ? ', shortest first' : ''}`}</p>
        <div className="pk-grid">
          {shown.map((p) => <PackageCard key={p.id} p={p} A={A} s={s} names={names} email={email} onCustomise={customise} onFlights={flightsTo} />)}
        </div>
      </section>

      <Builder A={A} s={s} places={places} cities={cities} picks={picks} setPicks={setPicks} start={start} setStart={setStart} qRef={qRef} />
      <Companion />
      <Flights s={s} to={flyTo} setTo={setFlyTo} fromRef={fromRef} hidden={s.who === 'india'} />
    </Lang.Provider>
  );
}
