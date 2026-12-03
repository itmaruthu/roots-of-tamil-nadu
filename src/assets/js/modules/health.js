// Health & safety: emergency numbers, live map searches for hospitals, clinics and pharmacies,
// and the main 24-hour hospital emergency departments in Madurai.
// Shared by the Node build (place pages, health page) and the browser (homecoming plans).
// We deliberately do not copy third-party listings: "open 24 hours" claims for shops go stale,
// so visitors get a live map search from their own location instead.

export const EMERGENCY = [
  { n: '108', label: 'Ambulance (Tamil Nadu, free)' },
  { n: '112', label: 'Any emergency: police, fire, ambulance' },
  { n: '104', label: 'Medical helpline' },
  { n: '1363', label: 'Tourist helpline' },
  { n: '1091', label: 'Women in distress' }
];

export const MADURAI_HOSPITALS = [
  { name: 'Government Rajaji Hospital (casualty)', area: 'Panagal Road', note: 'Government hospital, 24-hour casualty, free treatment' },
  { name: 'Apollo Specialty Hospitals', area: 'Lake View Road, KK Nagar', note: 'Private, 24-hour emergency' },
  { name: 'Vadamalayan Hospitals', area: 'Chinna Chokkikulam', note: 'Private, 24-hour emergency' }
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
  madurai: { name: 'Madurai', centre: { lat: 9.9195, lng: 78.1193 }, km: 25, list: MADURAI_HOSPITALS, numbers: [] },
  chennai: { name: 'Chennai', centre: { lat: 13.0827, lng: 80.2707 }, km: 90, list: CHENNAI_HOSPITALS, numbers: CHENNAI_NUMBERS }
};
