const themes = {
  heritage:/heritage|palace|fort\b|museum|unesco|architecture|mansion|history|keeladi|monument|ruins|carving/i,
  spiritual:/temple|darshan|pilgrim|shrine|murugan|church|abodes|amman|shiva|girivalam|arupadai|sakthi|tirupati|monastery/i,
  nature:/coast|sea\b|beach|water|falls|lake|hills?|forest|tea\b|wildlife|birds?|garden|mountain|mist|island|valley/i,
  culture:/food|craft|weav|silk|cook|tiles|market|workshop|lunch|potter|village/i
};
export const matchesTheme=(text,theme)=>themes[theme]?.test(text) || false;

export function rankDays(anchor,{interest,month,limit}) {
  return anchor.ext.map((x,i)=>{
    const matches=matchesTheme([x.title,x.why,...x.stops].join(' '),interest);
    const seasonal=(x.months || anchor.best || []).includes(month);
    const within=!limit || x.km<=limit;
    return {i,matches,seasonal,within,score:Number(within)*10+Number(matches)*5+Number(seasonal)*2-x.km/200};
  }).sort((a,b)=>b.score-a.score);
}

export function tourInfo(title,description,fare,group) {
  const days=group===1 || /^one-day/i.test(title)?1:Number((title+' '+description).match(/\b(\d+)[ -]days?\b/i)?.[1])||null;
  const prices=[...fare.matchAll(/₹\s*([\d,]+)/g)].map(m=>Number(m[1].replaceAll(',','')));
  return {title,description,fare,days,from:prices[0]??null,seasonal:group===2};
}
