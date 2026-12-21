// Public editorial content only. No account state, booking details or location history.
const names={
  'meenakshi-amman-temple':'மீனாட்சி அம்மன் கோயில்',
  'thirumalai-nayakkar-mahal':'திருமலை நாயக்கர் மஹால்',
  'gandhi-memorial-museum':'காந்தி நினைவு அருங்காட்சியகம்',
  'kanadukathan-chettinad-palace':'கானாடுகாத்தான் செட்டிநாடு அரண்மனை',
  'athangudi-tiles':'ஆத்தங்குடி ஓடு தயாரிக்கும் இடம்',
  'pillayarpatti-karpaga-vinayagar-temple':'பிள்ளையார்பட்டி கற்பக விநாயகர் கோயில்',
  'kapaleeshwarar-temple-mylapore':'மயிலாப்பூர் கபாலீஸ்வரர் கோயில்',
  'government-museum-egmore':'எழும்பூர் அரசு அருங்காட்சியகம்',
  'marina-beach':'மெரினா கடற்கரை',
  'brihadeeswarar-temple-thanjavur':'தஞ்சாவூர் பெரிய கோயில்',
  'thanjavur-palace-saraswathi-mahal':'தஞ்சாவூர் அரண்மனை மற்றும் சரசுவதி மகால் நூலகம்',
  'veena-makers-south-main-street':'தெற்கு வீதி வீணைப் பட்டறைகள்',
  'mahamaham-tank':'மகாமகக் குளம்',
  'airavatesvara-temple-darasuram':'தாராசுரம் ஐராவதேஸ்வரர் கோயில்',
  'thirubuvanam-silk':'திருபுவனம் பட்டு நெசவாளர் சங்கம்',
  'ooty-botanical-garden':'உதகை அரசு தாவரவியல் பூங்கா',
  'ooty-lake':'ஊட்டி ஏரி',
  'nilgiri-mountain-railway':'உதகமண்டலம் ரயில் நிலையம்',
  'agni-theertham':'அக்னி தீர்த்தம்',
  'ramanathaswamy-temple':'இராமநாதசுவாமி கோயில்',
  dhanushkodi:'தனுஷ்கோடி'
};
const languages=[['en','English'],['hi','हिन्दी'],['fr','Français'],['de','Deutsch'],['es','Español'],['ja','日本語']];
const phrases=[
 ['வணக்கம்','Vanakkam','Hello','नमस्ते','Bonjour','Hallo','Hola','こんにちは'],
 ['நன்றி','Nandri','Thank you','धन्यवाद','Merci','Danke','Gracias','ありがとうございます'],
 ['தயவுசெய்து மெதுவாகப் பேசுங்கள்.','Thayavuseithu medhuvaaga pesungal','Please speak slowly.','कृपया धीरे बोलिए।','Parlez lentement, s’il vous plaît.','Bitte sprechen Sie langsam.','Hable despacio, por favor.','ゆっくり話してください。'],
 ['தயவுசெய்து இங்கே அழைத்துச் செல்லுங்கள்.','Thayavuseithu inge azhaithu sellungal','Please take me here.','कृपया मुझे यहाँ ले चलिए।','Emmenez-moi ici, s’il vous plaît.','Bitte fahren Sie mich hierhin.','Lléveme aquí, por favor.','ここまでお願いします。'],
 ['மொத்தக் கட்டணம் எவ்வளவு?','Moththa kattanam evvalavu?','What is the total fare?','कुल किराया कितना है?','Quel est le prix total du trajet ?','Wie viel kostet die Fahrt insgesamt?','¿Cuánto cuesta el viaje en total?','運賃は全部でいくらですか。'],
 ['இங்கே நிறுத்துங்கள்.','Inge niruthungal','Please stop here.','कृपया यहाँ रोकिए।','Arrêtez-vous ici, s’il vous plaît.','Bitte halten Sie hier.','Pare aquí, por favor.','ここで止めてください。'],
 ['உள்ளே செல்லலாமா?','Ulle sellalaamaa?','May I enter?','क्या मैं अंदर जा सकता हूँ?','Puis-je entrer ?','Darf ich eintreten?','¿Puedo entrar?','入ってもいいですか。'],
 ['புகைப்படம் எடுக்கலாமா?','Pugaippadam edukkalaamaa?','May I take a photo?','क्या मैं फ़ोटो ले सकता हूँ?','Puis-je prendre une photo ?','Darf ich fotografieren?','¿Puedo tomar una foto?','写真を撮ってもいいですか。'],
 ['காலணிகளை எங்கே விடுவது?','Kaalanigalai enge viduvadhu?','Where do I leave my shoes?','जूते कहाँ उतारूँ?','Où laisser mes chaussures ?','Wo kann ich meine Schuhe lassen?','¿Dónde dejo los zapatos?','靴はどこに置きますか。'],
 ['இது சைவ உணவா?','Idhu saiva unavaa?','Is this vegetarian?','क्या यह शाकाहारी है?','Est-ce végétarien ?','Ist das vegetarisch?','¿Es vegetariano?','これはベジタリアン料理ですか。'],
 ['காரம் குறைவாக வேண்டும்.','Kaaram kuraivaaga vendum','Less spicy, please.','कृपया मिर्च कम डालें।','Moins épicé, s’il vous plaît.','Bitte weniger scharf.','Menos picante, por favor.','辛さを控えめにしてください。'],
 ['படிகள் இல்லாத வழி உள்ளதா?','Padigal illaadha vazhi ulladhaa?','Is there a step-free route?','क्या बिना सीढ़ियों का रास्ता है?','Y a-t-il un accès sans marches ?','Gibt es einen stufenlosen Zugang?','¿Hay acceso sin escalones?','段差のない道はありますか。'],
 ['கழிப்பறை எங்கே?','Kazhipparai enge?','Where is the toilet?','शौचालय कहाँ है?','Où sont les toilettes ?','Wo ist die Toilette?','¿Dónde está el baño?','トイレはどこですか。']
];
const reminders=[
 'Ask about entry and footwear. Get permission before taking photos. Confirm the full fare before leaving.',
 'प्रवेश और जूते रखने के नियम पूछें। फ़ोटो लेने से पहले अनुमति लें। यात्रा से पहले पूरा किराया तय करें।',
 'Renseignez-vous sur les conditions d’entrée et le retrait des chaussures. Demandez la permission avant de photographier. Convenez du prix total avant de partir.',
 'Fragen Sie nach den Zutrittsregeln und wo Sie Ihre Schuhe abstellen können. Bitten Sie vor dem Fotografieren um Erlaubnis. Vereinbaren Sie vor der Fahrt den Gesamtpreis.',
 'Pregunte por las normas de entrada y dónde dejar los zapatos. Pida permiso antes de tomar fotos. Acuerde la tarifa total antes de salir.',
 '入場のルールと靴を脱ぐ場所を確認しましょう。写真を撮る前に許可を取り、乗車前に運賃の総額を確認してください。'
];
const tips=[
 ['Before entering a temple','Ask which areas you may enter and where to leave shoes, bags and phones. Check local dress rules. Keep entrances clear during worship.'],
 ['Photos and people','Ask before photographing anyone or recording a ritual. Respect a refusal. A ticket to enter does not necessarily include permission to film.'],
 ['Craft studios and village homes','Arrange a visit first. Agree on group size, language and fee. Ask before touching tools or entering private courtyards.'],
 ['Travelling by car','Show the destination and agree on the total fare, tolls and return arrangements before leaving. Confirm the nearest accessible drop-off with your driver.']
];
function etiquette(){
  return '<details class="visitor-panel" id="etiquette"><summary>Cultural etiquette</summary>'+
    tips.map(([title,text])=>'<h3>'+title+'</h3><p>'+text+'</p>').join('')+'</details>';
}
function phraseList(i,live){
  return '<p class="travel-reminder" lang="'+languages[i][0]+'">'+reminders[i]+'</p><div class="phrase-grid">'+phrases.map(([ta,roman,...labels])=>
    '<article><strong lang="'+languages[i][0]+'">'+labels[i]+'</strong><p lang="ta">'+ta+'</p><small>'+roman+'</small>'+
    (live?'<button type="button" class="chip speak-tamil" aria-label="Hear Tamil · '+labels[i]+'">Hear Tamil</button><small role="status"></small>':'')+'</article>').join('')+'</div>';
}
export function driverCard(place,district,esc,live=true){
  const ta=names[place.id];
  const address=place.address||place.area;
  const location=address.toLowerCase().includes((district.name+' district').toLowerCase())?
    address:address+' · '+district.name+' district';
  return `<details class="driver-card visitor-panel"><summary>Show my driver · <span lang="ta">ஓட்டுநருக்கு</span></summary>
    <div class="driver-face"><p lang="ta">தயவுசெய்து இங்கே அழைத்துச் செல்லுங்கள்.</p>
    ${ta?'<strong lang="ta">'+ta+'</strong>':''}
    <strong>${esc(place.name)}</strong>
    <p lang="ta">${esc(district.ta)} மாவட்டம்</p>
    <p>${esc(location)}</p>
    <p lang="ta">மொத்தக் கட்டணம் எவ்வளவு?</p><small>Please take me here. What is the total fare?</small>
    ${live?'<button class="chip speak-tamil" type="button">Read Tamil aloud</button><small role="status"></small>':''}
    </div></details>`;
}
export function visitorTools(g,destinations){
  return `<section id="visitor-tools" class="visitor-tools" aria-labelledby="tools-title">
    <h2 id="tools-title">Your Tamil travel kit</h2>
    <p>Show a phrase, check local customs or take a route offline.</p>
    <details class="visitor-panel" id="phrasebook"><summary>Speak with locals · 13 Tamil phrases</summary>
    <label class="field">Read phrases in<select id="phrase-language">${languages.map(([lang,label])=>'<option value="'+lang+'">'+label+'</option>').join('')}</select></label>
    <p class="note">Pronunciations are approximate. Audio needs an installed Tamil voice.</p>

    ${languages.map(([lang],i)=>'<div data-phrases="'+lang+'"'+(i?' hidden':'')+'>'+phraseList(i,true)+'</div>').join('')}
    </details>
    ${etiquette()}
    <div id="offline-packs"><p class="note">Save the HTML file before you leave. Open it in a browser for the itinerary, driver cards and all six phrase translations. Maps and live updates require internet.</p>
    <div class="pack-links">${(g?[g]:destinations).map(d=>'<a class="chip" download="'+d.id+'-offline.html" href="'+(g?'../':'')+'packs/'+d.id+'.html">Download '+d.name+' pack ↓</a>').join('')}</div></div>
  </section><script type="module" src="${g?'../':''}assets/js/visitor.js"></script>`;
}

