import {el,t} from './dom.js';
import {formatHour} from './hours.js';

const money = value => '₹'+value.toLocaleString('en-IN');
const pace = plan => plan.easy ? t('Gentle','மெதுவாக') : t('Standard','வழக்கமாக');

export function comparison(before,after,undo) {
  const change = after.estimate-before.estimate;
  const cost = change ? (change>0?'+':'−')+money(Math.abs(change)) : t('Same estimate','அதே மதிப்பீடு');
  const summary = el('summary',{},t('Compare plans','திட்டங்களை ஒப்பிடு'),
    el('span',{},before.ids.length+' → '+after.ids.length+t(' stops',' இடங்கள்')+' · '+cost));
  const columns = el('div',{class:'route-pair'});
  for (const plan of [before,after]) {
    columns.append(el('div',{},el('strong',{},plan===after?t('Now','இப்போது'):t('Before','முன்பு')),
      el('b',{},plan.sc.name),el('span',{},plan.start+' · '+pace(plan)),
      el('span',{},money(plan.estimate)+t(' per person',' ஒருவருக்கு')),
      ...plan.schedule.map((day,i)=>el('p',{},el('b',{},t('Day ','நாள் ')+(i+1)),
        day.length ? day.map(({place,hour})=>el('span',{},formatHour(hour)+' · '+place.name)) : t('Free day','ஓய்வு நாள்')))));
  }
  return el('details',{id:'route-compare'},summary,columns,
    el('p',{class:'note'},t('Estimated outings only. Transport and stays excluded.','சுற்றுலா மதிப்பீடு மட்டும். பயணம், தங்குமிடம் சேர்க்கப்படவில்லை.')),
    el('button',{type:'button',class:'chip',on:{click:undo}},t('Restore previous plan','முந்தைய திட்டத்தை மீட்டமை')));
}

export function explain(days) {
  const groups = {eat:t('Food','உணவு'),market:t('Shopping','கடைகள்'),temple:t('Temple','கோயில்'),heritage:t('Heritage','மரபு'),trips:t('Outdoors','இயற்கை')};
  return el('details',{class:'guide-reasons'},el('summary',{},t('Why these stops?','இந்த இடங்கள் ஏன்?')),
    el('p',{},t('I ranked the catalogue by your interests, then checked listed hours, variety and distance. Distances are straight lines from the previous stop. Confirm access before travelling.',
      'விருப்பம், திறக்கும் நேரம், பல்வகை இடங்கள், தூரம் ஆகியவற்றைக் கணக்கிட்டேன். முந்தைய இடத்திலிருந்து நேர்கோட்டுத் தூரம் காட்டப்படுகிறது.')),
    ...days.flatMap(day=>day.map(({place,hour,group,km},i)=>el('p',{},el('b',{},place.name),' · ',
      groups[group] || t('Visit','பயணம்'),' · ',formatHour(hour)+'–'+formatHour(hour+1),
      i && Number.isFinite(km) ? ' · '+km.toFixed(1)+t(' km',' கி.மீ.') : ''))));
}
