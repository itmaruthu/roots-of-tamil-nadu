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
