import { visitorTools,driverCard } from './visitor-tools.mjs';
import { destinations } from './destinations.mjs';

export const guidePath = g => g ? 'guides/'+g.id+'.html' : 'guides.html';
export const guideTitle = g => g.name+' travel guide · '+g.duration;

export function travelPage(g, {head,header,footer,esc,jsonld,allPlaces,districtData,districtOf,SITE,anchors}) {
  const base = g ? '../' : '';
  const path = '/'+guidePath(g);
  const url = SITE+path;
  const district = g && districtData.districts.find(d => d.id === g.district);
  const title = g ? guideTitle(g)+' · '+g.theme : 'Tamil Nadu travel guides and one or two day itineraries';
  const description = g ? g.intro : 'Compare seven Tamil Nadu itineraries for first visits and weekend trips. Find routes, local crafts, temple visits and alternatives for shorter stays.';
  const places = g?.stops.map(([,id]) => {
    const p = allPlaces.find(x=>x.id===id);
    if (!p || districtOf(p)!==g.district) throw Error('Check guide stop '+id);
    return p;
  });
  const days = [];
  for (const [i,[time]] of (g?.stops || []).entries()) {
    const day = Number(time.match(/^Day (\d+)/)?.[1] || 1);
    (days[day-1] ??= []).push(places[i].name);
  }
  if (g && days.length !== parseInt(g.duration,10)) throw Error('Check itinerary length for '+g.id);
  const photo = places?.[0].image;
  const crumbs = [['Home',''],['Travel guides',guidePath()]];
  if (g) crumbs.push([g.name,guidePath(g)]);
  const schema = [
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([name,link],i)=>({
      '@type':'ListItem',position:i+1,name,item:SITE+'/'+link
    }))},
    {'@context':'https://schema.org','@type':g?'WebPage':'CollectionPage',url,name:title,description,inLanguage:'en-IN',
      publisher:{'@type':'Organization',name:'M2P Nexus'},
      ...(g && {about:{'@type':'TouristDestination',name:g.name,alternateName:g.ta},citation:g.source[1]}),
      mainEntity:{'@type':'ItemList',itemListElement:(places||destinations).map((item,i)=>({
        '@type':'ListItem',position:i+1,name:item.name,url:SITE+'/'+(g?'places/'+item.id+'.html':guidePath(item))
      }))}
    }
  ];
  function plan(who) {
    const supported = anchors.some(a=>a.id===g.id && a.who.includes(who));
    return base+'extend.html?who='+who+(supported?'&amp;to='+g.id+'&amp;days='+g.duration[0]+'#ext-result':'');
  }
  const links = destinations.filter(x=>x!==g).map(x=>`<a class="route-card" href="${base}${guidePath(x)}">
    <img class="route-art" src="${base}assets/img/districts/${esc(x.id==='kumbakonam'?x.id:x.district)}.svg" alt="" width="1000" height="400" loading="lazy">
    <small>${x.duration} · <span lang="ta">${esc(x.ta)}</span></small>
    <strong>${esc(x.name)} ↗</strong><span>${esc(x.theme)}</span></a>`).join('');
  const body = g ? `<div class="route-columns">
    <section><h2>How to spend ${g.duration} in ${esc(g.name)}</h2>
      <p>Suggested order only. Open each stop for directions and listed hours. Confirm access and ticket prices before you travel.</p>
      <div id="save-route" data-name="${esc(g.name)}" data-days="${esc(JSON.stringify(days))}"></div>
      <script type="module" src="../assets/js/save-route.js"></script>
      <ol class="route-stops">${g.stops.map(([time,id,text],i)=>`<li>
        <small>${esc(time)}</small><h3><a href="../places/${id}.html">${esc(places[i].name)}</a></h3>
        <p>${esc(text)}</p>${driverCard(places[i],district,esc)}</li>`).join('')}</ol>
      <h2>${esc(g.question)}</h2><p>${esc(g.answer)}</p>
      <p class="note">Itinerary by M2P Nexus · <a href="${g.source[1]}">${esc(g.source[0])}</a>
      ${g.id==='thanjavur' ? ' · <a href="https://whc.unesco.org/en/list/250/">UNESCO · Chola temples</a>' : ''}</p>
    </section>
    <aside>
      <h2>Plan for your group</h2>
      <h3>Travelling within India</h3><p>${esc(g.domestic)}</p>
      <a href="${plan('state')}">Domestic trip planner →</a>
      <h3>Visiting from abroad</h3><p>${esc(g.international)}</p>
      <a href="${plan('abroad')}">International trip planner →</a>
      <h3>Explore nearby</h3><a href="../experiences.html?district=${g.district}">Local experiences →</a><a href="../districts.html#${g.district}">${esc(district.name)} district guide →</a>
      <a href="../aatruppadai.html#personalise">Ask the travel companion →</a>
    </aside>
  </div>` : '';
  return `<!doctype html>
<html lang="en-IN" data-sprite="${base}assets/img/icons.svg"><head>
${head({title:title+' | Roots of Tamil Nadu',description,path,base,geoName:g?.name,
    image:photo?.local ? SITE+'/'+photo.local : undefined,imageAlt:photo?.alt,extra:schema.map(jsonld).join('\n')})}
</head><body>
<a class="skip" href="#main">Skip to content</a>${header(base)}
<main id="main" class="wrap route-page">
  <nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([name,link],i)=>i===crumbs.length-1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${base}${link||'index.html'}">${esc(name)}</a>`).join(' › ')}</nav>
  <header class="route-banner">
    <div><p>${g ? `<span lang="ta">${esc(g.ta)}</span> · ${esc(district.name)} district · ${g.duration}` : 'Weekend routes · First visits'}</p>
    <h1>${g ? esc(g.name)+' travel guide' : 'Tamil Nadu travel guides'}</h1>
    <p>${esc(description)}</p></div>
    ${photo?.local ? `<img src="../${esc(photo.local)}" alt="${esc(photo.alt)}" fetchpriority="high">` : ''}
  </header>
  <nav class="guide-shortcuts" aria-label="Guide shortcuts">
    ${g?'':'<h2 id="routes">Choose a route</h2>'}
    ${g?'<a href="#routes">More destinations ↓</a>':''}
    <a href="#visitor-tools">Tamil phrases &amp; offline tools ↓</a>
  </nav>
  ${body}
  ${g?visitorTools(g,destinations):''}
  ${g?'<h2 id="routes">Where to go next</h2>':''}
  <div class="route-grid">${links}</div>
  <p><a href="${base}districts.html">Browse all 38 districts →</a></p>
  ${g?'':visitorTools(g,destinations)}
</main>${footer(base)}</body></html>`;
}
