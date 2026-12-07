// Health & safety: emergency numbers, live map searches for hospitals, clinics and pharmacies,
// and the main 24-hour hospital emergency departments in Madurai.
// Shared by the Node build (place pages, health page) and the browser (homecoming plans).
// We deliberately do not copy third-party listings: "open 24 hours" claims for shops go stale,
// so visitors get a live map search from their own location instead.

import { distanceKm } from './geo.js';

export const EMERGENCY = [
  { n: '108', label: 'Ambulance (Tamil Nadu, free)' },
  { n: '112', label: 'Any emergency: police, fire, ambulance' },
  { n: '104', label: 'Medical helpline' },
  { n: '1363', label: 'Tourist helpline' },
  { n: '1091', label: 'Women in distress' }
];

const GOV = 'Government, 24-hour casualty, free';
const FIRST = (on) => `Government hospital for first aid; serious cases go on to ${on}`;

export const MADURAI_HOSPITALS = [
  { name: 'Government Rajaji Hospital (casualty)', area: 'Panagal Road', note: 'Government hospital, 24-hour casualty, free treatment', lat: 9.9280, lng: 78.1350 },
  { name: 'Apollo Specialty Hospitals', area: 'Lake View Road, KK Nagar', note: 'Private, 24-hour emergency', lat: 9.9330, lng: 78.1480 },
  { name: 'Vadamalayan Hospitals', area: 'Chinna Chokkikulam', note: 'Private, 24-hour emergency', lat: 9.9340, lng: 78.1290 },
  // Around Madurai's day trips
  { name: 'Government Hospital, Dindigul', area: 'Dindigul', note: GOV, lat: 10.3640, lng: 77.9760 },
  { name: 'Government Hospital, Palani', area: 'Palani', note: FIRST('Dindigul'), lat: 10.4500, lng: 77.5200 },
  { name: 'Government Hospital, Kodaikanal', area: 'Kodaikanal', note: FIRST('Dindigul or Theni'), lat: 10.2380, lng: 77.4890 },
  { name: 'Government Theni Medical College Hospital', area: 'Theni', note: GOV, lat: 9.9950, lng: 77.5100 },
  { name: 'Government Sivaganga Medical College Hospital', area: 'Sivaganga', note: GOV, lat: 9.8540, lng: 78.4870 },
  { name: 'Government Hospital, Karaikudi', area: 'Karaikudi', note: FIRST('Sivaganga'), lat: 10.0710, lng: 78.7800 },
  { name: 'Government Pudukkottai Medical College Hospital', area: 'Pudukkottai', note: GOV, lat: 10.3800, lng: 78.8200 },
  { name: 'Government Virudhunagar Medical College Hospital', area: 'Virudhunagar', note: GOV, lat: 9.5900, lng: 77.9620 }
];

export const TRICHY_HOSPITALS = [
  { name: 'Mahatma Gandhi Memorial Government Hospital', area: 'Puthur, Trichy', note: GOV, lat: 10.8050, lng: 78.6890 },
  { name: 'Kauvery Hospital (emergency)', area: 'Cantonment, Trichy', note: 'Private, 24-hour emergency', lat: 10.7990, lng: 78.6870 }
];

export const THANJAVUR_HOSPITALS = [
  { name: 'Thanjavur Medical College Hospital', area: 'Medical College Road, Thanjavur', note: GOV, lat: 10.7570, lng: 79.1060 },
  { name: 'Raja Mirasudar Government Hospital', area: 'Thanjavur town', note: GOV, lat: 10.7860, lng: 79.1370 },
  { name: 'Government Hospital, Pattukkottai', area: 'Pattukkottai', note: FIRST('Thanjavur'), lat: 10.4260, lng: 79.3140 },
  { name: 'Government Nagapattinam Medical College Hospital', area: 'Nagapattinam, near Velankanni', note: GOV, lat: 10.7650, lng: 79.8420 }
];

export const KUMBAKONAM_HOSPITALS = [
  { name: 'Government Hospital, Kumbakonam', area: 'Kumbakonam', note: GOV, lat: 10.9590, lng: 79.3770 },
  { name: 'Government Hospital, Mayiladuthurai', area: 'Mayiladuthurai', note: GOV, lat: 11.1030, lng: 79.6540 },
  { name: 'Government Hospital, Jayankondam', area: 'Jayankondam, near Gangaikonda Cholapuram', note: FIRST('Kumbakonam or Ariyalur'), lat: 11.2120, lng: 79.3640 }
];

