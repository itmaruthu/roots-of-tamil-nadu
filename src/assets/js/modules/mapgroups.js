// Screen-space groups keep close neighbours selectable even at identical coordinates.
// Pass the selected marker first so its true position anchors the group.
import { el, t } from './dom.js';

export function groupPins(points) {
  const groups = [];
  for (const point of points) {
    const near = groups.find(({ anchor }) => Math.hypot(point.x - anchor.x, point.y - anchor.y) < 48);
    if (near) near.places.push(point.p);
    else groups.push({ anchor: point, places: [point.p] });
  }
  return groups;
}

export const groupLabel = n => t(`Choose from ${n} places`, `${n} இடங்களில் தேர்ந்தெடுக்கவும்`);

export function choosePlace(places, select) {
  if (places.length === 1) return select(places[0].id);
  const dialog = el('dialog', { class: 'pin-picker', 'aria-labelledby': 'pin-title' },
    el('div', { class: 'row-between' },
      el('h3', { id: 'pin-title' }, groupLabel(places.length)),
      el('button', { class: 'chip', type: 'button', on: { click: () => dialog.close() } }, t('Close', 'மூடு'))),
    ...places.map(p => el('button', { class: 'pin-option', type: 'button', on: { click: () => {
      dialog.close();
      select(p.id);
    } } }, p.name)));
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.showModal();
}
