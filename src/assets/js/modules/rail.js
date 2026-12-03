/**
 * Chennai suburban rail, MRTS and Metro stations, for "nearest station" notes on Chennai places.
 * Coordinates are approximate (platform midpoints from public maps); good to a couple of hundred metres.
 * Lines: South (Beach–Tambaram–Chengalpattu), MRTS (Beach–Velachery), West (Central–Tiruvallur–Arakkonam–Tiruttani),
 * North (Central–Gummidipoondi), Metro Blue (Wimco Nagar–Airport), Metro Green (Central–St Thomas Mount).
 */
import { distanceKm, formatKm } from './geo.js';

const S = (name, line, lat, lng) => ({ name, line, lat, lng });

export const STATIONS = [
  // South line
  S('Chennai Beach', 'South line · MRTS', 13.0920, 80.2920), S('Chennai Fort', 'South line · MRTS', 13.0838, 80.2861),
  S('Chennai Park', 'South line', 13.0797, 80.2737), S('Chennai Egmore', 'South line', 13.0782, 80.2610),
  S('Chetpet', 'South line', 13.0715, 80.2410), S('Nungambakkam', 'South line', 13.0587, 80.2337),
  S('Kodambakkam', 'South line', 13.0516, 80.2266), S('Mambalam', 'South line', 13.0377, 80.2295),
  S('Saidapet', 'South line', 13.0236, 80.2235), S('Guindy', 'South line', 13.0088, 80.2204),
  S('St Thomas Mount', 'South line · Metro', 12.9953, 80.1996), S('Meenambakkam', 'South line', 12.9877, 80.1752),
  S('Tirusulam (Airport)', 'South line', 12.9822, 80.1661), S('Pallavaram', 'South line', 12.9676, 80.1491),
  S('Chromepet', 'South line', 12.9516, 80.1406), S('Tambaram', 'South line', 12.9249, 80.1175),
  S('Vandalur', 'South line', 12.8919, 80.0811), S('Guduvanchery', 'South line', 12.8453, 80.0606),
  S('Chengalpattu', 'South line', 12.6939, 79.9757),
  // MRTS
  S('Park Town', 'MRTS', 13.0810, 80.2754), S('Chintadripet', 'MRTS', 13.0727, 80.2724),
  S('Chepauk', 'MRTS', 13.0628, 80.2797), S('Thiruvallikeni', 'MRTS', 13.0573, 80.2793),
  S('Light House', 'MRTS', 13.0405, 80.2747), S('Thirumylai', 'MRTS', 13.0333, 80.2681),
  S('Mandaveli', 'MRTS', 13.0250, 80.2635), S('Kotturpuram', 'MRTS', 13.0158, 80.2547),
  S('Kasturba Nagar', 'MRTS', 13.0062, 80.2547), S('Indira Nagar', 'MRTS', 12.9953, 80.2530),
  S('Thiruvanmiyur', 'MRTS', 12.9873, 80.2509), S('Taramani', 'MRTS', 12.9858, 80.2448),
  S('Velachery', 'MRTS', 12.9786, 80.2187),
  // West and North lines
  S('Chennai Central', 'Suburban · Metro', 13.0827, 80.2757), S('Basin Bridge', 'West line', 13.0990, 80.2690),
  S('Perambur', 'West line', 13.1088, 80.2449), S('Villivakkam', 'West line', 13.1080, 80.2050),
  S('Ambattur', 'West line', 13.1145, 80.1544), S('Avadi', 'West line', 13.1149, 80.1003),
  S('Tiruvallur', 'West line', 13.1406, 79.9086), S('Thiruvalangadu', 'West line', 13.1195, 79.7702),
  S('Arakkonam', 'West line', 13.0839, 79.6705), S('Tiruttani', 'West line', 13.1765, 79.6180),
  S('Washermanpet', 'North line', 13.1103, 80.2854), S('Tondiarpet', 'North line', 13.1278, 80.2896),
  S('Tiruvottiyur', 'North line', 13.1597, 80.3009), S('Ennore', 'North line', 13.2160, 80.3184),
  S('Ponneri', 'North line', 13.3387, 80.1946), S('Kanchipuram', 'Chengalpattu–Arakkonam line', 12.8434, 79.7062),
  // Metro Blue
  S('Wimco Nagar', 'Metro Blue', 13.1840, 80.3080), S('Tiruvottiyur Theradi', 'Metro Blue', 13.1630, 80.3010),
  S('Tondiarpet', 'Metro Blue', 13.1250, 80.2890), S('Washermanpet', 'Metro Blue', 13.1080, 80.2830),
  S('Mannadi', 'Metro Blue', 13.0950, 80.2860), S('High Court', 'Metro Blue', 13.0876, 80.2853),
  S('Government Estate', 'Metro Blue', 13.0697, 80.2726), S('LIC', 'Metro Blue', 13.0640, 80.2650),
  S('Thousand Lights', 'Metro Blue', 13.0583, 80.2580), S('AG-DMS', 'Metro Blue', 13.0475, 80.2470),
  S('Teynampet', 'Metro Blue', 13.0410, 80.2440), S('Nandanam', 'Metro Blue', 13.0300, 80.2400),
  S('Saidapet', 'Metro Blue', 13.0230, 80.2280), S('Little Mount', 'Metro Blue', 13.0150, 80.2240),
  S('Guindy', 'Metro Blue', 13.0090, 80.2130), S('Alandur', 'Metro Blue · Green', 13.0040, 80.2010),
  S('Meenambakkam', 'Metro Blue', 12.9880, 80.1770), S('Chennai Airport', 'Metro Blue', 12.9817, 80.1640),
  // Metro Green
  S('Egmore', 'Metro Green', 13.0790, 80.2610), S('Nehru Park', 'Metro Green', 13.0790, 80.2500),
  S('Kilpauk', 'Metro Green', 13.0780, 80.2420), S('Pachaiyappa\'s College', 'Metro Green', 13.0760, 80.2320),
  S('Shenoy Nagar', 'Metro Green', 13.0790, 80.2250), S('Anna Nagar East', 'Metro Green', 13.0850, 80.2190),
  S('Anna Nagar Tower', 'Metro Green', 13.0850, 80.2090), S('Thirumangalam', 'Metro Green', 13.0850, 80.2010),
  S('Koyambedu', 'Metro Green', 13.0732, 80.1946), S('CMBT', 'Metro Green', 13.0690, 80.1950),
  S('Arumbakkam', 'Metro Green', 13.0620, 80.2110), S('Vadapalani', 'Metro Green', 13.0505, 80.2122),
  S('Ashok Nagar', 'Metro Green', 13.0350, 80.2120), S('Ekkattuthangal', 'Metro Green', 13.0190, 80.2060)
];

/** Within this distance a station is worth naming; beyond it the place relies on its own `rail` note. */
export const NEAR_KM = 3;

/** The nearest station to a point: { name, line, km }. */
export function nearestStation(pt) {
  let best = null;
  for (const s of STATIONS) {
    const km = distanceKm(pt, s);
    if (!best || km < best.km) best = { name: s.name, line: s.line, km };
  }
  return best;
}

/**
 * How to reach a Chennai-area place by train, or null when the place is not in the Chennai rail area.
 * Returns { name, line, km, how, short, long } for a station in reach, or { note, short, long } from the place's `rail` field.
 */
export function railFor(p) {
  if (p.city !== 'chennai') return null;
  if (p.rail) return { note: p.rail, short: p.rail.split(',')[0], long: p.rail };
  const s = nearestStation(p);
  if (!s || s.km > NEAR_KM) return null;
  const how = s.km <= 1.2 ? 'walk' : 'auto';
  return { ...s, how, short: `${s.name} · ${formatKm(s.km)}`, long: `${s.name} (${s.line}), ${formatKm(s.km)}, ${how === 'walk' ? 'a short walk' : 'an auto ride'}` };
}
