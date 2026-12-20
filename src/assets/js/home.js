import { $, el, t } from './modules/dom.js';
import { rememberTrip } from './modules/homecoming.js';
import { memoryMatches, villageDirectory } from './modules/villages.js';

const form = $('#home-search'), input = $('#home-clue'), results = $('#home-results');
const how = $('#home-how'), steps = $('#home-steps');
how.onclick = () => {
  steps.hidden = !steps.hidden;
  how.setAttribute('aria-expanded',String(!steps.hidden));
  if (!steps.hidden) steps.scrollIntoView({block:'nearest'});
};
$('#home-example').onclick = () => {
  input.value = t('Kanadukathan','கானாடுகாத்தான்');
  form.requestSubmit();
};
let revision = 0;
input.oninput = () => { revision++; results.replaceChildren(); };
form.onsubmit = async event => {
  event.preventDefault();
  const id = ++revision;
  const clue = input.value.trim();
  if (!clue) { input.value = ''; input.reportValidity(); return; }
  results.textContent = t('Searching villages…','ஊர்களைத் தேடுகிறோம்…');
  const more = el('a',{href:'roots.html#village-finder'},t('Search by district or nearby town →','மாவட்டம் அல்லது அருகிலுள்ள ஊரால் தேடுங்கள் →'));
  try {
    const [directory,{districts}] = await Promise.all([villageDirectory(),
      fetch(new URL('../../data/districts.json',import.meta.url)).then(r=>r.json())]);
    if (id !== revision) return;
    const matches = memoryMatches(clue,directory,'');
    results.replaceChildren(el('p',{},matches.length ?
      t('Possible matches · Check with family before choosing.','சாத்தியமான ஊர்கள் · குடும்பத்துடன் சரிபார்க்கவும்.') :
      t('No close match. Try another spelling.','பொருத்தம் இல்லை. வேறு எழுத்தில் முயலுங்கள்.')));
    for (const m of matches.slice(0,3)) {
      const d = districts.find(item=>item.id===m.district);
      if (!d) continue;
      const choice = el('button',{type:'button'},el('strong',{},m.name),el('span',{},m.taluk+' · '+t(d.name,d.ta)+' →'));
      choice.onclick = () => {
        if (rememberTrip(d,m.name,m.taluk)) location.assign('roots.html#resume');
        else results.replaceChildren(t('Open the planner to enter your village manually.','திட்டத்தில் ஊரை நேரடியாக எழுதுங்கள்.'),more);
      };
      results.append(choice);
    }
    results.append(more);
  } catch {
    if (id !== revision) return;
    results.replaceChildren(t('Directory unavailable. Try again or open the planner.','பட்டியல் கிடைக்கவில்லை. மீண்டும் முயலுங்கள்.'),more);
  }
  results.focus({preventScroll:true});
  results.scrollIntoView({block:'nearest'});
};

// Keep search local. Only download the compact catalogue on first use.
const where = $('#where'), matches = $('#matches');
let catalogue;
async function discover() {
  const query = where.value.trim().toLowerCase();
  matches.replaceChildren();
  if (!query) return;
  const directory = el('a',{href:'districts.html'},t('Browse all 38 districts →','38 மாவட்டங்கள் →'));
  try {
    catalogue ??= fetch('data/discover.json').then(r => {
      if (!r.ok) throw new Error('Catalogue unavailable');
      return r.json();
    });
    const {search: rows, districts, routes = []} = await catalogue;
    if (where.value.trim().toLowerCase() !== query) return;
    const terms = query.replace(/temples/g,'temple').split(/\s+/);
    const found = rows.filter(row => {
      const text = row.join(' ').toLowerCase();
      return terms.every(word => text.includes(word));
    });
    const links = found.slice(0,5).map(([id,name,district]) =>
      el('a',{href:'places/'+id+'.html'},el('strong',{},name),el('small',{},district)));
    for (const [id,name,ta] of routes.filter(row => terms.every(word =>
      (row.join(' ')+' travel guide itinerary').toLowerCase().includes(word))).slice(0,2)) {
      links.unshift(el('a',{href:'guides/'+id+'.html'},t(name+' travel guide →',ta+' பயண வழிகாட்டி →')));
    }
    for (const [id, name, ta] of districts.filter(d => d.join(' ').toLowerCase().includes(query)).slice(0,3)) {
      links.push(el('a',{href:'districts.html#'+id},t(name+' district',ta+' மாவட்டம்')));
    }
    const interests=[
      ['artisan','Artisan workshops','கைவினை','tiles pottery weaving crafts'],
      ['cooking','Traditional cooking','சமையல்','food idli kitchen'],
      ['village','Village experiences','கிராமம்','rural'],
      ['culture','Cultural activities','பண்பாடு','dance music garland']
    ];
    for (const [key,en,ta,extra] of interests) {
      if (terms.every(word=>[key,en,ta,extra].join(' ').toLowerCase().includes(word)))
        links.unshift(el('a',{href:'experiences.html?category='+key},t(en,ta)+' →'));
    }
    matches.replaceChildren(...links, directory);
    if (!links.length) matches.prepend(el('p',{},t('No matching places. Try a district.','இடங்கள் இல்லை. மாவட்டத்தைத் தேடுங்கள்.')));
  } catch {
    catalogue = undefined;
    if (where.value.trim().toLowerCase() === query) matches.replaceChildren(directory);
  }
}
where.addEventListener('input',discover);
$('#destination').onsubmit = async event => {
  event.preventDefault();
  if (!where.value.trim()) return location.assign('districts.html');
  await discover();
  matches.querySelector('a')?.focus();
};
$('#destination').onkeydown = event => {
  if (event.key === 'Escape') { matches.replaceChildren(); where.focus(); }
};
