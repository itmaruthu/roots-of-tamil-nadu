// Home page layout helpers. Without JavaScript every section shows in full.
// 1. Discover tabs: the editorial sections (temples, only here, the signature festival, Pongal,
//    the festival calendar and the heritage walk) share one block and show one at a time.
// 2. Folds: other long sections start at their heading and first row, with a "Show more" button.
// 3. Menu sections (map, 24 hours, live wait, cabs, how it works) stay hidden on the home page
//    and appear only when their menu link, or any link to them, is followed.
// Links to a section, or to anything inside one, open its tab or fold.
const TABS = [['temples', 'Temples'], ['only', 'Only here'], ['chithirai', 'Big festival'], ['pongal', 'Pongal'], ['festivals', 'Festival calendar'], ['postcards', 'Heritage walk']];
const FOLD = new Set(['hosts']);
const MENU = new Set(['clock', 'explore', 'live', 'cabs', 'how','nearby','first','family','domestic']);
const demo = location.pathname.endsWith('/demo.html');
if (!demo) {
  for (const key of ['homecoming', 'madurai', 'trips', 'directory']) MENU.add(key);
}
const keyOf = (s) => s.dataset.sec || s.id.split('-')[0];
const main = document.querySelector('main');
const sections = [...main.querySelectorAll(':scope > section')];

// ----- Discover tabs -----
const tabbed = sections.filter((s) => TABS.some(([k]) => k === keyOf(s)));
let active = 'temples';
let bar = null;
if (tabbed.length) {
  const block = document.createElement('section');
  block.className = 'section discover';
  block.setAttribute('aria-labelledby', 'discover-title');
  block.innerHTML = `<div class="wrap"><div class="section-head"><p class="eyebrow">Discover <span data-cityname>Madurai</span></p><h2 id="discover-title">Temples, stories and festivals</h2></div><div class="discover-tabs" role="group" aria-label="Choose a topic"></div></div>`;
  block.querySelector('[data-cityname]').textContent = document.querySelector('[data-cityname]')?.textContent || 'Madurai';
  bar = block.querySelector('.discover-tabs');
  tabbed[0].before(block);
  // Gather every tabbed section (all cities) right after the block, in tab order.
  let after = block;
  for (const [k] of TABS) for (const s of tabbed.filter((x) => keyOf(x) === k)) { after.after(s); after = s; s.classList.add('discover-panel'); }
  for (const [k, label] of TABS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip discover-tab'; b.dataset.tab = k; b.textContent = label;
    b.addEventListener('click', () => { active = k; render(); });
    bar.append(b);
  }
  // app.js shows only the city in view (hidden) and renames its sections (id); follow it.
  const watch = new MutationObserver(render);
  for (const s of tabbed) watch.observe(s, { attributes: true, attributeFilter: ['hidden'] });
}
function render() {
  if (!bar) return;
  const live = (k) => tabbed.find((s) => keyOf(s) === k && !s.hidden);
  if (!live(active)) active = (TABS.find(([k]) => live(k)) || [active])[0];
  for (const b of bar.children) {
    const off = !live(b.dataset.tab);
    if (b.hidden !== off) b.hidden = off;
    const pressed = String(b.dataset.tab === active);
    if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
  }
  for (const s of tabbed) s.classList.toggle('tab-off', keyOf(s) !== active);
}
render();

// ----- Folds -----
const LIMIT = () => (matchMedia('(max-width: 640px)').matches ? 640 : 520);
function unfold(section) {
  if (!section || !section.classList.contains('is-folded')) return;
  section.classList.remove('is-folded');
  section.querySelector(':scope .fold-bar')?.remove();
}
for (const s of sections) {
  const wrap = s.querySelector(':scope > .wrap');
  if (!FOLD.has(keyOf(s)) || !wrap) continue;
  const head = wrap.querySelector(':scope > .section-head');
  const body = document.createElement('div');
  body.className = 'fold-body';
  body.append(...[...wrap.children].filter((c) => c !== head));
  wrap.append(body);
  if (!s.hidden && body.scrollHeight <= LIMIT() + 120) continue;
  body.style.setProperty('--fold', `${LIMIT()}px`);
  s.classList.add('is-folded');
  const title = (head?.querySelector('h2')?.textContent || '').trim();
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--ghost fold-btn';
  btn.textContent = 'Show more';
  btn.setAttribute('aria-label', title ? `Show more: ${title}` : 'Show more');
  btn.addEventListener('click', () => unfold(s));
  const p = document.createElement('p');
  p.className = 'fold-bar';
  p.append(btn);
  wrap.append(p);
}

// ----- Menu sections -----
const menuSecs = sections.filter((s) => MENU.has(keyOf(s)));
for (const s of menuSecs) s.classList.add('menu-off');
function showMenu(s) {
  for (const m of menuSecs) m.classList.toggle('menu-off', m !== s);
  dispatchEvent(new Event('resize')); // the map and clock redraw at their real size
}

// ----- Links into a section, tab or fold -----
function openHash() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { id = ''; }
  for (const link of document.querySelectorAll('.arrivals a')) {
    if(link.hash==='#'+id)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  const t = id && document.getElementById(id);
  const s = t ? t.closest('main > section') : null;
  if (!demo) {
    const planning = id === 'journeys' || ['family', 'first-visit', 'domestic', 'homecoming'].includes(s?.id);
    document.getElementById('journeys')?.classList.toggle('menu-off', !planning);
    const reading = tabbed.includes(s) || s?.classList.contains('discover');
    bar?.closest('section').classList.toggle('menu-off', !reading);
    for (const panel of tabbed) panel.classList.toggle('menu-off', !reading);
  }
  showMenu(menuSecs.includes(s) ? s : null);
  if (!t) return;
  if (tabbed.includes(s)) { active = keyOf(s); render(); }
  unfold(s);
  // Scroll once the section is laid out, and again after the map and clock redraw.
  requestAnimationFrame(() => t.scrollIntoView());
  setTimeout(() => t.scrollIntoView(), 250);
}
openHash();
addEventListener('hashchange', openHash);
document.addEventListener('focusin', (e) => { if (e.target.closest('.fold-body')) unfold(e.target.closest('main > section')); });
