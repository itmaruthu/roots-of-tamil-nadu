// Funnel events, kept honest: no cookies, no third parties, no personal details.
// Each event is a name and a few small facts (a district id, a package id, a count). Events stay in this
// browser tab for the prototype (sessionStorage, newest 200) so a demo can show the funnel. When the site
// sets a same-origin endpoint in <meta name="roots-analytics" content="/api/events">, each event is also
// sent there with sendBeacon; the CSP's connect-src 'self' keeps it on our own server.
//
// The funnel, in order:
//   door_click → homecoming_start → plan_shown | research_shown → request_click
//   package_customise → builder_changed → request_click
//   guide_ask (answered: true | false)
const KEY = 'roots-events';
const endpoint = document.querySelector('meta[name="roots-analytics"]')?.content || '';
const SAFE = /^[\w .,:/-]{0,60}$/; // short ids and labels only: nothing a visitor typed in a free-text field

export function track(name, props = {}) {
  const facts = {};
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null && SAFE.test(String(v))) facts[k] = typeof v === 'number' || typeof v === 'boolean' ? v : String(v);
  const ev = { e: name, ...facts, page: location.pathname.split('/').pop() || 'index.html', t: Date.now() };
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) || '[]');
    list.push(ev);
    sessionStorage.setItem(KEY, JSON.stringify(list.slice(-200)));
  } catch { /* storage unavailable: the event is only sent, if an endpoint is set */ }
  if (endpoint && endpoint.startsWith('/')) {
    try { navigator.sendBeacon(endpoint, JSON.stringify(ev)); } catch { /* never block the visitor */ }
  }
  document.dispatchEvent(new CustomEvent('roots:track', { detail: ev }));
}

/** The events recorded in this tab, oldest first. */
export const trackedEvents = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch { return []; } };

/** Any link or button with data-track="name" records that event when used; data-track-* attributes add facts. */
export function trackClicks(root = document) {
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-track]');
    if (!a) return;
    const props = {};
    for (const [k, v] of Object.entries(a.dataset)) if (k.startsWith('track') && k !== 'track') props[k.slice(5).toLowerCase()] = v;
    track(a.dataset.track, props);
  });
  // A form marked data-track-form="name" records that event on submit, with the value of its select, if any.
  root.addEventListener('submit', (e) => {
    const f = e.target.closest?.('form[data-track-form]');
    if (f) track(f.dataset.trackForm, { value: f.querySelector('select')?.value, source: 'form' });
  });
}

/** Records each top-level section of a long page once, when half of it (or 400px) has been on screen. */
export function trackSections(root = document) {
  if (!('IntersectionObserver' in window)) return;
  const seen = new Set();
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting || seen.has(en.target.id) || en.intersectionRect.height < Math.min(400, en.boundingClientRect.height * 0.5)) continue;
      seen.add(en.target.id); io.unobserve(en.target);
      track('section_seen', { id: en.target.id, n: seen.size });
    }
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
  for (const s of root.querySelectorAll('section[id]')) if (!s.parentElement.closest('section')) io.observe(s);
}
