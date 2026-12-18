import { $, el, t } from './dom.js';

const categories = [
  [/ஊர் நண்ப|ஊர்நண்ப/, 'Ooru Nanbar (village host)'],
  [/வீட்டுச்? சமையல்|சமையல்|வீட்டு உணவு/, 'Home kitchen'],
  [/மெஸ்|தெரு உணவு/, 'Street food / mess'],
  [/உணவகம்/, 'Restaurant'],
  [/இனிப்பு|பலகாரம்/, 'Sweet / snack shop'],
  [/தங்கும்|தங்குமிடம்|விடுதி/, 'Hotel / homestay'],
  [/வழிகாட்டி/, 'Guide / trail host'],
  [/கைவினை|நெசவு|மண்பாண்ட/, 'Artisan / shop'],
  [/வண்டி|டாக்ஸி/, 'Cab / taxi / rental']
];
const fields = { 'என் பெயர்':'owner', 'கடை பெயர்':'place', 'கடையின் பெயர்':'place', 'இடத்தின் பெயர்':'place',
  'ஊர்':'town', 'கிராமம்':'town', 'தெரு':'area', 'பகுதி':'area', 'நேரம்':'hours', 'சிறப்பு':'story', 'மாவட்டம்':'district' };
const labels = new RegExp('(?:^|[.,।\\s])(' + Object.keys(fields).join('|') + ')(?! நண்ப)(?:[\\s:]+)', 'gu');

export function hostDraft(text) {
  const draft = {};
  const hits = [...text.matchAll(labels)];
  hits.forEach((hit, i) => {
    const value = text.slice(hit.index + hit[0].length, hits[i+1]?.index).replace(/[.,।\s]+$/u, '').trim();
    if (value) draft[fields[hit[1]]] = value;
  });
  draft.type = categories.find(([pattern]) => pattern.test(text))?.[1];
  if (/அசைவ/.test(text)) draft.diet = /(?:^|\s)சைவ/.test(text) ? 'Both' : 'Non-vegetarian';
  else if (/சைவ/.test(text)) draft.diet = 'Vegetarian';
  if (!hits.length) draft.story = text;
  return draft;
}

export function initHostVoice(localityReady) {
  if (location.hash === '#host-voice') $('#host-voice').open = true;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = $('#host-mic'), text = $('#host-transcript'), status = $('#host-feedback');
  const apply = $('#host-apply'), preview = $('#host-preview');
  const form = $('#join-form');
  // Transfer only the reviewed district ID, never the transcript or contact details.
  localityReady.then(locality => {
    const link = $('#host-account');
    link.addEventListener('click', () => {
      const url = new URL(link.href);
      if (locality.districtId()) url.searchParams.set('district', locality.districtId());
      else url.searchParams.delete('district');
      link.href = url.href;
    });
  });
  const inputs = { owner:'j-name', place:'j-place', town:'j-town', area:'j-area', hours:'j-hours', story:'j-story', diet:'j-diet' };
  const names = { owner:'பெயர்', place:'இடம்', town:'ஊர்', area:'பகுதி', hours:'நேரம்', story:'சிறப்பு', diet:'உணவு', type:'வகை', district:'மாவட்டம்' };
  function review() {
    const draft = hostDraft(text.value.trim());
    preview.replaceChildren(...Object.entries(draft).filter(([,v]) => v).map(([k,v]) =>
      el('li', {}, el('b', {}, t(k, names[k]) + ' · '), v)));
    apply.disabled = !text.value.trim();
    status.textContent = '';
  }
  text.addEventListener('input', review);
  apply.addEventListener('click', async () => {
    const draft = hostDraft(text.value.trim());
    const location = await localityReady;
    const skipped = [];
    if (draft.district && !await location.selectDistrict(draft.district)) skipped.push('district');
    for (const [key, id] of Object.entries(inputs)) {
      const input = $('#' + id);
      if (!draft[key]) continue;
      if (input.disabled || (input.value && input.value !== draft[key]) || (key === 'town' && skipped.includes('district'))
        || (input.maxLength > 0 && draft[key].length > input.maxLength)) { skipped.push(key); continue; }
      input.value = draft[key];
    }
    if (draft.type && !form.elements.type.value) form.elements.type.value = draft.type;
    status.textContent = skipped.length
      ? t('Check these fields manually: ', 'இவற்றைச் சரிபாருங்கள்: ') + skipped.map(k => t(k,names[k])).join(', ')
      : t('Review the form below. Nothing has been sent.', 'கீழே சரிபாருங்கள். இன்னும் அனுப்பப்படவில்லை.');
  });
  if (!Recognition) {
    mic.hidden = true;
    status.textContent = t('Speech input unavailable here. Type your Tamil description below.', 'தமிழில் கீழே எழுதுங்கள்.');
    return;
  }
  let rec;
  try { rec = new Recognition(); }
  catch {
    mic.hidden = true;
    status.textContent = t('Voice unavailable. Type in Tamil instead.', 'தமிழில் கீழே எழுதுங்கள்.');
    return;
  }
  rec.lang = 'ta-IN';
  rec.interimResults = false;
  let listening = false;
  function reset() {
    listening = false;
    mic.setAttribute('aria-pressed','false');
    mic.textContent = 'தமிழில் பேசுங்கள்';
  }
  rec.onresult = e => {
    const said = e.results[0]?.[0]?.transcript?.trim();
    if (!said) return;
    text.value = [text.value.trim(), said].filter(Boolean).join('. ').slice(0, text.maxLength);
    review();
  };
  rec.onerror = () => {
    reset();
    status.textContent = t('Check microphone access or type instead.', 'மைக்ரோஃபோனைச் சரிபார்க்கவும் அல்லது எழுதவும்.');
  };
  rec.onend = reset;
  mic.addEventListener('click', () => {
    if (listening) { rec.stop(); return; }
    try {
      listening = true;
      mic.setAttribute('aria-pressed','true');
      mic.textContent = 'நிறுத்து';
      status.textContent = t('Listening in Tamil…', 'கேட்கிறேன்…');
      rec.start();
    } catch { rec.onerror(); }
  });
}
