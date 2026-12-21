// Local routing only. Build links from known catalogue IDs and controlled values.
// Never put the search text (which can include family details) in a URL.
const categories=[
  ['cooking',/cook|kitchen|idli|dosa|recipe|சமையல்|இட்லி/],
  ['artisan',/artisan|workshop|handicraft|weav|pottery|tile making|கைவினை|நெசவு/],
  ['village',/village (life|tour|walk|experience)|rural|கிராம (வாழ்க்கை|உலா)/],
  ['culture',/dance|garland|cultural|music|பண்பாடு|இசை|நடனம்/]
];
const interests=[
  ['culture',/food|craft|cook|cuisine|உணவு|கைவினை/],
  ['nature',/nature|hill|beach|waterfall|இயற்கை|கடற்கரை/],
  ['heritage',/heritage|history|architecture|museum|பாரம்பரிய|வரலாறு/],
  ['spiritual',/temple|pilgrim|spiritual|கோவில்|கோயில்/]
];
export function intent(text,{districts=[],routes=[],cities=[],anchors=[]}={}){
  const q=text.normalize('NFC').toLowerCase()
    .replace(/[௦-௯]/g,d=>String(d.charCodeAt(0)-0x0be6))
    .replace(/\b(one|two|three|four|five|six|seven|eight)(?=\s+(hours?|days?)\b)/g,w=>String(' one two three four five six seven eight'.split(' ').indexOf(w)))
    .replace(/\b(trich[iy]|tiruchirappalli)\b/g,'trichy')
    .replace(/\b(madras|tanjore|rame?shwaram)\b/g,s=>s==='madras'?'chennai':s==='tanjore'?'thanjavur':'rameswaram');
  const words=' '+q.replace(/[^a-z0-9]+/g,' ')+' ';
  const has=value=>value&&(/[\u0b80-\u0bff]/.test(value)?q.includes(value):words.includes(' '+value.toLowerCase()+' '));
  const find=rows=>rows.find(row=>row.slice(0,3).some(has))?.[0];
  const city=find(cities),guide=find(routes),district=find(districts)||
    ({chettinad:'sivaganga',kumbakonam:'thanjavur',ooty:'nilgiris',rameswaram:'ramanathapuram',trichy:'tiruchirappalli',kanyakumari:'kanniyakumari'})[guide||city];
  const hours=q.match(/\b(\d{1,2})\s*(?:h(?:ours?|rs?)?\b|மணி)/)?.[1];
  const days=q.match(/\b([1-3])\s*(?:days?|நாள்|நாட்கள்)/)?.[1];
  const access=/wheelchair|accessib|step.free|சக்கர நாற்காலி/.test(q);
  const gentle=access||/parents|senior|elder|gentle|less walking|பெற்றோர்|முதிய/.test(q);
  const family=/ancestor|ancestr|grandmother|grandfather|grandparent|family (temple|village|roots|history)|my (village|roots)|paati|kuladeivam|பூர்வீக|பாட்டி|தாத்தா|குலதெய்வ/.test(q);
  const abroad=/first (time|visit)|international|from abroad|foreigner|வெளிநா/.test(q);
  const interest=interests.find(([,re])=>re.test(q))?.[0]||'';
  const category=categories.find(([,re])=>re.test(q))?.[0];
  const outing=!!hours||gentle||/near me|nearby|few hours|before my train|அருகில்/.test(q);
  const plan=!!days||/weekend|plan|itinerary|வார இறுதி|திட்டம்/.test(q);
  const who=abroad?'abroad':'state';
  const anchor=anchors.find(([id,audiences])=>audiences.includes(who)&&(id===city||has(id)))?.[0];
  return {city,district,guide,category,interest,access,gentle,family,abroad,outing,plan,anchor,who,
    duration:hours?Number(hours)*60:null,days:days||(/weekend|வார இறுதி/.test(q)?'2':null)};
}