export const THOOTHUKUDI_HOSPITALS = [
  { name: 'Thoothukudi Medical College Hospital', area: 'Thoothukudi', note: GOV, lat: 8.7980, lng: 78.1340 },
  { name: 'Government Hospital, Tiruchendur', area: 'Tiruchendur', note: FIRST('Thoothukudi'), lat: 8.4950, lng: 78.1210 },
  { name: 'Government Hospital, Kovilpatti', area: 'Kovilpatti', note: FIRST('Thoothukudi or Tirunelveli'), lat: 9.1720, lng: 77.8700 },
  { name: 'Tirunelveli Medical College Hospital', area: 'Palayamkottai, Tirunelveli', note: GOV, lat: 8.7110, lng: 77.7540 }
];

export const COIMBATORE_HOSPITALS = [
  { name: 'Coimbatore Medical College Hospital', area: 'Trichy Road, Coimbatore', note: GOV, lat: 10.9960, lng: 76.9690 },
  { name: 'PSG Hospitals', area: 'Peelamedu, Coimbatore', note: 'Private, 24-hour emergency', lat: 11.0240, lng: 77.0040 },
  { name: 'Kovai Medical Center and Hospital (KMCH)', area: 'Avinashi Road, Coimbatore', note: 'Private, 24-hour emergency', lat: 11.0420, lng: 77.0420 },
  { name: 'Government Hospital, Pollachi', area: 'Pollachi', note: FIRST('Coimbatore'), lat: 10.6580, lng: 77.0080 }
];

export const OOTY_HOSPITALS = [
  { name: 'Government Headquarters Hospital, Ooty', area: 'Ooty', note: GOV, lat: 11.4090, lng: 76.6990 },
  { name: 'Government Hospital, Coonoor', area: 'Coonoor', note: FIRST('Ooty or Coimbatore'), lat: 11.3530, lng: 76.7960 },
  { name: 'Coimbatore Medical College Hospital', area: 'Coimbatore, 3 hours down the ghat', note: GOV, lat: 10.9960, lng: 76.9690 }
];

export const KANYAKUMARI_HOSPITALS = [
  { name: 'Kanyakumari Government Medical College Hospital', area: 'Asaripallam, Nagercoil', note: GOV, lat: 8.1660, lng: 77.3990 },
  { name: 'Government Hospital, Kanyakumari', area: 'Kanyakumari', note: FIRST('Nagercoil'), lat: 8.0850, lng: 77.5460 },
  { name: 'Dr Jeyasekharan Hospital', area: 'Nagercoil', note: 'Private, 24-hour emergency', lat: 8.1830, lng: 77.4180 }
];

export const RAMESWARAM_HOSPITALS = [
  { name: 'Government Hospital, Rameswaram', area: 'Rameswaram', note: FIRST('Ramanathapuram or Madurai'), lat: 9.2870, lng: 79.3110 },
  { name: 'Government Medical College Hospital, Ramanathapuram', area: 'Ramanathapuram', note: GOV, lat: 9.3710, lng: 78.8300 }
];

export const SEARCHES = [
  { q: '24 hour hospital', label: '24-hour hospitals', icon: 'health' },
  { q: 'clinic open now', label: 'Clinics open now', icon: 'health' },
  { q: 'pharmacy open now', label: 'Pharmacies open now', icon: 'health' }
];

/** Google Maps search centred on a point, or on the visitor's own location when no point is given. */
export function mapSearch(q, lat, lng) {
  return lat != null
    ? `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${lat},${lng},14z`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${q} near me`)}`;
}

export function hospitalSearch(h, city = 'Madurai') {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name.replace(/ \(.*\)$/, '')}, ${h.area}, ${city}`)}`;
}

export const PHARMACY_TIP = 'At night, the pharmacy inside a 24-hour hospital is the safest bet: standalone shops listed as "24 hours" are sometimes shut. Call before you go.';

/**
 * 24-hour emergency departments around Chennai, Chengalpattu and Tiruvallur, with approximate pins so a place
 * page can name the nearest. Government hospitals treat emergencies free; Apollo is private.
 */
