import {el,t} from './dom.js';

const local = {
  madurai:['alanganallur-jallikattu-vadivasal','வாடிப்பட்டி','விவசாயி · கோயில் குழு உறுப்பினர்',
    'ஊர்ப் பெரியவர்களுடன் பழைய தெருக்களைத் தேடலாம்.',
    ['வாடிப்பட்டி அய்யனார், கருப்பசாமி கோயில்கள்','பழைய தெருக்களும் ஊர்ப் பெரியவர்களும்','அலங்காநல்லூர், பாலமேடு ஜல்லிக்கட்டு']],
  sivaganga:['kanadukathan-chettinad-palace','கானாடுகாத்தான்','ஓய்வுபெற்ற ஆசிரியர்',
    'செட்டிநாட்டு வீடுகளும் கைவினையும் சொல்லும் கதைகளைக் கேட்போம்.',
    ['செட்டிநாட்டு வீடுகளும் ஆவணங்களும்','நகரத்தாரின் ஒன்பது கோயில்கள்','ஆத்தங்குடி ஓடுகளும் செட்டிநாட்டு சமையலும்']],
  thanjavur:['athangudi-tiles','திருவையாறு','வழிகாட்டி · நாதஸ்வரக் கலைஞர்',
    'காவிரிக்கரையில் இசையும் கலையும் நிறைந்த ஊர்களைக் காணலாம்.',
    ['காவிரிக்கரைக் கோயில்கள்','பொங்கல், அபிஷேக வழிபாடுகள்','வீணை, தஞ்சாவூர் ஓவியக் கலைஞர்கள்']]
};

export function listenTamil(text) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return null;
  const btn=el('button',{type:'button',class:'chip',lang:'ta'},'தமிழில் கேளுங்கள்');
  const reset=()=>{btn.textContent='தமிழில் கேளுங்கள்';btn.setAttribute('aria-pressed','false');};
  btn.onclick=()=>{
    const playing=btn.getAttribute('aria-pressed')==='true';
    speechSynthesis.cancel();
    if (playing) {reset();return;}
    const line=new SpeechSynthesisUtterance(text);
    line.lang='ta-IN';
    line.onend=reset;
    line.onerror=()=>{reset();btn.textContent='குரல் கிடைக்கவில்லை';};
    btn.textContent='நிறுத்து';
    btn.setAttribute('aria-pressed','true');
    speechSynthesis.speak(line);
  };
  return btn;
}

const walks = {
  madurai:['We start by the temple. I’ll introduce you to an elder who remembers the old street names.',
    ['Village shrine','Old streets','Farm stories']],
  sivaganga:['Bring a street name. We’ll read the carved doorways together, then watch a tile maker pour the colours.',
    ['Mansion facades','Tile workshop','Home kitchen']],
  thanjavur:['Follow the sound of a morning raga from the riverbank to a maker’s workshop.',
    ['Cauvery bank','Temple music','Veena workshop']]
};

export function sampleCard(p,d) {
  const [image,place,job,quote,topics]=local[p.district];
  const title=t(p.name,p.ta);
  return el('article',{class:'nanbar profile-story'},
    el('div',{class:'story-image'},
      el('img',{loading:'lazy',width:480,height:200,src:new URL('../../../assets/img/places/'+image+'-480.webp',import.meta.url).href,alt:''}),
      el('span',{class:'nanbar-tag'},t('Sample profile','மாதிரி விவரம்'))),
    el('div',{class:'story-body'},
      el('div',{class:'nanbar-top'},el('span',{class:'nanbar-face','aria-hidden':'true'},p.ta[0]),
        el('div',{},el('h3',{},title,' · ',t(p.ta,p.name)),el('p',{class:'nanbar-where'},t(p.village,place)+' · '+t(d.name,d.ta)))),
      el('p',{class:'nanbar-work'},t(p.work,job)),
      el('blockquote',{class:'local-quote'},t(walks[p.district][0],quote)),
      el('ol',{class:'story-walk'},...t(walks[p.district][1],topics).map(stop=>el('li',{},stop))),
      el('small',{},p.langs.join(' · ')),
      listenTamil([p.ta,place,job,quote,...topics].join('. ')),
      el('details',{},el('summary',{},t('Local knowledge & checks','ஊர் விவரங்களும் சரிபார்ப்பும்')),
        el('ul',{class:'nanbar-knows'},...t(p.knows,topics).map(k=>el('li',{},k))),
        el('p',{class:'note'},t('Pilot checks include identity, an in-person meeting and a village reference. This is a fictional example.',
          'அடையாளம், நேரில் சந்திப்பு, ஊரின் பரிந்துரை ஆகியவை சரிபார்க்கப்படும். இது மாதிரி மட்டுமே.'))),
      el('a',{href:new URL('../../../roots.html?district='+p.district+'&village='+encodeURIComponent(p.village)+'#roots-plan',import.meta.url).href},
        t('Plan a visit to '+p.village+' →',place+' பயணம் →'))));
}
