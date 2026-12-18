import { $, el, svg, t } from './dom.js';

// Positions are district centres. The village directory contains no village coordinates.
export function memoryMap(districts, matches, select) {
  const ids = new Set(matches.map(m => m.district));
  const dots = new Map();
  const filter = el('select',{'aria-label':t('Filter matches by district','மாவட்டம் வாரியாகத் தேடு')},
    el('option',{value:''},t('All matching districts','பொருந்தும் மாவட்டங்கள்')),
    districts.filter(d=>ids.has(d.id)).map(d=>el('option',{value:d.id},t(d.name,d.ta))));
  const all = matches;
  function narrow(id) {
    filter.value = id;
    matches = id ? all.filter(m=>m.district === id) : all;
    start = 0;
    draw();
  }
  filter.onchange = () => narrow(filter.value);
  const plot = svg('svg',{viewBox:'0 0 240 280','aria-hidden':'true'});
  const caption = el('strong');
  const map = el('div',{class:'memory-plot'},plot,caption,
    el('small',{},t('District centres · not village locations','மாவட்ட மையங்கள் · ஊரின் இடங்கள் அல்ல')));
  for (const d of districts) {
    const dot = svg('circle',{cx:20+(d.lng-76.2)*49,cy:10+(13.6-d.lat)*46,r:ids.has(d.id)?6:3,
      class:ids.has(d.id)?'possible':'other'},svg('title',{},t(d.name,d.ta)));
    dots.set(d.id,dot);
    plot.append(dot);
  }
  if (ids.size > 1) {
    map.append(filter);
    for (const id of ids) dots.get(id).addEventListener('click',()=>narrow(id));
  }
  const results = el('div',{class:'memory-list'});
  function highlight(d) {
    plot.querySelector('.selected')?.classList.remove('selected');
    const dot = dots.get(d.id);
    dot.classList.add('selected');
    plot.append(dot);
    caption.textContent = t(d.name,d.ta);
  }
  let start = 0;
  function draw() {
    results.replaceChildren();
    for (const m of matches.slice(start,start+6)) {
      const district = districts.find(d => d.id === m.district);
      if (m === matches[start]) highlight(district);
      const why = m.exact ? t('Exact name','அதே பெயர்') : m.partial ? t('Name begins this way','பெயரின் தொடக்கம்') :
        !m.diff ? t('Similar sound','ஒத்த ஒலி') : t('Close spelling','ஒத்த பெயர்');
      results.append(el('button',{type:'button',class:'pin-option',on:{
        focus:()=>highlight(district),mouseenter:()=>highlight(district),click:()=>select(m,district)
      }},el('b',{},m.name), ' · '+m.taluk+' · '+t(district.name,district.ta),
      el('small',{},why+(m.nearby?t(' · Area clue matches',' · பகுதி பொருந்துகிறது'):''))));
    }
    if (matches.length > 6) {
      const turn = n => { start += n; draw(); results.querySelector('button').focus(); };
      results.append(el('div',{class:'memory-actions'},
        el('button',{class:'btn btn--ghost',type:'button',disabled:!start,on:{click:()=>turn(-6)}},t('Previous','முன்')),
        el('span',{},(start+1)+'–'+Math.min(start+6,matches.length)),
        el('button',{class:'btn btn--ghost',type:'button',disabled:start+6>=matches.length,on:{click:()=>turn(6)}},t('Next','அடுத்து'))));
    }
  }
  draw();
  return el('div',{class:'memory-comparison'},map,results);
}

export function welcome(match,district,from = '',target = $('#welcome-home')) {
  const line = svg('svg',{viewBox:'0 0 300 64','aria-hidden':'true'},
    svg('path',{d:'M10 48 Q70 -8 145 31 T290 14',pathLength:1}),
    svg('circle',{cx:10,cy:48,r:4}),svg('circle',{cx:290,cy:14,r:7}));
  target.replaceChildren(el('div',{class:'welcome-card'},
    el('div',{},el('span',{lang:'ta'},'ஊர் திரும்பும் பயணம்'),
      el('h2',{},t('Your journey home to ','உங்கள் ஊரை நோக்கி · '),match.name),
      el('p',{},[match.taluk,t(district.name,district.ta)].filter(Boolean).join(' · '))),el('div',{class:'home-arc'},line,from && el('p',{},from,' → ',match.name))));
}