export const CHENNAI_HOSPITALS = [
  { name: 'Rajiv Gandhi Government General Hospital (casualty)', area: 'Park Town, opposite Chennai Central', note: 'Government, 24-hour casualty, free', lat: 13.0806, lng: 80.2775 },
  { name: 'Government Royapettah Hospital', area: 'Royapettah', note: 'Government, 24-hour casualty, free', lat: 13.0548, lng: 80.2640 },
  { name: 'Government Stanley Hospital', area: 'Old Washermanpet', note: 'Government, 24-hour casualty, free', lat: 13.1060, lng: 80.2870 },
  { name: 'Government Kilpauk Medical College Hospital', area: 'Kilpauk', note: 'Government, 24-hour casualty, free', lat: 13.0790, lng: 80.2430 },
  { name: 'Tamil Nadu Government Multi Super Speciality Hospital', area: 'Omandurar Estate, Anna Salai', note: 'Government, 24-hour emergency', lat: 13.0700, lng: 80.2740 },
  { name: 'Government Hospital, Chromepet', area: 'Chromepet, GST Road', note: 'Government, 24-hour casualty, free', lat: 12.9530, lng: 80.1420 },
  { name: 'Chengalpattu Government Medical College Hospital', area: 'Chengalpattu', note: 'Government, 24-hour casualty; nearest for Mamallapuram', lat: 12.6920, lng: 79.9820 },
  { name: 'Government Tiruvallur Medical College Hospital', area: 'Tiruvallur', note: 'Government, 24-hour casualty, free', lat: 13.1430, lng: 79.9080 },
  { name: 'Government Headquarters Hospital, Kanchipuram', area: 'Kanchipuram', note: 'Government, 24-hour casualty, free', lat: 12.8370, lng: 79.7040 },
  { name: 'Government Hospital, Mamallapuram', area: 'Mamallapuram', note: 'Government hospital for first aid; serious cases go on to Chengalpattu', lat: 12.6180, lng: 80.1930 },
  { name: 'Government Hospital, Thiruttani', area: 'Thiruttani', note: 'Government hospital for first aid; serious cases go on to Tiruvallur', lat: 13.1790, lng: 79.6150 },
  { name: 'Apollo Hospitals (emergency)', area: 'Greams Road', note: 'Private, 24-hour emergency; Apollo ambulance 1066', lat: 13.0626, lng: 80.2523 }
];

/** Extra numbers worth having in the Chennai area, on top of EMERGENCY. */
export const CHENNAI_NUMBERS = [
  { n: '1066', label: 'Apollo emergency ambulance (private, Chennai)' },
  { n: '139', label: 'Railway helpline: help on a train or at a station' },
  { n: '1913', label: 'Greater Chennai Corporation helpline' }
];

/** Hospitals for a city, keyed by city id, with where the list applies. */
export const HOSPITALS = {
  madurai: { name: 'Madurai', centre: { lat: 9.9195, lng: 78.1193 }, km: 130, list: MADURAI_HOSPITALS, numbers: [] },
  chennai: { name: 'Chennai', centre: { lat: 13.0827, lng: 80.2707 }, km: 90, list: CHENNAI_HOSPITALS, numbers: CHENNAI_NUMBERS },
  trichy: { name: 'Trichy', centre: { lat: 10.828, lng: 78.697 }, km: 80, list: TRICHY_HOSPITALS, numbers: [] },
  thanjavur: { name: 'Thanjavur', centre: { lat: 10.787, lng: 79.138 }, km: 100, list: THANJAVUR_HOSPITALS, numbers: [] },
  kumbakonam: { name: 'Kumbakonam', centre: { lat: 10.959, lng: 79.377 }, km: 80, list: KUMBAKONAM_HOSPITALS, numbers: [] },
  thoothukudi: { name: 'Thoothukudi', centre: { lat: 8.8, lng: 78.15 }, km: 80, list: THOOTHUKUDI_HOSPITALS, numbers: [] },
  coimbatore: { name: 'Coimbatore', centre: { lat: 11.0168, lng: 76.9558 }, km: 90, list: COIMBATORE_HOSPITALS, numbers: [] },
  ooty: { name: 'Ooty', centre: { lat: 11.4102, lng: 76.695 }, km: 50, list: OOTY_HOSPITALS, numbers: [] },
  kanyakumari: { name: 'Kanyakumari', centre: { lat: 8.0883, lng: 77.5385 }, km: 70, list: KANYAKUMARI_HOSPITALS, numbers: [] },
  rameswaram: { name: 'Rameswaram', centre: { lat: 9.2881, lng: 79.3174 }, km: 80, list: RAMESWARAM_HOSPITALS, numbers: [] }
};

/** The three hospitals nearest a point, from every city's list within reach (null when none is listed nearby). */
export function nearestHospitals(pt, n = 3) {
  const seen = new Set();
  return Object.values(HOSPITALS).filter((a) => distanceKm(a.centre, pt) < a.km)
    .flatMap((a) => a.list.map((h) => ({ h, km: distanceKm(pt, h) })))
    .filter(({ h }) => !seen.has(h.name) && seen.add(h.name))
    .sort((x, y) => x.km - y.km).slice(0, n)
    .filter((x, i) => i < 2 || x.km <= 30); // a far third hospital is noise; the first two always show
}
