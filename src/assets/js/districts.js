// District guide: a list of the 38 districts beside one district's detail.
// The URL hash names the district, so links and the back button work; the kind filter applies to whichever is open.
const form = document.getElementById('dg-filter');
const sections = [...document.querySelectorAll('.dg')];
const links = [...document.querySelectorAll('#dg-index a')];
const pick = document.getElementById('dg-pick');
const none = document.getElementById('dg-none');
const search = document.getElementById('dg-search');
let current = null;

function apply() {
  const on = new Set([...form.querySelectorAll('input:checked')].map((i) => i.value));
  for (const c of document.querySelectorAll('.dg-cat')) c.hidden = !on.has(c.dataset.cat);
  none.hidden = !current || !!current.querySelector('.dg-cat:not([hidden])');
}

function show(id, scroll) {
  const s = sections.find((x) => x.id === id) || sections.find((x) => x.id === 'madurai') || sections[0];
  current = s;
  for (const x of sections) x.hidden = x !== s;
  for (const a of links) {
    const on = a.hash === `#${s.id}`;
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }
  pick.value = s.id;
  apply();
  // Keep the open district in view inside the list, without moving the page.
  const a = links.find((x) => x.hash === `#${s.id}`); const ul = a?.closest('ul');
  if (a && ul) ul.scrollTop = a.offsetTop - ul.offsetTop - ul.clientHeight / 2 + a.offsetHeight / 2;
  if (scroll) document.querySelector('.dg-detail').scrollIntoView({ block: 'start' });
}

form.addEventListener('change', apply);
pick.addEventListener('change', () => { location.hash = pick.value; });
search.addEventListener('input', () => {
  const q = search.value.trim().toLowerCase();
  for (const a of links) a.parentElement.hidden = q && !a.dataset.name.includes(q);
});
// Enter in the search box opens the first district still listed.
search.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const first = links.find((a) => !a.parentElement.hidden);
  if (first) location.hash = first.hash;
});
addEventListener('hashchange', () => show(location.hash.slice(1), true));
show(location.hash.slice(1), false);
