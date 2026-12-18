// Sparse TF-IDF retrieval and nearest-centroid interest classification.
// Fit to this build's place descriptions. Queries and vectors stay on the device.
import { TYPES } from './catalog.js';
import { distanceKm } from './geo.js';
import { hoursFor } from './hours.js';

const vocabulary = {
  temple: 'temple temples spiritual pilgrimage shrine shrines darshan worship கோவில் கோயில் கோயில்கள் கோவில்கள் தரிசனம் ஆன்மிகம்',
  eat: 'eat food meals lunch snacks sweets cuisine culinary local dishes coffee restaurants உணவு சாப்பாடு சமையல் இனிப்பு',
  heritage: 'history heritage art museums museum monuments architecture palace culture வரலாறு அருங்காட்சியகம் பாரம்பரியம் அரண்மனை',
  market: 'shopping crafts markets weavers textiles shops artisans weaving கைவினை சந்தை நெசவு கடைகள்',
  trips: 'nature outdoor walks waterfalls water hills views outdoors scenery mountains இயற்கை அருவி மலை'
};
const filler = new Set('the for and that with there this near from day days trip want plan have make slower easy visit itinerary one two three four five ஒரு இரண்டு மூன்று நாட்கள் பயணம் வேண்டும்'.split(' '));
function tokens(s) {
  return (s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}]+/gu) || [])
    .filter(x => x.length > 2 && !filler.has(x))
    .map(x => x.replace(/^(museum|temple|market|monument|craft|shop|hill|shrine|palace|waterfall|beach)s$/, '$1'));
}
const dot = (a, b) => Object.keys(a).reduce((n, k) => n + a[k] * (b[k] || 0), 0);
function unit(v) {
  const length = Math.sqrt(dot(v, v)) || 1;
  for (const k of Object.keys(v)) v[k] /= length;
  return v;
}
export function trainGuide(places) {
  const freq = new Map(), docs = places.filter(p => p.type !== 'stay').map(p => {
    const group = TYPES[p.type].group;
    const words = tokens([p.name, p.name, p.story, vocabulary[group]].join(' '));
    for (const w of new Set(words)) freq.set(w, (freq.get(w) || 0) + 1);
    return { p, group, words };
  });
  function vector(words) {
    const v = Object.create(null);
    for (const w of words) if (freq.has(w)) v[w] = (v[w] || 0) + Math.log((docs.length + 1) / freq.get(w));
    return unit(v);
  }
  const centres = new Map(), embeddings = new Map();
  for (const { p, group, words } of docs) {
    const v = vector(words);
    embeddings.set(p.id, v);
    if (!centres.has(group)) centres.set(group, Object.create(null));
    const centre = centres.get(group);
    for (const [w, value] of Object.entries(v)) centre[w] = (centre[w] || 0) + value;
  }
  for (const c of centres.values()) unit(c);
  return (query, pool) => {
    // A named city already limits the pool. Repeating its name in a story isn't an interest.
    const city = new Set(pool.map(p => p.city || 'madurai'));
    const q = vector(tokens(query).filter(w => !city.has(w)));
    return pool.filter(p => embeddings.has(p.id)).map(p => {
      const group = TYPES[p.type].group;
      return { p, group, score: dot(q, embeddings.get(p.id)) + dot(q, centres.get(group)) };
    }).sort((a,b) => b.score - a.score);
  };
}

// Suggest three one-hour visits or two at an easy pace. Distances are straight-line
// proximity heuristics, never a guarantee of road time or step-free access.
// Illustrative per-person outing allowances, not venue prices.
export const allowances = {temple:100, market:100, heritage:200, eat:250, trips:350};
export function itinerary(ranked, { days, weekday, easy, late, interests = "", anchor, budget, avoid = [], excluded = [], freeSlots = [] }) {
  const daily = budget == null ? Infinity : Math.floor(budget / days);
  const requested = Object.keys(categories).filter(group=>categories[group].test(interests.toLowerCase()) && !avoid.includes(group));
  const used = new Set();
  return Array.from({ length: days }, (_, i) => {
    const day = (weekday + i) % 7, stops = [], groups = new Set();
    let last = anchor, remaining = daily;
    for (const hour of easy ? [10, 16] : [9, 13, 17]) {
      if (late && hour < 12) continue;
      if (freeSlots.includes(i + '-' + hour)) continue;
      let best, utility = -Infinity, fillsInterest = false;
      for (const item of ranked) {
        const { p, group, score } = item;
        if (avoid.includes(group) || excluded.includes(p.id) || (allowances[group] ?? 200) > remaining) continue;
        if (used.has(p.id) || !hoursFor(p, day).some(([a,b]) => a <= hour && b >= hour + 1)) continue;
        const km = distanceKm(last, p);
        if (stops.length && km > (easy ? 10 : 35)) continue;
        const value = score * 5 - Math.log1p(km) * (easy ? .13 : .065)
          + (hour === 13 && group === 'eat' ? .36 : 0) - (groups.has(group) ? .42 : 0);
        // Prefer an unrepresented requested interest among feasible stops.
        const fills = requested.includes(group) && !groups.has(group);
        if ((fills && !fillsInterest) || (fills === fillsInterest && value > utility)) {
          best = item; utility = value; fillsInterest = fills;
        }
      }
      if (!best) continue;
      used.add(best.p.id);
      groups.add(best.group);
      const cost = allowances[best.group] ?? 200;
      remaining -= cost;
      stops.push({ place: best.p, hour, cost, group:best.group, km:distanceKm(last,best.p) });
      last = best.p;
    }
    return stops;
  });
}

