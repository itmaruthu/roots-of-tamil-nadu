import { $, el, t } from './dom.js';
import { soundKey, villageDirectory } from './villages.js';

// One document keeps unsent fields in memory across views. Only navigation IDs go in the URL.
export function initRootsViews() {
  const params = new URLSearchParams(location.search);
  if (params.has('pitch')) return;
  const main = $('.roots-page');
  const tabs = main.querySelectorAll('[data-view]');
  const screens = main.querySelectorAll('[data-screen]');
  const title = document.title;
  const destinations = new Set([...tabs].map(tab => tab.hash));
  function render() {
    const id = location.hash.slice(1);
    const target = id ? document.getElementById(id) : null;
    const callback = params.has('code') || params.has('error') || /^(access_token|error)=/.test(id);
    let screen = target?.closest('[data-screen]')?.dataset.screen;
    if (!screen) screen = id === 'resume' || id === 'journey' || (!id && params.has('district')) ? 'plan' : 'discover';
    if (callback && (!id || id.includes('='))) screen = 'account';
    const asking = id === 'research-enquiry';
    const active = screen === 'account' ? (asking ? 'research' : 'track') : screen;
    main.dataset.view = active;
    for (const section of screens) section.hidden = section.dataset.screen !== screen;
    for (const tab of tabs) {
      if (tab.dataset.view === active) {
        tab.setAttribute('aria-current','page');
        document.title = tab.textContent + ' · ' + title;
      } else tab.removeAttribute('aria-current');
    }
    $('#service-start').hidden = !asking;
    $('#tracking-content').hidden = asking;
    $('.change-service').hidden = !asking;
    if (!asking) $('#service-choice').hidden = true;
    else if (!$('.service-intake')) $('#service-choice').hidden = !$('#service-choice').textContent;
    $('#request-heading').textContent = asking ?
      t('Request village research','ஊர் ஆய்வுக் கோரிக்கை') : t('My homecoming requests','என் கோரிக்கைகள்');
    if (asking) {
      const intake = $('.service-intake');
      if (intake) intake.open = true;
    }
    if (screen !== 'discover') $('#ask-paati').open = false;
    if (target?.matches('details')) target.open = true;
    if (id === 'limited-clues' || id === 'village-finder') $('#ask-paati').open = false;
    if (id === 'village-finder' || id === 'family-story' || id === 'ask-paati') $('#limited-clues').open = false;
    if (id === 'limited-clues' || id === 'ask-paati' || id === 'family-story') $('#village-finder').open = false;
    if (id === 'resume' || id === 'family-story') return;
    const top = $('.roots-heading');
    const destination = !id || destinations.has(location.hash) || asking
      ? top : target || top;
    if (id || callback) {
      destination.scrollIntoView({block:'start',behavior:'instant'});
      const focus = destination === top ? $('a[aria-current]',top) :
        (destination.matches('details') ? $('summary',destination) : destination);
      focus?.focus({preventScroll:true});
    }
  }
  render();
  // Native fragment scrolling happens after deferred modules on a fresh page.
  if (destinations.has(location.hash)) {
    const firstHash = location.hash;
    window.addEventListener('load', () => requestAnimationFrame(() => {
      if (location.hash === firstHash && !document.activeElement.matches('input,select,textarea,button')) {
        $('.roots-heading').scrollIntoView({block:'start',behavior:'instant'});
      }
    }), {once:true});
  }
  for (const tab of tabs) tab.addEventListener('click', event => {
    if (tab.hash === location.hash) {
      event.preventDefault();
      render();
    }
  });
  window.addEventListener('hashchange',render);
}

// A town can identify candidate districts, never an ancestral village.
export function initAreaSearch() {
  const form = $('#area-search');
  const town = form.elements.town;
  const result = $('#area-results');
  const submit = $('button',form);
  const keys = new Map();
  const placeKey = name => {
    if (!keys.has(name)) keys.set(name,soundKey(name));
    return keys.get(name);
  };
  let version = 0;
  function clearArea() {
    $('#area-selection').hidden = true;
    $('#use-area').hidden = true;
  }
  $('#village-search').addEventListener('input', clearArea);
  town.oninput = () => {
    clearArea();
    version++;
    submit.disabled = false;
    result.replaceChildren();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const key = soundKey(town.value);
    if (key.length < 3) {
      result.textContent = t('Enter a longer place name.','ஊரின் பெயரைச் சற்று விரிவாக எழுதுங்கள்.');
      return;
    }
    const revision = ++version;
    submit.disabled = true;
    result.textContent = t('Checking the directory…','தேடுகிறது…');
    try {
      const entries = await villageDirectory();
      if (revision !== version) return;
      const areas = new Set();
      for (const item of entries) {
        if (key === placeKey(item.taluk) || key === item.key || key === placeKey(item.district)) {
          areas.add(item.district);
        }
      }
      result.replaceChildren(el('p',{},areas.size ?
        t('Choose a possible district to narrow your search.','தேடலைக் குறுக்க ஒரு மாவட்டத்தைத் தேர்ந்தெடுங்கள்.') :
        t('No district found. Try a different spelling or ask for a taluk name.','மாவட்டம் கிடைக்கவில்லை. வேறு எழுத்து வடிவம் அல்லது வட்டத்தின் பெயரை முயலுங்கள்.')));
      const area = $('#village-area');
      for (const option of area.options) {
        if (!areas.has(option.value)) continue;
        const choose = el('button',{type:'button',class:'chip'},option.textContent);
        choose.onclick = () => {
          area.value = option.value;
          $('#village-near').value = town.value.trim();
          area.dispatchEvent(new Event('input',{bubbles:true}));
          $('#area-selection').textContent = option.textContent + ' · ' + town.value.trim();
          $('#area-selection').hidden = false;
          $('#use-area').hidden = false;
          result.replaceChildren();
          $('#use-area').focus();
        };
        result.append(choose);
      }
    } catch {
      result.textContent = t('The directory could not load. Check your connection and try again.','பட்டியலை ஏற்ற முடியவில்லை. மீண்டும் முயலுங்கள்.');
    } finally {
      if (revision === version) submit.disabled = false;
    }
  };
}
