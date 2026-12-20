import {TIERS,cabFor} from './cost.js';
const themes = {
  heritage:/heritage|palace|fort\b|museum|unesco|architecture|mansion|history|keeladi|monument|ruins|carving/i,
  spiritual:/temple|darshan|pilgrim|shrine|murugan|church|abodes|amman|shiva|girivalam|arupadai|sakthi|tirupati|monastery/i,
  nature:/coast|sea\b|beach|water|falls|lake|hills?|forest|tea\b|wildlife|birds?|garden|mountain|mist|island|valley/i,
  culture:/food|craft|weav|silk|cook|tiles|market|workshop|lunch|potter|village/i
};
export const matchesTheme=(text,theme)=>themes[theme]?.test(text) || false;

// A day returning to the same base. All values are planning assumptions.
export function estimateDay(x,{people=4,tier='comfortable',pace='standard'}={}) {
  const rates=TIERS[tier];
  const km=x.km*2;
  const hours=Math.ceil((km/35 + x.stops.length*(pace==='gentle'?1.25:0.75) + 1)*2)/2;
  const rooms=Math.ceil(people/2)*rates.room;
  const cab=Math.ceil(cabFor(people).day*rates.cabUp+Math.max(0,km-250)*15);
  const meals=people*rates.meal;
  const extras=people*200;
  return {hours,rooms,cab,meals,extras,cost:rooms+cab+meals+extras};
}

export function rankDays(anchor,options) {
  const {interest,month,limit,hours,budget}=options;
  return anchor.ext.map((x,i)=>{
    const matches=matchesTheme([x.title,x.why,...x.stops].join(' '),interest);
    const seasonal=(x.months || anchor.best || []).includes(month);
    const estimate=estimateDay(x,options);
    const far=!!limit && x.km>limit;
    const long=!!hours && estimate.hours>hours;
    const over=!!budget && estimate.cost>budget;
    const within=!far&&!long&&!over;
    const score=Number(within)*100-10*(Number(far)+Number(long)+Number(over))
      +Number(matches)*5+Number(seasonal)*2-x.km/200;
    return {i,matches,seasonal,within,far,long,over,score,...estimate};
  }).sort((a,b)=>b.score-a.score);
}

export function tourInfo(title,description,fare,group) {
  const days=group===1 || /^one-day/i.test(title)?1:Number((title+' '+description).match(/\b(\d+)[ -]days?\b/i)?.[1])||null;
  const prices=[...fare.matchAll(/₹\s*([\d,]+)/g)].map(m=>Number(m[1].replaceAll(',','')));
  return {title,description,fare,days,from:prices[0]??null,seasonal:group===2};
}
