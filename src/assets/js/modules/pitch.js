import { $, el } from './dom.js';

const family = 'roots.html?district=sivaganga&village=Kanadukathan&temple=Ayyanar&family=Raman&from=Singapore&days=5';
const steps = [
  ['0:00', '', 'One name, one journey', 'A family in Singapore remembers a village name. Where do they begin?'],
  ['0:25', 'roots.html', 'From memory to a map', 'Find Kanadukathan in Tamil. A match is a lead, never proof of ancestry.', '#village-finder'],
  ['1:00', family, 'Five days in Sivaganga', 'Show how the village anchors a day-by-day homecoming.', '.roots-days'],
  ['1:40', 'aatruppadai.html', 'Aatruppadai AI', 'Add two gentle days in Madurai for temples and food.', '#cc-log'],
  ['2:20', 'join.html', 'A host speaks Tamil', 'A sample transcript becomes an editable listing for Selvi.', '#host-voice'],
  ['2:55', 'roots.html', 'Ask for a welcome', 'Request a host for the village visit in the simulation.', '#live-requests'],
  ['3:25', 'nanbar.html', 'Ooru Nanbar', 'Accept the visit as the local host.', '#live-requests'],
  ['3:55', 'dept.html', 'The district view', 'Track accepted visits without exposing family details.', '#live-requests'],
  ['4:30', family, 'A memory for the next generation', 'Ask for a Sivaganga pilot. Ten hosts, thirty families, one journey home.', '#living-card']
];
const index = Number(new URLSearchParams(location.search).get('pitch')) - 1;
const at = steps[index] ? index : 0;
const [time,, title, cue, target] = steps[at];
if (!at) {
  try { sessionStorage.removeItem('pitch-request'); } catch { /* no storage */ }
}
document.addEventListener('submit', event => {
  if (event.target.matches('#join-form, #nb-form')) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);

function go(i) {
  if (i < 0) return;
  if (i > at && (at === 5 || at === 6)) $('#demo-action:not([hidden])')?.click();
  const next = i % steps.length;
  const url = new URL(steps[next][1], new URL('../../../', import.meta.url));
  url.searchParams.set('pitch', next + 1);
  location.assign(url);
}
const quit = () => location.assign(location.pathname);
const button = (label, click, extra = {}) => el('button', {
  type:'button', class:'pitch-btn', on:{click}, ...extra
}, label);
const bar = el('nav', {class:'pitch', 'aria-label':'Five-minute presentation'},
  el('p', {class:'pitch-n'}, time),
  el('div', {class:'pitch-say'}, el('b', {}, (at+1) + '/9 · ' + title), el('span', {}, cue)),
  el('div', {class:'pitch-nav'},
    button('Back', () => go(at-1), {disabled:!at}),
    button(at === steps.length-1 ? 'Restart' : 'Next', () => go(at+1), {class:'pitch-btn pitch-btn--next'}),
    button('×', quit, {'aria-label':'Exit presentation', class:'pitch-btn pitch-btn--x'})));
document.body.classList.add('has-pitch');
document.body.append(bar);
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea,[contenteditable],[role=tab]')) return;
  if (e.key === 'ArrowRight') go(at+1);
  if (e.key === 'ArrowLeft') go(at-1);
  if (e.key === 'Escape') quit();
});

async function wait(selector) {
  for (let n = 0; n < 160; n++) {
    if ($(selector)) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw Error(selector);
}

async function prepare() {
  if (document.readyState !== 'complete') await new Promise(resolve => window.addEventListener('load', resolve));
  if (at === 1) {
    $(target).open = true;
    $('#village-clue').value = 'கானாடுகாத்தான்';
    $('#village-search').requestSubmit();
    await wait('#village-results button');
  }
  if (at === 3) {
    await wait('#guide-city option[value=madurai]');
    $('#personalise').open = true;
    $('#guide-city').value = 'madurai';
    $('#guide-interest').value = 'temples and food';
    $('#guide-length').value = '2';
    $('#guide-easy').checked = true;
    $('#guide-plan').requestSubmit();
    await wait('#cc-log li');
    $('#personalise').open = false;
  }
  if (at === 4) {
    $(target).open = true;
    $('#host-transcript').value = 'கடை பெயர் செல்வி சமையல். மாவட்டம் மதுரை. ஊர் வாடிப்பட்டி. நேரம் காலை 9 முதல் 2 வரை. சிறப்பு சைவ உணவு.';
    $('#host-transcript').dispatchEvent(new Event('input'));
    await wait('#host-preview li');
  }
  if (target === '#live-requests') await wait('#request-data[data-sample]');
  if (at === 2 || at === 8) await wait('.roots-days');
  if (at === 8) await wait('#living-card[data-ready]');
  await document.fonts.ready;
  const focusTarget = at === 1 && innerWidth <= 800 ? '#village-results' : target;
  if (focusTarget) window.scrollTo({top: $(focusTarget).getBoundingClientRect().top + scrollY - 90, behavior:'instant'});
  bar.dataset.ready = 'true';
}
prepare().catch(() => {
  bar.querySelector('span').textContent = 'Section unavailable. Continue with Next or open the offline deck.';
  bar.dataset.error = 'true';
});
