// Original decorative travel prints. The scenes are illustrative, not maps or photographs.
const profiles = {
  kumbakonam:['temple',2,'Temple lanes and brass workshops'],
  ariyalur:['chola',0,'From a fossil seabed to a Chola capital'],
  chengalpattu:['shore',1,'Stone carving by the sea at Mamallapuram'],
  chennai:['light',2,'From Mylapore’s temple streets to Marina Beach'],
  coimbatore:['hillTemple',3,'Kongu kitchens and a hillside temple'],
  cuddalore:['mangrove',4,'Temple courtyards and mangrove channels'],
  dharmapuri:['falls',1,'Coracles on the Kaveri at Hogenakkal'],
  dindigul:['fort',0,'A rock fortress above a biryani town'],
  erode:['temple',3,'River confluences and turmeric markets'],
  kallakurichi:['falls',4,'Into the Kalvarayan Hills'],
  kancheepuram:['towers',2,'Silk looms and temple streets'],
  kanniyakumari:['sea',0,'Sunrise at India’s southern tip'],
  karur:['temple',4,'A weaving town and its ancient temple'],
  krishnagiri:['lake',3,'Mango orchards by the water'],
  madurai:['towers',0,'Temple towers and late-night food stalls'],
  mayiladuthurai:['coastFort',1,'From a Chola port to a Danish fort'],
  nagapattinam:['sea',2,'Pilgrim bazaars on the coast'],
  namakkal:['fort',4,'Rock fort views and Kolli Hills hairpins'],
  nilgiris:['rail',3,'Mountain trains through tea country'],
  perambalur:['fort',2,'Beyond the walls of Ranjankudi Fort'],
  pudukkottai:['fort',1,'Cave paintings and the fort at Thirumayam'],
  ramanathapuram:['bridge',4,'Across the water to Rameswaram'],
  ranipet:['hillTemple',0,'A hilltop shrine at Sholinghur'],
  salem:['hills',2,'The climb to Yercaud and a taste of mango season'],
  sivaganga:['house',0,'Chettinad courtyards and the stories of Keeladi'],
  tenkasi:['falls',3,'A day among the cascades of Courtallam'],
  thanjavur:['chola',3,'Chola stonework and Kumbakonam coffee'],
  theni:['falls',2,'Tea hills, vineyards and waterfalls'],
  thoothukudi:['shore',0,'A seaside temple and ancient settlements'],
  tiruchirappalli:['hillTemple',1,'From Srirangam to the Rock Fort'],
  tirunelveli:['temple',0,'A temple town with a taste for halwa'],
  tirupathur:['hills',3,'Yelagiri hills and the biryani towns below'],
  tiruppur:['temple',1,'Knitwear shops and a stop at Avinashi'],
  tiruvallur:['lake',2,'Birds on Pulicat Lake and a temple at Tiruttani'],
  tiruvannamalai:['hillTemple',4,'A pilgrim’s walk around the sacred hill'],
  tiruvarur:['towers',4,'Chariot streets and the flavours of the delta'],
  vellore:['coastFort',3,'Inside the walls of Vellore Fort'],
  viluppuram:['fort',3,'The hilltop defences of Gingee'],
  virudhunagar:['towers',1,'Temple skylines and Srivilliputhur sweets']
};
export const districtLine = id => profiles[id][2];
const palettes = [
  ['#d77b50','#ffdc95','#bf6840','#934537','#542e32','#261e26'],
  ['#4b8d94','#f9cc8b','#63918a','#387473','#1d5156','#10313a'],
  ['#847098','#ffc99b','#bd796c','#8b5363','#563953','#282437'],
  ['#739681','#ffe5a1','#9ca860','#577e5e','#285949','#123c34'],
  ['#6993a7','#ffe5bc','#7797a2','#427584','#285466','#122e42']
];
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function tower(x,y,scale,stone=false){
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-80 0V-40H-67L-31 -221H31L67 -40H80V0Z"/>
    ${repeat(10,i=>{
      const w=72-4*i,h=-45-18*i;
      return `<path d="M-${w} ${h}h${w*2}l6 -7H-${w+6}Z"/>
        <path d="M-${w} ${h-6}h${w*2}" stroke="#ffdc95" opacity=".57" stroke-width="2"/>
        ${repeat(7,j=>`<path transform="translate(${(j-3)*w/3.7} ${h-9})" d="M-4 0v-6l4 -5 4 5v6Z" fill="#ffc375" opacity=".38"/>`)}`;
    })}
    ${stone?'<path d="M-33 -222Q-33 -245 0 -253Q33 -245 33 -222Z"/><path d="M-6 -253l6 -16 6 16Z"/>':
      '<rect x="-35" y="-230" width="70" height="14" rx="7"/>'+repeat(7,i=>`<path d="M${i*10-33} -230l3 -11 3 11Z"/>`)}
    <path d="M-16 0V-35H16V0" fill="#ffca7e" opacity=".64"/>
  </g>`;
}
function palm(x,y,s){
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0Q12 -76 0 -137Q20 -72 5 0Z"/>
  ${[-92,-66,-38,0,37,60,88].map(a=>`<path transform="translate(0 -132) rotate(${a})" d="M0 0Q16 -55 67 -33Q45 -34 39 -26L41 -32L29 -23L31 -30Q10 -17 0 0Z"/>`).join('')}</g>`;
}
export function districtPrint(id,index){
  const [kind,p]=profiles[id];
  const [sky,haze,back,mid,face,ink]=palettes[p];
  const sun=540+(index*47)%165;
  const peak=680+(index*29)%250;
  let seed=index+19;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const ridge=(y,height,color)=>`<path fill="${color}" d="M0 400 ${repeat(51,i=>`L${i*20} ${Math.round(y-height*(.5+.36*Math.sin(i*.24+index)+rand()*.14))}`)}V400Z"/>`;
  const water=`<path fill="${mid}" d="M0 276H1000V400H0Z"/>${repeat(70,()=>`<path d="M${Math.floor(rand()*1000)} ${Math.floor(280+rand()*120)}h${Math.floor(rand()*100)}" stroke="${haze}" opacity=".38" stroke-width="2"/>`)}`;
  const fort=`<path d="M610 278V202H683V225H858V192H930V278Z"/>${repeat(21,i=>`<rect x="${610+i*15}" y="${i<5?192:i>16?182:215}" width="10" height="12"/>`)}<path d="M746 278v-23a20 20 0 0 1 40 0v23Z" fill="${haze}"/>`;
  const bridge=kind==='bridge'||kind==='rail';
  const grove = kind==='rail'||kind==='hills'
    ? repeat(12,i=>`<path transform="translate(${i<8?300+27*i:940+20*(i-8)} 350) scale(${.7+rand()*.6})" d="M-4 0v-36h-32l19 -41h-11l18 -34h-10l20 -52 20 52h-10l18 34h-11l19 41h-32v36Z"/>`)
    : palm(395,313,1.22)+palm(472,325,.72)+palm(956,370,1.16);
  let scene='';
  if(['hills','falls','rail','hillTemple','lake','fort'].includes(kind))scene=ridge(300,180,mid);
  if(['temple','towers','chola','shore'].includes(kind)){
    scene+=`<g fill="${mid}">${tower(562,280,.46)}${tower(903,280,.6)}</g><path d="M490 249H1000V280H490Z"/>`+
      tower(760,278,kind==='shore'?.76:1,kind==='chola'||kind==='shore');
    if(kind==='towers')scene+=tower(610,278,.67);
  }
  if(kind==='hillTemple')scene+='<path d="M510 320L680 182 820 176 958 320Z"/>'+tower(755,181,.52);
  if(kind==='fort')scene+=`<path d="M505 280L624 201 684 168 836 153 890 188 966 280Z"/><g transform="translate(289 -7) scale(.6)">${fort}</g>`;
  if(kind==='coastFort')scene+=fort;
  if(kind==='house')scene+=`<path d="M510 280V150H672V116H705Q758 60 811 116H844V150H980V280Z"/><path stroke="${haze}" d="M511 162H980M671 123H845M511 214H980" stroke-width="5"/>${repeat(12,i=>`<path fill="${haze}" d="M${525+i*38} 275v-33a11 11 0 0 1 22 0v33ZM${525+i*38} 202v-23h22v23Z"/>`)}`;
  if(kind==='light')scene+='<path d="M716 279l12 -196h43l14 196ZM719 83V69h64v14ZM731 67V41l19 -14 20 14v26Z"/><path fill="#fff2c9" d="M737 47h26v15h-26ZM725 143h50l4 34h-56Z"/>';
  if(kind==='mangrove')scene+=repeat(36,i=>`<circle cx="${490+15*i}" cy="273" r="${20+Math.round(rand()*48)}"/>`);
  if(id==='nagapattinam')scene+='<path d="M721 276V188L737 100 753 188V204L786 150 819 204V188L835 100 851 188V276Z"/><path fill="#ffe8b8" d="M775 276V235L786 217 797 235V276Z"/>';
  if(id==='kanniyakumari')scene+='<path d="M595 279L635 244H680V215H706L711 149 704 121 715 107 712 88Q725 68 738 88L735 107 747 121 740 149 745 215H770V244H815L855 279Z"/>';
  if(kind==='falls')scene+='<path d="M460 320L580 170 705 133 823 170 1000 96V319Z"/><path d="M693 136q60 25 22 83l-39 96h140l-31 -128 -26 -35Z" fill="#fff6d6"/><path d="M730 160l7 110 17 -85 34 140h-92Z" fill="#ffffff" opacity=".55"/>';
  if(['shore','mangrove','lake','bridge','sea','light','falls','coastFort'].includes(kind))scene+=water;
  if(['sea','light','lake','shore','mangrove'].includes(kind) && !['kanniyakumari','nagapattinam'].includes(id))scene+='<path d="M676 328h136l-19 12h-98ZM743 317v-94l-48 94ZM749 250v67h40Z"/>';
  if(bridge)scene+=`<path d="M380 248h620v12H380Z"/>${repeat(9,i=>`<path d="M${420+i*70} 259h20l6 80h-32Z"/>`)}`+(kind==='rail'?repeat(3,i=>`<rect x="${590+i*92}" y="214" width="89" height="34" rx="5"/><path stroke="${haze}" stroke-width="13" stroke-dasharray="11 5" d="M${596+i*92} 227h76"/>`):'');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 400">
  <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
  <path d="M0 0h1000v400H0Z" fill="url(#sky)"/>
  <circle cx="${sun}" cy="116" r="66" fill="#fff2bc"/><circle cx="${sun}" cy="116" r="77" fill="none" stroke="#fff6d6" opacity=".52"/>
  <path d="M0 266L${peak} 184 1000 268V400H0Z" fill="${back}"/>${ridge(269,88,back)}
  <g fill="${face}">${scene}</g>
  <g fill="${ink}"><path d="M0 292Q240 225 490 316T1000 337V400H0Z"/>
  ${grove}
  ${repeat(95,i=>`<circle cx="${i*11}" cy="${Math.round(354-34*Math.cos(i/20))}" r="${Math.round(rand()*20+7)}"/>`)}
  ${repeat(5,i=>`<path transform="translate(${840+i*17} ${Math.round(48+rand()*38)})" d="M-12 0Q-4 0 0 4Q4 0 12 0Q4 3 0 8Q-4 3 -12 0"/>`)}
  </g></svg>`;
}