export function pack(g,places,district,esc){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><title>${esc(g.name)} · Offline travel pack</title>
    <style>body{margin:auto;max-width:46rem;background:#fcf8ef;color:#30201e;font:1.05rem/1.6 system-ui;padding:1rem;overflow-wrap:anywhere}
    header{background:#542034;color:#fff3dc;padding:1.4rem;border-radius:18px} h1,h2{font-family:Georgia,serif}h2,h3,summary,a{color:#75243a}
    article,details{background:white;padding:1rem;margin:1rem 0;border-radius:14px;border:1px solid #c99b59}
    summary{cursor:pointer;font-weight:bold;min-height:44px;align-content:center}.driver-face strong{display:block;font-size:1.5rem}
    [lang=ta]{font-size:1.25rem}nav a{display:inline-block;padding:.7rem}small{font-size:.95rem}article p{margin:.5rem 0}
    @media print{article,details{break-inside:avoid}}</style></head><body><main>
    <header>Roots of Tamil Nadu · Offline <h1>${esc(g.name)} · <span lang="ta">${esc(g.ta)}</span></h1>${g.duration} · ${esc(district.name)} district</header>
    <nav><a href="#route">Itinerary</a><a href="#etiquette">Etiquette</a><a href="#phrases">Tamil phrases</a></nav>
    <p>${esc(g.international)}</p><p>Suggested timings only. Check access and hours before departure. This saved copy does not update.</p>
    <h2 id="route">Your route</h2>
    ${g.stops.map(([time,id,text],i)=>{
      const place=places.find(p=>p.id===id);
      if(!names[id])throw Error('Missing Tamil driver label '+id);
      return '<article><small>'+esc(time)+'</small><h3>'+(i+1)+' · '+esc(place.name)+'</h3><p>'+esc(text)+'</p>'+
        (place.hours?'<p>Listed hours · '+esc(place.hours)+'</p>':'')+driverCard(place,district,esc,false)+'</article>';
    }).join('')}
    ${etiquette()}<h2 id="phrases">Tamil phrasebook</h2>
    ${languages.map(([lang,label],i)=>'<details><summary lang="'+lang+'">'+label+'</summary>'+phraseList(i,false)+'</details>').join('')}
    <p>Roots of Tamil Nadu · M2P Nexus</p></main></body></html>`;
}
