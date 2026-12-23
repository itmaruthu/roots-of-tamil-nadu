import { memoryMatches, villageDirectory } from './villages.js';
import { $, el, t, icon } from './dom.js';

export function initPaati(finder) {
  const panel = $('#ask-paati');
  const status = $('#paati-status');
  const share = $('#paati-share');
  const preview = $('#paati-preview');
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  let active, reading;
  const guide = $('#paati-guide'), read = $('#paati-read'), next = $('#paati-next');
  let turn = 0, guided = false;
  function hush() {
    if (!reading) return;
    reading = null;
    speechSynthesis.cancel();
    read.setAttribute('aria-pressed','false');
  }
  function stop() {
    hush();
    if (!active) return;
    const { rec, button } = active;
    active = null;
    button.setAttribute('aria-pressed','false');
    button.lastChild.textContent = 'தமிழில் பேசுங்கள்';
    button.setAttribute('aria-label',button.dataset.question+' தமிழில் பேசுங்கள்');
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
      button.setAttribute('aria-label',button.dataset.question+' ரத்து செய்');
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
      'data-question':ta,'aria-label':ta+' தமிழில் பேசுங்கள்'}, icon('mic'),el('span',{},'தமிழில் பேசுங்கள்'));
    mic.onclick = () => listen(input,mic);
    $('#paati-fields').append(el('div',{},el('label',{class:'field'},
      el('span',{lang:'ta'},ta),el('small',{lang:'en'},en),input),Speech && mic));
    return input;
  });
  const prompts = [
    t('Paati, what did you call our village? Try the first few sounds or skip this question.',
      'பாட்டி, நம் ஊரை எப்படி அழைப்பீர்கள்? தெரியாவிட்டால் அடுத்த கேள்விக்குச் செல்லலாம்.'),
    t('Do you remember a nearby town or taluk? Leave this blank if you’re unsure.',
      'அருகில் எந்த ஊர் அல்லது வட்டம் இருந்தது? தெரியாவிட்டால் விட்டுவிடலாம்.'),
    t('Was there a family temple? We’ll keep it for your planner. It won’t change the matches.',
      'குலதெய்வக் கோயில் நினைவிருக்கிறதா? இது பயணத் திட்டத்துக்கு மட்டும். ஊர் தேடலை மாற்றாது.')
  ];
  let conversation = 0;
  async function askAboutArea(name, revision) {
    try {
      const directory = await villageDirectory();
      if (revision !== conversation || !panel.open || fields[0].value.trim() !== name) return;
      const matches = memoryMatches(name,directory,'');
      const taluks = [...new Set(matches.map(m => m.taluk))];
      if (!taluks.length || taluks.length > 4) return;
      $('#paati-prompt').textContent = t(
        'For “'+name+'”, the directory suggests '+taluks.join(' or ')+'. Does a taluk sound familiar? You can type another town or skip.',
        '“'+name+'” என்ற பெயருக்கு '+taluks.join(' அல்லது ')+' வட்டம் பொருந்தலாம். ஏதேனும் நினைவிருக்கிறதா? வேறு ஊரை எழுதலாம் அல்லது தவிர்க்கலாம்.');
    } catch { /* The generic question also works offline. */ }
  }
  function showTurn(index, focus = true) {
    conversation++;
    stop();
    turn = index;
    status.textContent = '';
    guide.setAttribute('aria-pressed',String(guided));
    guide.textContent = guided ? t('Show all answers','அனைத்து பதில்களும்') : t('One question at a time','ஒன்றாகக் கேட்போம்');
    $('#paati-dialogue').hidden = $('#paati-turns').hidden = !guided;
    read.hidden = !guided || !window.speechSynthesis || !window.SpeechSynthesisUtterance;
    $('#paati-fields').classList.toggle('guided',guided);
    fields.forEach((field,i) => { field.closest('.field').parentElement.hidden = guided && turn !== i; });
    $('#paati-count').textContent = t('Family conversation','குடும்ப உரையாடல்')+' · '+(turn+1)+' / '+fields.length;
    $('#paati-prompt').textContent = prompts[turn];
    if (guided && turn === 1 && fields[0].value.trim()) askAboutArea(fields[0].value.trim(),conversation);
    $('#paati-trail').replaceChildren(...fields.slice(0,turn).map((field,i) =>
      el('button',{type:'button',on:{click:()=>showTurn(i)}},t(questions[i][1],questions[i][0])+' · '+(field.value.trim() || t('Skipped','தவிர்த்தது'))+' ↶')));
    $('#paati-prev').disabled = !turn;
    next.textContent = turn === fields.length-1 ? t('Review clues','பதில்களைச் சரிபார்') : t('Next question →','அடுத்த கேள்வி →');
    if (focus) fields[turn].focus();
  }
  guide.onclick = () => { guided = !guided; showTurn(0); };
  $('#paati-prev').onclick = () => showTurn(turn-1);
  next.onclick = () => {

    if (turn < fields.length-1) return showTurn(turn+1);
    guided = false;
    showTurn(0);
  };
  read.onclick = () => {
    if (reading) return hush();
    stop();
    const speech = new SpeechSynthesisUtterance(questions[turn][0]);
    speech.lang = 'ta-IN';
    speech.rate = .85;
    reading = speech;
    read.setAttribute('aria-pressed','true');
    speech.onend = speech.onerror = event => {
      if (reading !== speech) return;
      reading = null;
      read.setAttribute('aria-pressed','false');
      if (event.type === 'error') status.textContent = t('Tamil speech unavailable. Read the question above.','தமிழ் குரல் கிடைக்கவில்லை. மேலே உள்ள கேள்வியைப் படியுங்கள்.');
    };
    try { speechSynthesis.speak(speech); }
    catch { speech.onerror({type:'error'}); }
  };
  const open = () => {
    if (location.hash === '#family-story') {
      panel.open = true;
      guided = true;
      showTurn(0,false);
      panel.scrollIntoView({block:'start'});
      return;
    }
    const target = location.hash === '#ask-paati' ? panel : location.hash === '#village-finder' ? finder : null;
    if (target) target.open = true;
  };
  open();
  addEventListener('hashchange',open);
  for (const link of document.querySelectorAll('a[href="#ask-paati"]')) {
    link.onclick = () => { panel.open = true; guided = true; showTurn(0); };
  }
  panel.ontoggle = () => { if (!panel.open) stop(); };
  addEventListener('pagehide',stop);
  $('#clear-paati').onclick = () => {
    stop();
    fields.forEach(input => { input.value = ''; });
    invalidate();
    showTurn(0,false);
    status.textContent = t('Answers cleared. Any clues already copied to the planner remain there.','பதில்கள் அழிக்கப்பட்டன. திட்டத்தில் சேர்த்தவை அங்கே இருக்கும்.');
  };
  $('#use-memory').onclick = () => {
    stop();
    const [village,town,temple] = fields.map(input => input.value.trim());
    if (!village) {
      const area = $('#area-search');
      const note = $('#clue-note');
      if (temple && !note.value) note.value = temple;
      if (town) {
        area.elements.town.value = town;
        area.elements.town.dispatchEvent(new Event('input',{bubbles:true}));
        area.requestSubmit();
      }
      panel.open = false;
      $('#limited-clues').open = true;
      location.hash = 'limited-clues';
      return;
    }
    $('#area-selection').hidden = $('#use-area').hidden = true;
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
