// What the home page needs to show one city: the place that anchors it, the temples and sights it leads with,
// the quick times for the clock, and the eateries in the Live wait demo. Madurai and Chennai are set by hand;
// any other city is set up from its own places.
import { distanceKm } from './geo.js';

const SETUP = {
  madurai: {
    anchor: 'meenakshi-amman-temple', from: 'from Meenakshi', fromLong: 'from Meenakshi temple',
    featured: ['meenakshi-amman-temple', 'thiruparankundram-murugan-temple', 'pazhamudircholai-murugan-temple', 'kallazhagar-temple-alagar-kovil', 'pandi-muneeswarar-temple'],
    highlight: ['keeladi-museum', 'alanganallur-jallikattu-vadivasal', 'avaniyapuram-jallikattu', 'palamedu-jallikattu-vadivasal', 'pathu-thoon-ten-pillars', 'jallikattu-arena-alanganallur'],
    quick: [[4, '4 am halwa', 'prema-vilas'], [5, '5 am temple', 'meenakshi-amman-temple'], [13, '1 pm meals', 'jaya-vilas'],
      [18.75, '6:45 pm light show', 'thirumalai-nayakkar-mahal'], [21, '9 pm palanquin', 'meenakshi-amman-temple'], [23.5, '11:30 pm parotta', 'new-janani-mess']],
    shops: ['konar-kadai', 'new-janani-mess', 'murugan-idli-shop', 'muthukumar-bun-parotta', 'jaya-vilas'],
    note: 'Choose Region for Thiruparankundram, Alagar Kovil, Keeladi and the jallikattu villages.'
  },
  chennai: {
    anchor: 'kapaleeshwarar-temple-mylapore', from: 'from Kapaleeshwarar', fromLong: 'from Kapaleeshwarar temple, Mylapore',
    featured: ['kapaleeshwarar-temple-mylapore', 'parthasarathy-temple-triplicane', 'vadapalani-murugan-temple', 'ashtalakshmi-temple-besant-nagar', 'marundeeswarar-temple-thiruvanmiyur'],
    highlight: ['marina-beach', 'fort-st-george-museum', 'san-thome-basilica', 'government-museum-egmore', 'mahabalipuram-shore-temple', 'dakshinachitra'],
    quick: [[5.5, '5:30 am Marina walk', 'marina-beach'], [6, '6 am Kapaleeshwarar', 'kapaleeshwarar-temple-mylapore'], [7.5, '7:30 am Ratna Cafe idli', 'ratna-cafe-triplicane'],
      [16.5, '4:30 pm window bajji', 'jannal-kadai-mylapore'], [18.5, '6:30 pm Marina sundal', 'marina-beach'], [21, '9 pm Buhari biryani', 'buhari-hotel-anna-salai']],
    shops: ['ratna-cafe-triplicane', 'rayars-mess-mylapore', 'karpagambal-mess-mylapore', 'murugan-idli-shop-t-nagar', 'buhari-hotel-anna-salai'],
    note: 'Choose Region for Guindy, Vadapalani and Thiruvottiyur, and 100 km for Mahabalipuram, Kanchipuram and Pulicat.'
  }
};

/** The set-up for a city, filled in from its places when it has none of its own. */
export function setupFor(id, places) {
  if (SETUP[id]) return SETUP[id];
  const temples = places.filter((p) => p.type === 'temple' && !p.trip);
  const anchor = temples[0] || places[0];
  const first = (types) => places.find((p) => types.includes(p.type));
  const quick = [[6, '6 am temple', temples[0]], [8, '8 am breakfast', first(['meal', 'sweet', 'drink'])], [10, '10 am heritage', first(['heritage'])]]
    .filter(([, , p]) => p).map(([h, label, p]) => [h, label, p.id]);
  return {
    anchor: anchor && anchor.id, from: `from ${anchor ? anchor.short || anchor.name : 'the centre'}`, fromLong: `from ${anchor ? anchor.name : 'the centre'}`,
    featured: temples.map((p) => p.id), highlight: places.filter((p) => p.type === 'heritage').map((p) => p.id), quick,
    shops: places.filter((p) => ['meal', 'sweet', 'drink'].includes(p.type)).slice(0, 5).map((p) => p.id),
    note: 'Choose 100 km for the day trips around the city.'
  };
}

/** The Roots city nearest a point, and how far it is; null beyond `withinKm`. */
export function nearestCity(regions, pt, withinKm = 60) {
  const best = regions.map((r) => ({ r, km: distanceKm(pt, r) })).sort((a, b) => a.km - b.km)[0];
  return best ? { city: best.r, km: best.km, near: best.km <= withinKm } : null;
}
