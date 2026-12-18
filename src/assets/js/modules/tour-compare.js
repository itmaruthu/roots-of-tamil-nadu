import { $, $$, el, t } from './dom.js';
import { matchesTheme, tourInfo } from './extra-day.js';
import { appendDays, readBook } from './travel-book.js';

export function initTours() {
  const selected=new Set(), tours=[];
  const box=$('#tour-compare'), output=$('#tour-output');
  const search=$('#tour-search'), duration=$('#tour-duration'), budget=$('#tour-budget');
  const status=$('#tour-count');
  const lists=$$('.ttdc-list').slice(0,3); // HR&CE has separate eligibility rules.
  for (const [group,list] of lists.entries()) {
    for (const item of list.children) {
      const link=item.querySelector('a');
      const info=tourInfo($('b',link).textContent,$('span:not(.ttdc-ta)',link).textContent,$('strong',link).textContent,group);
      const button=el('button',{type:'button',class:'chip','aria-pressed':'false'});
      const tour={...info,link,button,item,text:link.textContent.toLowerCase()};
      button.onclick=()=>{
        if (selected.has(tour)) selected.delete(tour);
        else if (selected.size<3) selected.add(tour);
        render();
        button.focus({preventScroll:true});
      };
      tours.push(tour);
      item.append(button);
    }
  }
  function render() {
    const term=search.value.toLowerCase().trim();
    const price=budget.value===''?Infinity:Number(budget.value);
    const interest=$('#ext-interest').value;
    const destination=$('#ext-where').selectedOptions[0]?.textContent.split(' · ')[0].toLowerCase();
    let count=0;
    for (const tour of tours) {
      const {item,button,days,from,text}=tour;
      const fits=(!term || text.includes(term)) && (!duration.value || days<=Number(duration.value)) &&
        (price===Infinity || (from!==null && from<=price));
      item.hidden=!fits;
      if (fits) count++;
      const on=selected.has(tour);
      button.disabled=!on && selected.size>=3;
      button.setAttribute('aria-pressed',String(on));
      button.textContent=on?t('✓ Selected','✓ தேர்வு'):t('+ Compare','+ ஒப்பிடு');
      button.setAttribute('aria-label',button.textContent+' '+tour.title);
      const area=destination && text.includes(destination);
      const theme=matchesTheme(text,interest);
      tour.score=Number(area)*4+Number(theme)*2;
      item.querySelector('.tour-match')?.remove();
      if (area || theme) item.prepend(el('small',{class:'tour-match'},area?t('Mentions your destination','உங்கள் இடம்'):t('Matches your interest','விருப்பம் பொருந்துகிறது')));
    }
    for (const list of lists) {
      const entries=tours.filter(x=>x.item.parentNode===list);
      list.hidden=list.previousElementSibling.hidden=entries.every(x=>x.item.hidden);
      entries.sort((a,b)=>b.score-a.score).forEach(x=>list.append(x.item));
    }
    status.textContent=t(`${count} tours · ${selected.size} of 3 selected`,`${count} சுற்றுலாக்கள் · ${selected.size}/3 தேர்வு`);
    $('#tour-jump').hidden=!selected.size;
    output.replaceChildren();
    const known=[...selected].filter(x=>x.from!==null);
    const lowest=Math.min(...known.map(x=>x.from));
    for (const tour of selected) {
      const {title,days,description,fare,from,link}=tour;
      const id='tour:'+title;
      const add=el('button',{type:'button',class:'btn btn--sm'},t('Add to My Journey','என் பயணத்தில் சேர்'));
      const update=()=>{
        add.disabled=readBook().days.some(d=>d.id===id);
        add.textContent=add.disabled?t('In My Journey','பயணத்தில் உள்ளது'):t('Add to My Journey','என் பயணத்தில் சேர்');
      };
      update();
      add.onclick=()=>{
        appendDays([{id,length:days,title,source:'TTDC',detail:[description,fare,tour.seasonal?'Aadi only':''].filter(Boolean).join(' · ')}]);
        update();
      };
      output.append(el('article',{class:'panel'},
        el('small',{},days+t(days===1?' day':' days',' நாள்')+(tour.seasonal?' · Aadi':'')),
        el('h3',{},title),el('p',{},description),el('b',{},fare),
        from!==null && el('small',{},t('From about ₹','சுமார் ₹')+Math.round(from/days).toLocaleString('en-IN')+t(' per day',' தினமும்')),
        known.length>1 && from===lowest && el('small',{class:'tour-match'},t('Lowest listed starting fare','குறைந்த தொடக்க விலை')),
        add,el('a',{href:link.href,target:'_blank',rel:'noopener noreferrer'},t('Check with TTDC ↗','TTDC விவரம் ↗')),
        el('button',{type:'button',class:'chip',on:{click:()=>{selected.delete(tour);render();}}},t('Remove from comparison','ஒப்பீட்டிலிருந்து நீக்கு'))));
    }
  }
  box.addEventListener('input',render);
  $('#ext-form').addEventListener('change',render);
  $('.ext-who').addEventListener('click',render);
  document.addEventListener('travel-book',render);
  $('#tour-clear').onclick=()=>{search.value=duration.value=budget.value='';selected.clear();render();};
  $('#tour-jump').onclick=()=>{box.scrollIntoView({block:'start'});output.focus({preventScroll:true});};
  render();
}
