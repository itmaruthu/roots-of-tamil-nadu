import { $, el, t, icon } from './dom.js';

export function initPaati(finder) {
  const panel = $('#ask-paati');
  const status = $('#paati-status');
  const share = $('#paati-share');
  const preview = $('#paati-preview');
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  let active;
  function stop() {
    if (!active) return;
    const { rec, button } = active;
    active = null;
    button.setAttribute('aria-pressed','false');
    button.lastChild.textContent = 'தமிழில் பேசுங்கள்';
    status.textContent = '';
    rec.abort?.();
  }
  function invalidate() {
    share.hidden = true;
    preview.value = '';
  }
  function listen(field,button) {
    const same = active?.button === button;
    stop();
    if (same) return;
    try {
      const rec = new Speech();
      rec.lang = 'ta-IN';
      rec.interimResults = false;
      active = { rec,button };
      button.setAttribute('aria-pressed','true');
      button.lastChild.textContent = 'ரத்து செய்';
      status.textContent = t('Listening in Tamil…','கேட்கிறேன்…');
      rec.onresult = e => {
        if (active?.rec !== rec) return;
        const text = e.results[0]?.[0]?.transcript?.trim().replace(/[.?!。]+$/u,'');
        stop();
        if (text) {
          field.value = text.slice(0,field.maxLength);
          invalidate();
          field.focus();
          status.textContent = t('Check the name before continuing.','பெயரைச் சரிபாருங்கள்.');
        }
      };
      rec.onerror = () => {
        if (active?.rec !== rec) return;
        stop();
        status.textContent = t('Microphone unavailable. Type the answer instead.','குரல் பதிவு கிடைக்கவில்லை. எழுதுங்கள்.');
      };
      rec.onend = () => { if (active?.rec === rec) stop(); };
      rec.start();
    } catch {
      stop();
      status.textContent = t('Please type your answer.','பதிலை எழுதுங்கள்.');
    }
  }
  const questions = [
    ['ஊரின் பெயர் என்ன?', 'Village name', 'கானாடுகாத்தான்', 80],
    ['அருகில் எந்த ஊர் உள்ளது?', 'Nearby town or taluk', 'காரைக்குடி', 60],
    ['குலதெய்வக் கோயில் எது?', 'Family temple', 'அய்யனார்', 80]
  ];
  const fields = questions.map(([ta,en,placeholder,maxlength],i) => {
    const input = el('input',{id:'memory-'+i,placeholder,maxlength,autocomplete:'off'});
    input.oninput = () => { stop(); invalidate(); };
    const mic = el('button',{type:'button',class:'btn btn--ghost',lang:'ta','aria-pressed':'false',
      'aria-label':ta+' தமிழில் பேசுங்கள்'}, icon('mic'),el('span',{},'தமிழில் பேசுங்கள்'));
    mic.onclick = () => listen(input,mic);
    $('#paati-fields').append(el('div',{},el('label',{class:'field'},
      el('span',{lang:'ta'},ta),el('small',{lang:'en'},en),input),Speech && mic));
    return input;
  });
  const open = () => {
    const target = location.hash === '#ask-paati' ? panel : location.hash === '#village-finder' ? finder : null;
    if (target) target.open = true;
  };
  open();
  addEventListener('hashchange',open);
  document.querySelector('a[href="#ask-paati"]').onclick = () => { panel.open = true; fields[0].focus(); };
  panel.ontoggle = () => { if (!panel.open) stop(); };
  addEventListener('pagehide',stop);
  $('#clear-paati').onclick = () => {
    stop();
    fields.forEach(input => { input.value = ''; });
    invalidate();
    status.textContent = t('Answers cleared. Any clues already copied to the planner remain there.','பதில்கள் அழிக்கப்பட்டன. திட்டத்தில் சேர்த்தவை அங்கே இருக்கும்.');
  };
  $('#use-memory').onclick = () => {
    stop();
    const [village,town,temple] = fields.map(input => input.value.trim());
    if (!village) {
      fields[0].focus();
      status.textContent = t('Enter at least part of the village name.','ஊரின் பெயரில் ஒரு பகுதியையாவது எழுதுங்கள்.');
      return;
    }
    $('#village-clue').value = village;
    $('#village-near').value = town;
    $('#village-area').value = '';
    if (temple && !$('#r-temple').value.trim()) $('#r-temple').value = temple;
    finder.open = true;
    $('#village-search').requestSubmit();

  };
  function review(text) {
    stop();
    preview.value = text;
    share.hidden = false;
    preview.focus();
  }
  $('#invite-paati').onclick = () => {
    const lines = ['பாட்டி, நம் ஊர் எது? · Help me remember our village',
      ...questions.map(([ta,en]) => ta + ' · ' + en)];
    if (!['localhost','127.0.0.1','[::1]'].includes(location.hostname)) {
      lines.push(new URL('#ask-paati', location.origin + location.pathname).href);
    }
    review(lines.join('\n'));
  };
  $('#answer-paati').onclick = () => {
    const answers = fields.map((input,i) => input.value.trim() && questions[i][0]+' '+input.value.trim()).filter(Boolean);
    if (answers.length) review(answers.join('\n'));
    else status.textContent = t('Add a memory first.','முதலில் ஒரு நினைவைச் சேருங்கள்.');
  };
  $('#copy-paati').onclick = async () => {
    try {
      await navigator.clipboard.writeText(preview.value);
      status.textContent = t('Copied. Paste in a private family chat.','நகலெடுக்கப்பட்டது. குடும்பத்தினருக்கு மட்டும் அனுப்புங்கள்.');
    } catch {
      preview.select();
      status.textContent = t('Copy the selected text manually.','தேர்ந்தெடுத்த உரையை நகலெடுங்கள்.');
    }
  };
}
