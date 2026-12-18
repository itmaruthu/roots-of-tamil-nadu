import { groupPins, groupLabel, choosePlace } from './mapgroups.js';
// Street map: Leaflet with OpenStreetMap tiles. No API key, no account.
// Places sit at their real coordinates as coloured pins; open places are solid, closed ones faded.
import { el, icon } from './dom.js';
import { VIEWS, FOCUS } from './geo.js';
import { groupOf } from './catalog.js';

const KM_LAT = 110.6;
const kmLng = (lat) => 111.32 * Math.cos((lat * Math.PI) / 180);

function loadCss() {
  if (document.querySelector('link[data-leaflet]')) return;
  document.head.append(el('link', { rel: 'stylesheet', href: new URL('../vendor/leaflet/leaflet.css', import.meta.url).href, 'data-leaflet': '' }));
}

/** Create the street map inside `stage`. Returns { show(on), update(opts) }. */
export async function createStreetMap(stage, onBlocked = () => {}) {
  loadCss();
  const L = await import('../vendor/leaflet/leaflet-src.esm.js');
  const box = el('div', { class: 'map-leaflet', role: 'region', 'aria-label': 'Street map of the places, OpenStreetMap' });
  stage.insertBefore(box, stage.querySelector('#map-svg'));
  const map = L.map(box, { zoomControl: true, scrollWheelZoom: false, attributionControl: true });
  const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
  }).addTo(map);
  // If no street tile loads (offline, or a host page that blocks outside images), say so once.
  let loaded = 0, failed = 0, told = false;
  tiles.on('tileload', () => { loaded++; });
  tiles.on('tileerror', () => { failed++; if (!told && !loaded && failed >= 4) { told = true; onBlocked(); } });
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>');
  // Wheel zoom only after the map is clicked, so the page still scrolls past it.
  map.on('click', () => map.scrollWheelZoom.enable());
  map.on('mouseout', () => map.scrollWheelZoom.disable());

  const layer = L.layerGroup().addTo(map);
  let redraw = () => {};
  map.on('zoomend', () => redraw());
  let lastView = '', lastCentre = '';

  function fit(view) {
    const v = VIEWS[view];
    const c = v.center || FOCUS;
    const dLat = v.halfKm / KM_LAT, dLng = v.halfKm / kmLng(c.lat);
    map.fitBounds([[c.lat - dLat, c.lng - dLng], [c.lat + dLat, c.lng + dLng]], { animate: false });
  }

  return {
    show(on) {
      box.hidden = !on;
      if (on) map.invalidateSize();
    },
    update({ places, view, selected, isOpen, onSelect, me }) {
      const centre = `${FOCUS.lat},${FOCUS.lng}`;
      if (view !== lastView || centre !== lastCentre) { map.invalidateSize(); fit(view); lastView = view; lastCentre = centre; }
      redraw = () => {
        layer.clearLayers();
        const points = places.map(p => ({ p, ...map.latLngToContainerPoint([p.lat, p.lng]) }));
        points.sort((a,b) => Number(b.p.id === selected) - Number(a.p.id === selected));
        for (const { anchor: { p }, places: neighbours } of groupPins(points)) {
          const on = isOpen(p), sel = p.id === selected, count = neighbours.length;
          const pin = count > 1 ? el('span', { class: 'pin-count' }, count)
            : el('span', { class: `lpin${on ? '' : ' is-closed'}${sel ? ' is-selected' : ''}`, dataset: { group: groupOf(p) } }, icon(p.type));
          const title = count > 1 ? groupLabel(count) : `${p.name}${on ? '' : ' (closed now)'}`;
          const marker = L.marker([p.lat, p.lng], {
            icon: L.divIcon({ html: pin, className: 'lpin-wrap', iconSize: [40, 40] }),
            title, alt: title, keyboard: true, riseOnHover: true
          }).addTo(layer);
          marker.getElement().setAttribute('aria-label', title);
          marker.on('click', () => choosePlace(neighbours, onSelect));
        }
        if (me) L.circleMarker([me.lat, me.lng], { radius: 8, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1 }).bindTooltip('You are here').addTo(layer);
      };
      redraw();
      const s = places.find((p) => p.id === selected);
      if (s && !map.getBounds().pad(-0.1).contains([s.lat, s.lng])) map.panTo([s.lat, s.lng]);
    }
  };
}
