/**
 * Railway stations for "nearest station" notes: Chennai suburban rail, MRTS and Metro, and mainline stations elsewhere.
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

/** Mainline railway stations around the other Roots cities (Southern Railway). Approximate pins. */
const R = (name, lat, lng) => ({ name, line: 'railway station', lat, lng });
export const MAINLINE = [
  // Madurai and its day trips
  R('Madurai Junction', 9.9195, 78.1103), R('Koodal Nagar', 9.9580, 78.0900), R('Tirupparankundram', 9.8830, 78.0720),
  R('Thirumangalam', 9.8240, 77.9860), R('Sholavandan', 10.0170, 77.9640), R('Kodaikanal Road', 10.2410, 77.8890),
  R('Dindigul Junction', 10.3600, 77.9790), R('Palani', 10.4510, 77.5230), R('Virudhunagar Junction', 9.5870, 77.9580),
  R('Srivilliputhur', 9.5100, 77.6340), R('Karaikudi Junction', 10.0720, 78.7830), R('Sivaganga', 9.8470, 78.4830),
  R('Manamadurai Junction', 9.6970, 78.4520), R('Pudukkottai', 10.3830, 78.8210), R('Theni', 10.0140, 77.4760), R('Bodinayakkanur', 10.0100, 77.3500),
  // Trichy
  R('Tiruchchirappalli Junction', 10.7950, 78.6850), R('Tiruchchirappalli Fort', 10.8280, 78.6900), R('Palakkarai', 10.8100, 78.6920),
  R('Srirangam', 10.8580, 78.6900), R('Pichandarkovil', 10.8730, 78.7140), R('Lalgudi', 10.8720, 78.8170), R('Golden Rock', 10.7870, 78.7130),
  // Thanjavur and Kumbakonam
  R('Thanjavur Junction', 10.7790, 79.1400), R('Budalur', 10.7810, 78.9900), R('Papanasam', 10.9230, 79.2690),
  R('Swamimalai', 10.9580, 79.3260), R('Darasuram', 10.9500, 79.3580), R('Kumbakonam', 10.9500, 79.3870),
  R('Thiruvidaimarudur', 10.9960, 79.4510), R('Aduthurai', 11.0170, 79.4800), R('Mayiladuthurai Junction', 11.1020, 79.6520),
  R('Ariyalur', 11.1400, 79.0780), R('Nagapattinam', 10.7700, 79.8380), R('Velankanni', 10.6830, 79.8410),
  // Thoothukudi
  R('Thoothukudi', 8.8040, 78.1490), R('Tuticorin Melur', 8.8170, 78.1350), R('Maniyachi Junction', 8.8660, 77.9150),
  R('Kovilpatti', 9.1720, 77.8720), R('Tirunelveli Junction', 8.7280, 77.7120), R('Srivaikuntam', 8.6300, 77.9130),
  R('Alwarthirunagari', 8.6100, 77.9460), R('Nazareth', 8.5550, 77.9700), R('Arumuganeri', 8.5800, 78.0950),
  R('Kayalpattinam', 8.5690, 78.1200), R('Tiruchendur', 8.4970, 78.1180)
];

/** Within this distance a station is worth naming; beyond it the place relies on its own `rail` note. */
export const NEAR_KM = 3;

/** The nearest station to a point from a list: { name, line, km }. */
export function nearestStation(pt, list = STATIONS) {
  let best = null;
  for (const s of list) {
    const km = distanceKm(pt, s);
    if (!best || km < best.km) best = { name: s.name, line: s.line, km };
  }
  return best;
}

/**
 * How to reach a place by train: in Chennai the suburban, MRTS and Metro stations; elsewhere the mainline stations.
 * Returns { name, line, km, how, short, long, suburban } for a station in reach, { note, short, long } from the place's
 * own `rail` field, or null.
 */
export function railFor(p) {
  const suburban = p.city === 'chennai';
  if (p.rail) return { note: p.rail, short: `${p.rail.split(',')[0]} + ${/bus/.test(p.rail) ? 'bus' : 'auto'}`, long: p.rail, suburban };
  const s = nearestStation(p, suburban ? STATIONS : MAINLINE);
  if (!s || s.km > NEAR_KM) return null;
  const how = s.km <= 1.2 ? 'walk' : 'auto';
  const where = suburban ? `${s.name} (${s.line})` : `${s.name} ${s.line}`;
  return { ...s, how, suburban, short: `${s.name} · ${formatKm(s.km)}`, long: `${where}, ${formatKm(s.km)}, ${how === 'walk' ? 'a short walk' : 'an auto ride'}` };
}
