import { $, el, svg, t } from './dom.js';

// Positions are district centres. The village directory contains no village coordinates.
export function memoryMap(districts, matches, select, clues = {}) {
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
      const evidence = [
        m.exact ? t('The written name matches exactly.','ஊரின் பெயர் அப்படியே பொருந்துகிறது.') :
        m.partial ? t('The name starts with the sounds you entered.','நீங்கள் சொன்ன ஒலியுடன் பெயர் தொடங்குகிறது.') :
        !m.diff ? t('Both names have the same simplified Tamil sound pattern.','இரு பெயர்களின் ஒலி வடிவமும் ஒத்திருக்கிறது.') :
        t('The sounds are close, but the spelling differs.','ஒலி நெருக்கமாக உள்ளது. எழுத்து மாறுகிறது.'),
        clues.area && t('Within your selected district.','நீங்கள் தேர்ந்தெடுத்த மாவட்டத்தில் உள்ளது.'),
        clues.near && (m.nearby ?
          t('Your area clue resembles the taluk or district name.','உங்கள் குறிப்பு வட்டம் அல்லது மாவட்டப் பெயருடன் ஒத்திருக்கிறது.') :
          t('Area clue unconfirmed. The directory checks taluk and district names, not distances.',
            'பகுதி உறுதியாகவில்லை. வட்டம், மாவட்டப் பெயர்கள் மட்டுமே ஒப்பிடப்படுகின்றன.')),
        t('Confirm the village with a relative. Temple details are not checked.',
          'உறவினரிடம் ஊரை உறுதிப்படுத்துங்கள். கோயில் விவரம் சரிபார்க்கப்படவில்லை.')
      ].filter(Boolean);
      const reason = el('details',{class:'atlas-why'},
        el('summary',{},t('Why this match?','ஏன் இந்தப் பொருத்தம்?')),
        el('ul',{},evidence.map(item=>el('li',{},item))));
      reason.ontoggle = () => { if (reason.open) highlight(district); };
      results.append(el('button',{type:'button',class:'pin-option',on:{
        focus:()=>highlight(district),mouseenter:()=>highlight(district),click:()=>select(m,district)
      }},el('b',{},m.name), ' · '+m.taluk+' · '+t(district.name,district.ta),
      el('small',{},why+(m.nearby?t(' · Area clue matches',' · பகுதி பொருந்துகிறது'):''))),reason);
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
  const comparison = el('div',{class:'memory-comparison'},map,results);
  if (!clues.refine || clues.area || ids.size < 2 || ids.size > 5) return comparison;
  const follow = el('div',{class:'atlas-refine'},el('strong',{},
    t('Which district sounds familiar?','எந்த மாவட்டம் நினைவிருக்கிறது?')));
  for (const d of districts.filter(d=>ids.has(d.id))) {
    follow.append(el('button',{type:'button',class:'chip',on:{click:()=>clues.refine(d.id)}},t(d.name,d.ta)));
  }
  follow.append(el('button',{type:'button',class:'chip',on:{click:()=>{
    follow.remove();
    results.querySelector('button').focus();
  }}},t('Unsure · compare all','தெரியவில்லை · ஒப்பிடு')));
  return el('div',{},follow,comparison);
}

export function welcome(match,district,from = '',target = $('#welcome-home')) {
  // A symbolic Tamil landscape, never a claim about the village's actual location.
  const path = d => svg('path',{d});
  const skyline = svg('svg',{class:'atlas-dawn',viewBox:'0 0 440 150','aria-hidden':'true'},
    svg('g',{class:'atlas-sun'},svg('circle',{cx:245,cy:78,r:43}),
      ...Array.from({length:24},(_,i)=>svg('line',{x1:245,y1:27,x2:245,y2:11,transform:'rotate('+i*15+' 245 78)'}))),
    svg('g',{class:'atlas-hills'},path('M0 81 Q54 36 94 74 T178 84 Q216 57 274 90 Q362 31 440 61 V150 H0Z')),
    svg('g',{class:'atlas-town'},path('M0 129 L0 109 26 109 26 98 48 84 70 98 70 113 94 113 94 99 140 99 140 112 273 112 273 99 304 82 335 99 335 109 377 109 377 98 411 98 440 116 440 150 0 150Z'),
      ...Array.from({length:7},(_,i)=>svg('rect',{x:146+4*i,y:108-10*i,width:81-8*i,height:12,rx:2})),
      ...Array.from({length:7},(_,i)=>svg('rect',{x:143+4*i,y:107-10*i,width:87-8*i,height:3,fill:'#a65435'})),
      ...Array.from({length:5},(_,i)=>svg('circle',{cx:174+i*6,cy:44,r:3})),
      ...[80,350,378].map((x,i)=>svg('g',{transform:'translate('+x+' 121) scale('+(i===1?1.12:.8)+')'},
        path('M-4 0 Q6 -35 0 -71 Q11 -40 4 0Z'),
        ...[-95,-52,0,56,103].map(a=>svg('path',{transform:'rotate('+a+' 0 -68)',d:'M0 -68 Q-13 -90 9 -101 Q-2 -91 0 -68'}))))),
    svg('path',{class:'atlas-light',d:'M180 119 V103 A7 7 0 0 1 194 103 V119 Q195 128 219 128 Q264 130 242 150 H204 Q245 133 211 133 Q170 131 180 119'}));
  const line = svg('svg',{class:'atlas-route',viewBox:'0 0 300 44','aria-hidden':'true'},
    svg('path',{d:'M10 32 Q76 -7 146 22 T290 10',pathLength:1}),
    svg('circle',{cx:10,cy:32,r:4}),svg('circle',{cx:290,cy:10,r:6}));
  const replay = el('button',{type:'button',class:'atlas-replay'},t('↻ Replay','↻ மீண்டும் காண்க'));
  const card = el('div',{class:'welcome-card'},
    el('div',{class:'atlas-copy'},el('span',{lang:'ta'},'ஊர் திரும்பும் பயணம்'),
      el('h2',{},t('Your journey home to ','உங்கள் ஊரை நோக்கி · '),match.name),
      el('p',{},[match.taluk,t(district.name,district.ta)].filter(Boolean).join(' · ')),replay),
    el('div',{class:'home-arc'},skyline,line,from && el('p',{},from,' → ',match.name)));
  replay.onclick = () => {
    for (const animation of card.getAnimations({subtree:true})) {
      animation.currentTime = 0;
      animation.play();
    }
  };
  target.replaceChildren(card);
}
