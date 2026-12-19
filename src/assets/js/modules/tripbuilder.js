// Build-your-own package: turn a set of chosen places into a day-by-day plan.
//
// 1. Start at the airport or station the traveller picks (or the one nearest their places).
// 2. Order the stops for the least driving: nearest-next, then 2-opt swaps, ending at the airport nearest
//    the last stop (no need to drive back across the state just to fly home).
// 3. Pack the route into days: about 9 hours of driving and visiting a day, at most 6 hours at the wheel.
//    A drive too long for one day becomes a travel day. Nearby places fit in fewer days; two ends of the
//    state add travel days and kilometres, and the price follows from those.
// Pure: no DOM, no clock.

const R = 6371;
const ROAD = 1.25;          // roads are about a quarter longer than the straight line
const SPEED = 45;           // km/h door to door on Tamil Nadu roads, towns and ghats included
const DAY_HOURS = 9;        // driving plus visiting in a comfortable day
const DRIVE_HOURS = 6;      // most time at the wheel on a sightseeing day
const TRAVEL_HOURS = 8;     // most time at the wheel on a travel day
export const KM_PER_DAY = 250; // what a day's cab hire covers

// Time at each kind of place, in hours.
const VISIT = { temple: 2, heritage: 1.5, nature: 2.5, meal: 1, sweet: 0.5, drink: 0.5, dress: 1, jewel: 1, homeware: 1, market: 1, grocery: 0.75, vegetable: 0.75, stay: 0 };
// Entry tickets per person, rupees: Indian rate and foreigner rate (ASI monuments charge foreigners far more).
const TICKET = { temple: [50, 50], heritage: [40, 300], nature: [50, 150] };

// Where the trip can begin and end: airports, with a main railway station for travellers from India.
export const GATEWAYS = [
  { id: 'MAA', name: 'Chennai', rail: 'Chennai Central or Egmore', lat: 12.99, lng: 80.17 },
  { id: 'TRZ', name: 'Tiruchirappalli', rail: 'Tiruchirappalli Jn', lat: 10.765, lng: 78.71 },
  { id: 'IXM', name: 'Madurai', rail: 'Madurai Jn', lat: 9.834, lng: 78.093 },
  { id: 'CJB', name: 'Coimbatore', rail: 'Coimbatore Jn', lat: 11.03, lng: 77.043 },
  { id: 'TCR', name: 'Thoothukudi', rail: 'Thoothukudi', lat: 8.724, lng: 78.026 },
  { id: 'TRV', name: 'Thiruvananthapuram', rail: 'Nagercoil Jn', lat: 8.482, lng: 76.92 }
];

// Towns to name the night's stop after.
export const TOWNS = [
  ['Chennai', 13.08, 80.27], ['Mamallapuram', 12.62, 80.19], ['Kanchipuram', 12.83, 79.70], ['Trichy', 10.80, 78.69],
  ['Thanjavur', 10.787, 79.138], ['Kumbakonam', 10.96, 79.38], ['Madurai', 9.925, 78.12], ['Karaikudi', 10.07, 78.78],
  ['Rameswaram', 9.29, 79.31], ['Thoothukudi', 8.79, 78.13], ['Tirunelveli', 8.71, 77.76], ['Kanyakumari', 8.08, 77.54],
  ['Coimbatore', 11.0, 76.96], ['Ooty', 11.41, 76.70], ['Kodaikanal', 10.238, 77.489], ['Dindigul', 10.36, 77.98], ['Palani', 10.45, 77.52]
];

/** Road kilometres between two points. */
export function roadKm(a, b) {
  const r = Math.PI / 180;
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r;
  return Math.hypot(x, y) * R * ROAD;
}
const nearest = (p, list) => list.reduce((best, q) => (roadKm(p, q) < roadKm(p, best) ? q : best));
export const townOf = (p) => nearest(p, TOWNS.map(([name, lat, lng]) => ({ name, lat, lng }))).name;
export const nearestGateway = (p) => nearest(p, GATEWAYS);

function routeKm(start, order, end) {
  let km = 0, at = start;
  for (const p of order) { km += roadKm(at, p); at = p; }
  return km + roadKm(at, end(at));
}

