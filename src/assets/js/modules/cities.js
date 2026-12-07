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
  },
  coimbatore: {
    anchor: 'koniamman-temple', from: 'from Town Hall', fromLong: 'from Koniamman temple, Town Hall',
    featured: ['marudhamalai-murugan-temple', 'perur-patteeswarar-temple', 'koniamman-temple', 'eachanari-vinayagar-temple'],
    highlight: ['adiyogi-isha', 'velliangiri-hills', 'gedee-car-museum', 'topslip-anamalai', 'kovai-kutralam-falls'],
    quick: [[6, '6 am Marudhamalai steps', 'marudhamalai-murugan-temple'], [7, '7 am idli and sambar', 'annapoorna-rs-puram'], [9, '9 am Kovai Kutralam', 'kovai-kutralam-falls'],
      [13, '1 pm Kongu meals', 'haribhavanam-coimbatore'], [18.5, '6:30 pm Adiyogi', 'adiyogi-isha'], [19.5, '7:30 pm Town Hall shopping', 'oppanakara-street']],
    shops: ['annapoorna-rs-puram', 'haribhavanam-coimbatore'],
    note: 'Choose 100 km for Adiyogi, the Velliangiri hills and Topslip.'
  },
  ooty: {
    anchor: 'ooty-botanical-garden', from: 'from Charing Cross', fromLong: 'from the Botanical Garden',
    featured: ['nilgiri-mountain-railway', 'ooty-botanical-garden', 'st-stephens-church-ooty', 'doddabetta-peak'],
    highlight: ['ooty-tea-factory', 'ooty-rose-garden', 'ooty-lake', 'pykara-falls', 'mudumalai-theppakadu', 'sims-park-coonoor'],
    quick: [[6.5, '6:30 am Mudumalai safari', 'mudumalai-theppakadu'], [7, '7 am Botanical Garden', 'ooty-botanical-garden'], [8, '8 am Doddabetta', 'doddabetta-peak'],
      [14, '2 pm toy train down', 'nilgiri-mountain-railway'], [16, '4 pm boat on the lake', 'ooty-lake'], [19, '7 pm hot soup', 'shinkows-ooty']],
    shops: ['shinkows-ooty', 'ooty-homemade-chocolate'],
    note: 'Choose 100 km for Coonoor, Pykara, Avalanche and Mudumalai.'
  },
  kanyakumari: {
    anchor: 'kumari-amman-temple', from: 'from the temple', fromLong: 'from Kumari Amman temple',
    featured: ['kumari-amman-temple', 'vivekananda-rock-memorial', 'thiruvalluvar-statue', 'suchindram-thanumalayan-temple'],
    highlight: ['kanyakumari-sunrise-point', 'gandhi-mandapam-kanyakumari', 'padmanabhapuram-palace', 'mathur-aqueduct', 'vattakottai-fort'],
    quick: [[4.5, '4:30 am darshan', 'kumari-amman-temple'], [6, '6 am sunrise', 'kanyakumari-sunrise-point'], [8, '8 am first ferry', 'vivekananda-rock-memorial'],
      [12, 'Noon at Gandhi Mandapam', 'gandhi-mandapam-kanyakumari'], [18, '6 pm sunset', 'kanyakumari-sunrise-point'], [19, '7 pm temple lamps', 'kumari-amman-temple']],
    shops: [],
    note: 'Choose 100 km for Suchindram, Padmanabhapuram and the waterfalls.'
  },
  rameswaram: {
    anchor: 'ramanathaswamy-temple', from: 'from the temple', fromLong: 'from Ramanathaswamy temple',
    featured: ['ramanathaswamy-temple', 'gandhamadhana-parvatham', 'panchamukhi-hanuman-temple', 'kothandaramar-temple'],
    highlight: ['agni-theertham', 'dhanushkodi', 'pamban-bridge', 'house-of-kalam', 'apj-abdul-kalam-memorial'],
    quick: [[4.5, '4:30 am sea bath', 'agni-theertham'], [5, '5 am spatika lingam', 'ramanathaswamy-temple'], [7, '7 am to Dhanushkodi', 'dhanushkodi'],
      [10, '10 am House of Kalam', 'house-of-kalam'], [16, '4 pm Pamban bridge', 'pamban-bridge'], [18, '6 pm Gandhamadhana sunset', 'gandhamadhana-parvatham']],
    shops: [],
    note: 'Choose 100 km for Dhanushkodi, the Sethupathi palace and Uthirakosamangai.'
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
