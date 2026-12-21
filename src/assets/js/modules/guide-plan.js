import { tripDesk } from './trip-desk.js';
import { currentTrip } from './homecoming.js';
import { comparison, explain } from './guide-comparison.js';
import { timelineButton } from './travel-book.js';
import { el, $, t } from './dom.js';
import { itinerary, tripIntent } from './recommend.js';
import { formatHour } from './hours.js';

const key = 'roots-companion-v1';
const today = (offset = 0) => new Date(Date.now() + (5.5 + 24 * offset) * 3600000).toISOString().slice(0, 10);
const money = n => '₹' + n.toLocaleString('en-IN');

export function guidePlanner({ rank, regions, scope, say, ctx, ready, page }) {
  let last, desk;
  const history = [];
  const demo = new URLSearchParams(location.search).has('pitch');
  const form = $('#guide-plan'), city = $('#guide-city'), start = $('#guide-date');
  const amount = $('#guide-budget'), panel = $('#companion'), actions = $('#trip-actions');
  if (location.hash === '#personalise') $('#personalise').open = true;
  start.min = start.value = today();
  for (const r of regions) city.append(el('option', { value: r.id }, t(r.name, r.ta || r.name)));

  const starters = $('#guide-start');
  const home = currentTrip();
  function prompts() {
    const pick = (label,request) => el('button',{class:'chip',type:'button',on:{click:async()=>{
      await ready;
      say('me',[label]);
      if (request) edit(request);
      else {
        const sc = scope(home.label.toLowerCase());
        if (sc.named) show({start:today(),days:Math.min(5,home.days||2),easy:true,interests:'heritage food'},sc);
        else say('bot',[t('Choose a nearby town in the planner.','அருகிலுள்ள ஊரைத் தேர்ந்தெடுங்கள்.')]);
      }
      $('#cc-log').scrollIntoView({block:'nearest'});
    }}},label);
    starters.replaceChildren(...(home && home.label!==last?.sc.name ?
      [pick(home.label+' · '+Math.min(5,home.days||2)+t(' days',' நாட்கள்'))] : []),
      ...(last ? [
        pick(last.late?t('Include mornings','காலையும் சேர்'):t('Keep mornings free','காலை ஓய்வு'),last.late?'include mornings':'keep mornings free'),
        pick(t('More local food','உள்ளூர் உணவு'), 'add more food'),
        pick(last.days<5?t('One more day','இன்னும் ஒரு நாள்'):t('One less day','ஒரு நாள் குறை'),last.days<5?'one more day':'one less day')
      ] : [
        pick(t('Madurai · temples & food','மதுரை · கோயில், உணவு'),'2 days in madurai temples food'),
        pick(t('Chennai · museums','சென்னை · அருங்காட்சியகம்'),'2 days in chennai museums'),
        pick(t('Thanjavur · gentle pace','தஞ்சாவூர் · மெதுவாக'),'1 day in thanjavur slow heritage')
      ]));
  }
  prompts();
  function save() {
    if (demo) return;
    try {
      // Never serialize the scoped catalogue, coordinates or conversation.
      if (!last || last.sc.located || last.sc.anchor.me) sessionStorage.removeItem(key);
      else {
        const {sc,ids,slots,schedule,...settings} = last;
        sessionStorage.setItem(key,JSON.stringify({...settings,area:sc.name}));
      }
    } catch { /* memory-only browsing */ }
  }
  function reset() {
    desk?.root.remove();
    desk=null;
    last = null;
    history.length = 0;
    save();
    panel.hidden = true;
    $('#route-compare')?.remove();
    prompts();
    form.reset();
    start.value = today();
    city.querySelector('[data-district]')?.remove();
    $('#cc-log').replaceChildren();
    say('bot',[t('Plan cleared. Where next?', 'திட்டம் அழிக்கப்பட்டது. அடுத்து எங்கே?')]);
  }
  function tools() {
    panel.hidden = false;
    prompts();
    if (!demo) {
      desk?.root.remove();
      desk=tripDesk(last,page,plan=>show(plan,plan.sc));
      actions.after(desk.root);
    }
    $('#route-compare')?.remove();
    if (history.length) panel.append(comparison(history.at(-1),last,undo));
    $('#trip-context').textContent = last.sc.name + ' · ' + last.days + t(last.days===1?' day':' days',' நாட்கள்') +
      ' · ' + t('Estimated ','மதிப்பீடு ') + money(last.estimate) + (last.budget == null ? '' : ' / '+ money(last.budget));
    const button = (name,click) => el('button',{type:'button',class:'chip chip--sm',on:{click}},name);
    actions.replaceChildren(
      button(last.easy ? t('Standard pace','வழக்கமான வேகம்') : t('Slow down','மெதுவாக'),()=>edit(last.easy?'standard pace':'slow down')),
      button(t('Spend less','செலவைக் குறை'),()=>edit('spend less')),
      button(t('Change stops','வேறு இடங்கள்'),()=>edit('swap stops')),
      ...(history.length ? [button(t('Undo','மீட்டமை'),undo)] : []),
      button(t('Clear plan','திட்டத்தை அழி'),reset));
  }
  function undo() {
    const prior = history.pop();
    if (prior) show(prior,prior.sc,true);
    else say('bot',[t('No earlier change in this session.','முந்தைய மாற்றம் இல்லை.')]);
  }
  function show(plan, sc, restore = false) {
    if (!Number.isInteger(plan.days) || plan.days < 1 || plan.days > 5) {
      say('bot',[t('Choose 1–5 days for a timed route. For longer journeys, use Find my roots.','1 முதல் 5 நாட்களைத் தேர்ந்தெடுக்கவும்.')]);
      return;
    }
    if (sc.far || !sc.pool.length) {
      say('bot',[t('No nearby listings for this area. Try another town.','அருகில் பதிவுகள் இல்லை. வேறு ஊரைத் தேர்ந்தெடுக்கவும்.')]);
      return;
    }
    if (plan.budget != null && (!Number.isSafeInteger(plan.budget) || plan.budget < 0 || plan.budget > 10000000)) {
      say('bot',[t('Enter a rupee amount up to ₹1,00,00,000.','சரியான ரூபாய் தொகையை எழுதுங்கள்.')]);
      return;
    }
    const date = new Date(plan.start + 'T00:00:00Z');
    const days = itinerary(rank(plan.interests, sc.pool), {...plan,weekday:date.getUTCDay(),anchor:sc.anchor});
    const stops = days.flat();
    const estimate = stops.reduce((sum,s)=>sum+s.cost,0);
    if (!stops.length && last && !restore) {
      say('bot',[t('No stops fit those limits. I kept your previous plan. Try a higher budget or fewer exclusions.',
        'பொருந்தும் இடங்கள் இல்லை. பழைய திட்டம் மாறவில்லை. செலவு வரம்பை உயர்த்திப் பாருங்கள்.')]);
      return;
    }
    const prior = last;
    if (prior && !restore) {
      history.push(prior);
      if (history.length > 10) history.shift();
    }
    last = {...plan,sc,estimate,schedule:days,ids:stops.map(s=>s.place.id),
      slots:days.flatMap((day,i)=>day.map(s=>i+'-'+s.hour))};
    save();
    city.querySelector('[data-district]')?.remove();
    if (!sc.region) city.append(el('option',{value:'district','data-district':true},sc.name));
    city.value = sc.region?.id || 'district';
    $('#guide-length').value = plan.days;
    $('#guide-easy').checked = plan.easy;
    $('#guide-interest').value = plan.interests;
    amount.value = plan.budget ?? '';
    start.value = plan.start;
    tools();
    const parts = [el('strong',{},sc.name,' · ',plan.easy?t('Easy pace','மெதுவாக'):t('Standard pace','வழக்கமான வேகம்'))];
    if (prior && prior.estimate !== estimate) parts.push(t('Estimated outings','சுற்றுலா மதிப்பீடு')+' · '+money(prior.estimate)+' → '+money(estimate));
    if (plan.start === today()) parts.push(t('Full-day outline for today. Skip any times already past.','இன்றைய முழுநாள் திட்டம். கடந்த நேரங்களைத் தவிர்க்கவும்.'));
    if (plan.easy) parts.push(t('Up to two stops a day with a midday break. Step-free access is unverified.',
      'நாளுக்கு இரண்டு இடங்கள் வரை. மதிய ஓய்வு உண்டு. படியில்லா அணுகலை உறுதி செய்யுங்கள்.'));
    if (plan.late) parts.push(t('Mornings left free.','காலை நேரம் ஓய்வுக்கு.'));
    let number = 0;
    for (const day of days) {
      parts.push(el('b',{},date.toLocaleDateString(t('en-IN','ta-IN'),{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})));
      parts.push(day.length ? el('ul',{class:'cc-list'},...day.map(({place,hour,cost}) =>
        el('li',{},++number+'. ',formatHour(hour),' · ',el('a',{href:ctx.placeUrl(place.id)},place.name),' · '+money(cost))))
        : t('Free day. No other open stops fit the limits.','பொருந்தும் இடங்கள் இல்லை. ஓய்வு நாள்.'));
      date.setUTCDate(date.getUTCDate()+1);
    }
    if (stops.length && !demo) parts.push(explain(days));
    if (stops.length) parts.push(el('a',{href:page('packages.html?stops='+last.ids.join(',')+'#build')},
      t('Edit stops and estimate cost →','இடங்களை மாற்றி செலவு பார்க்க →')));
    if (stops.length && !demo) parts.push(timelineButton('Aatruppadai',days.map((day,i)=>({
      title:sc.name+' · '+new Date(Date.parse(plan.start)+i*86400000).toISOString().slice(0,10),
      detail:day.map(s=>formatHour(s.hour)+' '+s.place.name).join(' · ') || t('Free day','ஓய்வு நாள்')
    }))));
    if (plan.dailyLimit) parts.push(money(plan.budget/plan.days)+t(' per day',' ஒரு நாளுக்கு'));
    parts.push(t('Illustrative allowances per person, split equally across days. Excludes transport, hotels and purchases. Check hours and access. Try “skip temples” or “under ₹1,200”.',
      'ஒருவருக்கான தோராயச் செலவு. நாட்களுக்கு சமமாகப் பிரிக்கப்படும். போக்குவரத்து, தங்குமிடம், பொருள் வாங்குதல் சேராது. நேரத்தை உறுதி செய்யுங்கள்.'));
    say('bot',parts,restore);
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const r = regions.find(r=>r.id===city.value);
    show({start:start.value,days:Number($('#guide-length').value),interests:$('#guide-interest').value,
      easy:$('#guide-easy').checked,budget:amount.value===''?null:amount.valueAsNumber},r?scope(r.name.toLowerCase()):last.sc);
    $('#cc-log').scrollIntoView({block:'nearest'});
  });
  function edit(q) {
    if (desk && !/clear plan|start over/.test(q) && desk.handle(q)) {
      say('bot',[t('Use the options above your itinerary.','மேலே உள்ள விருப்பங்களைப் பயன்படுத்தவும்.')]);
      return true;
    }
    if (last && /^(compare( plans)?|what changed|ஒப்பிடு)\??$/.test(q)) {
      const diff = $('#route-compare');
      if (diff) {
        diff.open = true;
        diff.scrollIntoView({block:'nearest'});
      }
      say('bot',[diff ? t('I opened both plans above. You can restore the previous one.', 'இரு திட்டங்களும் மேலே உள்ளன.') :
        t('Change the pace or budget first to compare plans.','முதலில் வேகம் அல்லது செலவை மாற்றுங்கள்.')]);
      return true;
    }
    if (last && /^(undo|undo last change|மீட்டமை)$/.test(q)) { undo(); return true; }
    if (last && /^(clear plan|start over|reset plan|திட்டத்தை அழி)$/.test(q)) { reset(); return true; }
    const swap = last && q.match(/^(?:swap|replace|remove|skip|drop) (?:the )?(?:stop )?(\d+|first|last|stops)(?: stop)?$/);
    const plan = swap ? {...last} : tripIntent(q,last);
    if (!plan) return false;
    if (swap) {
      const n = swap[1]==='first'?1:swap[1]==='last'?last.ids.length:Number(swap[1]);
      const ids = swap[1]==='stops'?last.ids:[last.ids[n-1]];
      if (!ids[0]) { say('bot',[t('Choose a stop number from this plan.','திட்டத்தில் உள்ள இட எண்ணைத் தேர்ந்தெடுக்கவும்.')]); return true; }
      plan.excluded = [...(last.excluded||[]),...ids];
      if (/^(remove|skip|drop)/.test(q) && ids.length===1) {
        plan.freeSlots = [...(last.freeSlots||[]),last.slots[n-1]];
      }
    }
    const sc = scope(q);
    if (last && sc.named && sc.name!==last.sc.name) plan.excluded = [];
    if (last && (last.easy!==plan.easy || (sc.named && sc.name!==last.sc.name))) plan.freeSlots = [];
    const startDate = /tomorrow|நாளை/.test(q)?today(1):/today|இன்று/.test(q)?today():last?.start||today();
    show({...plan,start:startDate},sc.named?sc:last?.sc||sc);
    return true;
  }
  edit.context = () => last?.sc;
  if (!demo) ready.then(()=>{
    if (last) return;
    try {
      const handoff = JSON.parse(sessionStorage.getItem('roots-guide-handoff'));
      sessionStorage.removeItem('roots-guide-handoff');
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (handoff) {
        const sc = scope(handoff.district.toLowerCase());
        if (sc.named) {
          say('bot',[t('Using your homecoming district for up to five days. Your original plan stays separate.',
            'உங்கள் மாவட்டத்தில் ஐந்து நாட்கள் வரை. பழைய திட்டம் மாறாது.')],true);
          show({start:today(),days:Math.min(5,handoff.days),interests:'heritage food',easy:true},sc,true);
        }
      } else if (saved && saved.start >= today()) {
        const sc = scope(saved.area.toLowerCase());
        if (sc.named) show(saved,sc,true);
      }
    } catch { /* Storage may be unavailable. The guide still works in memory. */ }
  });
  return edit;
}
