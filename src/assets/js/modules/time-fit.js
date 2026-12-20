import {distanceKm} from './geo.js';
import {isOpen} from './hours.js';

const visits = {
  temple:['spiritual',60], heritage:['heritage',60], museum:['heritage',75],
  archaeology:['heritage',60], nature:['nature',90], beach:['nature',60], dam:['nature',60],
  market:['culture',45], meal:['culture',45], streetfood:['culture',30],
  sweet:['culture',25], drink:['culture',25], shopstreet:['culture',45],
  dress:['culture',45], homeware:['culture',40], vegetable:['culture',40], jewel:['culture',45]
};

// Check the entire visit, including lunch closures and the previous night's hours.
function openThroughout(place,day,start,duration) {
  for (let minute=start;minute<start+duration;minute++) {
    if (!isOpen(place,(day+Math.floor(minute/1440))%7,(minute%1440)/60)) return false;
  }
  return true;
}

export function nearbyOptions(places,{origin,day,start,minutes,mode,interest,gentle}) {
  const walk=mode==='walk';
  const buffer=gentle?30:15;
  const options=[];
  for (const place of places) {
    const visit=visits[place.kind] || visits[place.type];
    if (!visit) continue;
    const [theme,normal]=visit;
    const km=distanceKm(origin,place);
    if (!Number.isFinite(km) || km>(walk?3:45)) continue;
    // Approximate road length and allow for pickup/parking on both legs.
    const leg=Math.ceil(km*1.35*60/(walk?(gentle?3:4):24))+(walk?0:10);
    const dwell=normal+(gentle?15:0);
    const arrival=start+leg;
    const total=2*leg+dwell+buffer;
    if (total>minutes || !openThroughout(place,day,arrival,dwell)) continue;
    const match=theme===interest;
    options.push({place,km,theme,match,leg,dwell,arrival,total,buffer,
      score:(match?1000:0)+(place.featured?6:0)-leg-km});
  }
  return options.sort((a,b)=>b.score-a.score);
}
