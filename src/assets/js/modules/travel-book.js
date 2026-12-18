// Public itinerary descriptions only. Contact details and family clues stay with their forms.
import { el, $, t, icon, store } from './dom.js';

const KEY = 'roots-travel-book-v1';
export const journeyUrl = new URL('../../../extend.html#my-journey',import.meta.url).href;
let volatile;
export function readBook() {
  if (volatile) return volatile;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved?.days) && Array.isArray(saved?.stamps)) return saved;
  } catch { /* Private browsing */ }
  return {days:[], stamps:[]};
}

function commit(book) {
  try { localStorage.setItem(KEY,JSON.stringify(book)); }
  catch { volatile = book; }
  document.dispatchEvent(new Event('travel-book'));
  return !volatile;
}

export function appendDays(entries) {
  const book = readBook();
  for (const entry of entries) {
    const at = book.days.findIndex(d=>d.id===entry.id);
    if (at < 0) book.days.push(entry);
    else book.days[at] = entry;
  }
  return commit(book);
}

// Repeated saves of an identical itinerary reuse the same entries.
export function timelineButton(source, days) {
  const status = el('span',{class:'note',role:'status'});
  const button = el('button',{type:'button',class:'btn btn--ghost'},t('Add to My Journey','என் பயணத்தில் சேர்'));
  button.onclick=()=>{
    const saved=appendDays(days.map((day,i)=>({...day,id:JSON.stringify([source,day.title,day.detail,i]),source})));
    status.replaceChildren(saved ? el('a',{href:journeyUrl},t('View My Journey →','என் பயணம் →')) :
      t('Browser storage unavailable.','சேமிப்பு கிடைக்கவில்லை.'));
  };
  return el('div',{class:'journey-save'},button,status);
}

export function initBook() {
  const root=$('#my-journey');
  let removed;
  const action=(text,click,attrs={})=>el('button',{type:'button',class:'chip',on:{click},...attrs},text);
  function draw() {
    const book = readBook();
    const list = el('ol',{class:'day-thread'});
    const stamps = el('div',{class:'seal-grid'});
    const itinerary=[];
    let number=1;
    const change = (index,move) => {
      const [day]=book.days.splice(index,1);
      if (move) book.days.splice(index+move,0,day);
      else removed={day,index};
      commit(book);
      const target=listTarget(index+move);
      target?.focus();
    };
    function listTarget(i) {
      const nodes=root.querySelectorAll('.day-thread li');
      return nodes[Math.min(i,nodes.length-1)] || root.querySelector('h2');
    }
    book.days.forEach((day,i)=>{
      const count=day.length||1;
      const label=t('Day ','நாள் ')+number+(count>1?'–'+(number+count-1):'');
      itinerary.push(label+' · '+day.source+' · '+day.title,day.detail,'');
      number+=count;
      const visited=book.stamps.some(s=>s.id===day.id);
      const mark=()=>{
        if (visited) book.stamps=book.stamps.filter(s=>s.id!==day.id);
        else book.stamps.unshift({...day,date:new Date().toISOString()});
        commit(book);
        listTarget(i)?.focus({preventScroll:true});
      };
      list.append(el('li',{tabindex:'-1'},
        el('small',{},label+' · '+day.source),
        el('h3',{},day.title),
        el('p',{class:'note'},day.detail),
        el('div',{class:'book-actions'},
          action('↑',()=>change(i,-1),{disabled:i===0,'aria-label':t('Move earlier ','முன்னே நகர்த்து ')+day.title}),
          action('↓',()=>change(i,1),{disabled:i===book.days.length-1,'aria-label':t('Move later ','பின்னே நகர்த்து ')+day.title}),
          action(visited?t('Visited ✓','சென்றேன் ✓'):t('Mark visited','சென்றதாகக் குறி'),mark,{'aria-pressed':String(visited)}),
          action(t('Remove','நீக்கு'),()=>change(i,0)))));
    });
    for (const stamp of book.stamps) {
      const del=action(t('Undo visit','வருகையை நீக்கு'),()=>{
        book.stamps=book.stamps.filter(s=>s.id!==stamp.id);
        commit(book);
        $('#passport-heading').focus();
      });
      stamps.append(el('article',{class:'book-seal'},
        el('div',{class:'seal-mark'},icon(stamp.symbol||'heritage'),el('small',{},stamp.theme||stamp.source)),
        el('b',{},stamp.title),el('time',{datetime:stamp.date},new Date(stamp.date).toLocaleDateString('en-IN')),del));
    }
    const exportBook=action(t('Save keepsake','நினைவுப் பதிவைச் சேமி'),()=>{
      const text=['Roots of Tamil Nadu · வேர்கள்', ...book.stamps.map(s=>new Date(s.date).toLocaleDateString('en-IN')+' · '+s.title), '',t('My Journey','என் பயணம்'),...itinerary].join('\n');
      const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
      el('a',{href:url,download:'Roots-journey.txt'}).click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    const old=store.get('roots-passport',[]);
    const legacy=el('details',{},el('summary',{},t('Previously saved stamp ideas','முன்பு சேமித்த முத்திரைகள்')));
    if (Array.isArray(old)) for (const value of old) {
      const [anchor,index,theme]=String(value).split(':');
      legacy.append(el('p',{},anchor+' · '+(Number(index)+1)+' · '+theme));
    }
    legacy.hidden=legacy.childElementCount===1;
    root.replaceChildren(el('div',{class:'book-heading'},
      el('div',{},el('p',{class:'eyebrow'},t('On this device','இந்தச் சாதனத்தில்')),
        el('h2',{tabindex:'-1'},t('My Journey','என் பயணம்'))),
      el('b',{},String(number-1)+t(number===2?' day · ':' days · ',' நாட்கள் · ')+book.stamps.length+t(book.stamps.length===1?' stamp':' stamps',' முத்திரைகள்'))),
      volatile ? el('p',{role:'status'},t('Storage unavailable. Changes last until reload.','சேமிப்பு கிடைக்கவில்லை.')) : '',
      book.days.length?list:el('p',{},t('Save extra days, a tour or a plan from the guide to start your timeline.','பயணத்தைத் தொடங்க ஒரு சுற்றுலா அல்லது திட்டத்தைச் சேமிக்கவும்.')),
      el('div',{class:'book-actions'},
        removed && action(t('Undo removal','மீண்டும் சேர்'),()=>{
          if (!book.days.some(d=>d.id===removed.day.id)) book.days.splice(removed.index,0,removed.day);
          removed=null; commit(book);
        }),
        el('a',{href:'#day-options'},t('Add an extra day','ஒரு நாள் சேர்க்க')),
        el('a',{href:'#ttdc-tours'},t('Compare tours','சுற்றுலாக்களை ஒப்பிடு')),
        book.days.length || book.stamps.length ? exportBook:null),
      el('h3',{id:'passport-heading',tabindex:'-1'},t('Cultural passport','பண்பாட்டுக் கடவுச்சீட்டு')),
      el('p',{class:'note'},t('Mark visits after you travel. Stamps are personal memories, with the date you recorded each visit. Removing a plan keeps its stamps.',
        'பயணம் முடிந்தபின் வருகையைப் பதிவு செய்யுங்கள். திட்டத்தை நீக்கினாலும் முத்திரைகள் இருக்கும்.')),stamps,legacy);
  }
  document.addEventListener('travel-book',draw);
  window.addEventListener('storage',e=>{ if(e.key===KEY) draw(); });
  window.addEventListener('pageshow',draw);
  draw();
}