/** Order the places for the least driving from start, finishing at the airport nearest the last stop. */
function orderStops(start, places) {
  const end = nearestGateway;
  const left = [...places], order = [];
  let at = start;
  while (left.length) {
    let bi = 0;
    for (let i = 1; i < left.length; i++) if (roadKm(at, left[i]) < roadKm(at, left[bi])) bi = i;
    at = left.splice(bi, 1)[0];
    order.push(at);
  }
  // 2-opt: reverse any stretch that shortens the whole drive, until nothing does.
  let best = routeKm(start, order, end), improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < order.length - 1; i++) for (let j = i + 1; j < order.length; j++) {
      const next = [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)];
      const km = routeKm(start, next, end);
      if (km < best - 0.5) { order.splice(0, order.length, ...next); best = km; improved = true; }
    }
  }
  return order;
}

/** Split an ordered route into days. */
function pack(start, order) {
  const end = nearestGateway(order.at(-1));
  const days = [];
  let day = { stops: [], hours: 0, driveH: 0, km: 0 };
  const newDay = () => { days.push(day); day = { stops: [], hours: 0, driveH: 0, km: 0 }; };
  let at = start, longestLeg = { km: 0 };
  const legs = [...order.map((p) => ({ place: p })), { place: end, final: true }];
  for (const leg of legs) {
    const km = roadKm(at, leg.place), h = km / SPEED, visit = leg.final ? 0 : VISIT[leg.place.type] ?? 1;
    if (km > longestLeg.km) longestLeg = { km, from: at.name, to: leg.place.name };
    if (h <= DRIVE_HOURS) {
      if (day.stops.length && (day.hours + h + visit > DAY_HOURS || day.driveH + h > DRIVE_HOURS)) newDay();
      day.stops.push({ place: leg.place, km, hours: h, visit, final: leg.final });
      day.hours += h + visit; day.driveH += h; day.km += km;
      at = leg.place;
      continue;
    }
    // A long drive: up to 8 hours at the wheel a day, starting with whatever is left of today,
    // with a night in the town on the way.
    let left = h;
    while (left > 0.01) {
      const cap = Math.min(TRAVEL_HOURS - day.driveH, DAY_HOURS + 1 - day.hours);
      if (cap < 1.5) { newDay(); continue; }
      const part = Math.min(left, cap), done = h - left + part, f = done / h, arrive = part === left;
      const via = arrive ? leg.place : { name: townOf({ lat: at.lat + (leg.place.lat - at.lat) * f, lng: at.lng + (leg.place.lng - at.lng) * f }) };
      day.stops.push({ place: via, km: km * (part / h), hours: part, travel: true, via: !arrive, final: arrive && leg.final });
      day.hours += part; day.driveH += part; day.km += km * (part / h);
      left -= part;
      if (!arrive) { day.viaNight = via.name; newDay(); }
      else if (!leg.final) day.hours += visit;
    }
    at = leg.place;
  }
  if (day.stops.length) days.push(day);
  // The drop at the airport rides on the last day when it is short; never a day of its own under 2 hours.
  if (days.length > 1 && days.at(-1).stops.length === 1 && days.at(-1).stops[0].final && days.at(-1).driveH < 2) {
    const tail = days.pop(); const last = days.at(-1);
    last.stops.push(...tail.stops); last.km += tail.km; last.driveH += tail.driveH; last.hours += tail.hours;
  }
  days.forEach((d, i) => {
    const lastPlace = [...d.stops].reverse().find((s) => !s.final && !s.via)?.place;
    d.night = i === days.length - 1 ? '' : d.viaNight || (lastPlace ? townOf(lastPlace) : '');
  });
  return { start, end, days, km: days.reduce((s, d) => s + d.km, 0), longestLeg };
}

/**
 * Plan a trip through the chosen places.
 * @param places [{id, name, type, lat, lng}]
 * @param startId a GATEWAYS id, or '' to try every one and keep the trip with the fewest days, then the least driving
 * @returns {start, end, days: [{stops:[{place, km, hours, travel, via, final}], km, driveH, night}], km, ticketsIn, ticketsFx, longestLeg}
 */
export function planTrip(places, startId = '') {
  if (!places.length) return null;
  const starts = GATEWAYS.some((g) => g.id === startId) ? GATEWAYS.filter((g) => g.id === startId) : GATEWAYS;
  const best = starts.map((g) => pack(g, orderStops(g, places)))
    .reduce((a, b) => (b.days.length < a.days.length || (b.days.length === a.days.length && b.km < a.km - 1) ? b : a));
  const tix = (k) => places.reduce((s, p) => s + (TICKET[p.type]?.[k] || 0), 0);
  return { ...best, ticketsIn: tix(0), ticketsFx: tix(1) };
}