const categories = {
  temple:/temples?|shrines?|கோயில்|கோவில்/,
  eat:/food|restaurants?|meals?|உணவு/,
  heritage:/heritage|museums?|history|அருங்காட்சியகம்|பாரம்பரிய/,
  market:/shopping|markets?|shops?|சந்தை|கடைகள்/,
  trips:/nature|outdoors|இயற்கை/
};

export function tripIntent(text, previous) {
  const q = text.toLowerCase().replace(/(\d),(?=\d)/g,'$1');
  const duration = q.match(/(\d+|one|two|three|four|five|ஒரு|இரண்டு|மூன்று|நான்கு|ஐந்து)[ -]*(?:days?\b|நா[ளட])/u);
  const number = ['one','two','three','four','five'].indexOf(duration?.[1]) + 1 ||
    ['ஒரு','இரண்டு','மூன்று','நான்கு','ஐந்து'].indexOf(duration?.[1]) + 1;
  const extend = /another day|one more day|extra day|add a day|இன்னும் ஒரு நாள்/.test(q);
  const shorten = /one less day|one day less|remove a day|ஒரு நாள் குறை/.test(q);
  const amount = q.match(/(?:₹|rs\.?|inr|budget(?: of| is| to)?|under|below|limit to|பட்ஜெட்)\s*(\d+)(?!\d|\s*days?)/)?.[1]
    ?? q.match(/(\d+)\s*(?:rupees|inr|ரூபாய்|ரூ\b)/)?.[1];
  const cheaper = /cheaper|lower (?:my |the )?(?:budget|cost)|spend less|செலவைக் குறை/.test(q);
  const unlimited = /remove (?:the )?budget|no budget limit|clear budget|வரம்பு வேண்டாம்/.test(q);
  const slow = /slow|easy|relax|elder|parents|grandmother|grandfather|grandma|grandpa|paati|பாட்டி|தாத்தா|less walking|limited mobility|மெதுவ|பெற்றோர்/.test(q);
  const normal = /normal pace|standard|faster|speed up|வேகமாக|வழக்கமான/.test(q);
  const replacement = q.match(/^(?:replace|swap) (.+?) (?:for|with) (.+)$/);
  const remove = /\b(?:remove|avoid|skip|without|no|exclude|drop)\b|வேண்டாம்|நீக்கு/.test(q);
  const groups = Object.keys(categories).filter(g=>categories[g].test(q));
  const lateStart = /keep mornings? free|late start|after lunch|skip mornings?|காலை ஓய்வு|மதியத்திற்கு பிறகு/.test(q);
  const earlyStart = /include mornings?|restore mornings?|காலையும் சேர்/.test(q);
  const revise = previous && (lateStart || earlyStart || replacement || slow || normal || extend || shorten || cheaper || unlimited || amount ||
    /instead|make it|more |less |add |change |tomorrow|மாற்ற|சேர்க்க|நாளை/.test(q) || (remove && groups.length));
  if (revise && /^(how|where|what|when|who)\b/.test(q) && !duration) return null;
  if (!duration && !revise && !amount && !/itinerary|plan (?:my |a |our )?(?:trip|visit|day)|சுற்றுலா திட்டம்|பயணத் திட்டம்/.test(q)) return null;
  const base = previous?.days || 1;
  const days = extend ? base+1 : shorten ? base-1 : duration ? number || Number(duration[1]) : base;
  const dailyLimit = amount ? /per day|a day|daily|நாளுக்கு/.test(q) : !!previous?.dailyLimit && !cheaper && !unlimited;
  let budget = previous?.budget ?? null;
  if (dailyLimit && !amount && budget != null) budget = Math.round(budget/base)*days;
  if (unlimited) budget = null;
  else if (amount) budget = Number(amount) * (dailyLimit ? days : 1);
  else if (cheaper) budget = Math.max(0, Math.floor((previous?.estimate ?? budget ?? days*600)*.75));
  const avoid = new Set(previous?.avoid || []);
  for (const group of groups) {
    if ((remove && !unlimited) || (replacement && categories[group].test(replacement[1]))) avoid.add(group);
    else avoid.delete(group);
  }
  const keep = !q.includes('instead') && previous?.interests || '';
  return {
    days, budget, dailyLimit, late:earlyStart ? false : lateStart || !!previous?.late, freeSlots:previous?.freeSlots || [], avoid:[...avoid], excluded:previous?.excluded || [],
    easy: normal ? false : slow || !!previous?.easy,
    interests: replacement ? replacement[2].slice(0,160) : (remove || (!groups.length && revise && !/add |instead|சேர்க்க/.test(q)) ? keep : (keep+' '+q).trim()).slice(-160)
  };
}
