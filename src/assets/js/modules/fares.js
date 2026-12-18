// Fares for the "Find a fair flight fare" comparison.
//
// Google Flights has no public API, so live fares need a separate source (SerpApi's Google Flights engine,
// Travelpayouts or Amadeus) called from a small server function that keeps the API key secret.
// Until that exists this module reads sample fares from data/fares-sample.json and says so.
//
// To go live, set data-fares-endpoint="https://…" on the packages.js <script> tag. The endpoint gets
//   GET ?from=<city or IATA code>&month=<"March 2027" or "">
// and must answer
//   { "currency": "INR", "fares": [{ "to": "MAA", "price": 9500, "stops": 0, "date": "2027-03-04", "airline": "…" }] }
// with one entry per Tamil Nadu airport it found a fare for.

const SAMPLE_URL = new URL('../../../data/fares-sample.json', import.meta.url);
const ENDPOINT = document.querySelector('script[data-fares-endpoint]')?.dataset.faresEndpoint || '';

let sample;

/** Origins the sample data covers, for the input's suggestions. */
export async function sampleOrigins() {
  sample ||= await fetch(SAMPLE_URL).then((r) => r.json());
  return Object.keys(sample.origins);
}

/**
 * Fares from one origin to every Tamil Nadu airport, cheapest first.
 * Returns { live, fares: [{ to, price, stops, date?, airline? }] }, or { live, fares: [], unknown: true }.
 */
export async function getFares(from, month) {
  if (ENDPOINT) {
    const url = new URL(ENDPOINT);
    url.searchParams.set('from', from);
    url.searchParams.set('month', month || '');
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Fare lookup failed: ${res.status}`);
    const data = await res.json();
    return { live: true, fares: [...data.fares].sort((a, b) => a.price - b.price) };
  }
  sample ||= await fetch(SAMPLE_URL).then((r) => r.json());
  const key = Object.keys(sample.origins).find((k) => k.toLowerCase() === from.trim().toLowerCase());
  if (!key) return { live: false, fares: [], unknown: true };
  const fares = Object.entries(sample.origins[key]).map(([to, [price, stops]]) => ({ to, price, stops }));
  return { live: false, origin: key, fares: fares.sort((a, b) => a.price - b.price) };
}
