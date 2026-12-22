// Hash URLs keep each district shareable and preserve back/forward navigation.
const form = document.querySelector('#dg-filter');
const picker = form.closest('details');
const sections = [...document.querySelectorAll('.dg')];
const links = [...document.querySelectorAll('#dg-index a')];
const pick = document.querySelector('#dg-pick');
const none = document.querySelector('#dg-none');
const search = document.querySelector('#dg-search');
const index = document.querySelector('#dg-index');
const empty = document.querySelector('#dg-empty');
let current;

function apply() {
  const on = new Set([...form.querySelectorAll('input:checked')].map(i => i.value));
  const total = form.querySelectorAll('input').length;
  document.querySelector('#interest-count').textContent = on.size === total ? 'All interests' : on.size + ' of ' + total;
  let count = 0;
  for (const group of current.querySelectorAll('.dg-cat')) {
    group.hidden = !on.has(group.dataset.cat);
    if (!group.hidden) count += group.querySelectorAll('li').length;
  }
  current.querySelector('.district-results span').textContent = count + (count===1?' listing':' listings');
  none.hidden = count !== 0;
}

function filterDistricts(){
  const q = search.value.trim().normalize().toLowerCase();
  let matches = 0;
  for (const a of links) {
    const hit = a.dataset.name.normalize().includes(q);
    a.parentElement.hidden = !hit;
    if (hit) matches++;
  }
  empty.hidden = matches !== 0;
  index.classList.toggle('searching',!!q && matches>0);
}

function show(id, scroll) {
  const s = sections.find(x=>x.id===id) || document.getElementById('madurai') || sections[0];
  current = s;
  for (const x of sections) x.hidden = x!==s;
  for (const a of links) {
    if (a.hash==='#'+s.id) a.setAttribute('aria-current','true');
    else a.removeAttribute('aria-current');
  }
  const i = sections.indexOf(s);
  for(const [selector,delta] of [['#district-prev',-1],['#district-next',1]]){
    const target = sections[(i+delta+sections.length)%sections.length];
    const link = document.querySelector(selector);
    link.href = '#'+target.id;
    link.title = target.querySelector('h2').firstChild.textContent.trim();
    link.setAttribute('aria-label',(delta<0?'Previous':'Next')+' district, '+link.title);
  }
  search.value = '';
  filterDistricts();
  pick.value = s.id;
  const title = s.querySelector('h2').firstChild.textContent.trim();
  document.title = title+' district guide | Roots of Tamil Nadu';
  s.querySelector('.dg-cats').before(picker,none);
  apply();
  const a = index.querySelector('[aria-current]');
  if(a && index.clientHeight) index.scrollTop += a.getBoundingClientRect().top - index.getBoundingClientRect().top - (index.clientHeight-a.offsetHeight)/2;
  if(scroll) document.querySelector('.district-title').scrollIntoView({block:'start',behavior:'instant'});
}

form.addEventListener('change',apply);
form.addEventListener('reset',()=>requestAnimationFrame(apply));
pick.addEventListener('change',()=>{location.hash=pick.value;});
search.addEventListener('input',filterDistricts);
function select(link){
  if(location.hash===link.hash) show(link.hash.slice(1),true);
  else location.hash=link.hash;
}
search.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing)return;
  e.preventDefault();
  const hits=links.filter(a=>!a.parentElement.hidden);
  const match=hits.find(a=>a.hash.slice(1)===search.value.trim().toLowerCase())||hits[0];
  if(match)select(match);
});
index.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  select(link);
});
addEventListener('hashchange',()=>show(location.hash.slice(1),true));
show(location.hash.slice(1),false);
// Let the browser finish its initial fragment jump before framing the selector.
if(location.hash) addEventListener('load',()=>requestAnimationFrame(()=>{
  document.querySelector('.district-title').scrollIntoView({block:'start',behavior:'instant'});
}),{once:true});
