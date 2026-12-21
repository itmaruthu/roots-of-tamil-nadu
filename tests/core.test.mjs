import test from 'node:test';
import assert from 'node:assert/strict';
import { decode } from '../src/assets/js/modules/table.js';
import { groupPins } from '../src/assets/js/modules/mapgroups.js';

test('Reservations require explicit times and a whole party size', () => {
  const request = 's=shop&g=12025550115&r=R-123&';
  const read = tail => decode(request + tail, [{ id: 'shop' }]);
  for (const tail of ['n=2', 'n=2&t=', 'n=2&t=%20', 'n=2&t=13&a=alt', 'n=2&t=13&a=alt&at=', 'n=2.5&t=13']) {
    assert.equal(read(tail), null, tail);
  }
  assert.equal(read('n=2&t=0').t, 0);
  assert.equal(read('n=2&t=13&a=alt&at=13.5').at, 13.5);
});

test('Pin groups retain coincident places and keep the first anchor', () => {
  const points = [0, 0, 24, 48, 96].map((x, id) => ({ x, y: 0, p: { id } }));
  const groups = groupPins(points);
  assert.equal(groups[0].anchor, points[0]);
  assert.deepEqual(groups.map(g => g.places.map(p => p.id)), [[0, 1, 2], [3], [4]]);
});

import { readFileSync } from 'node:fs';
import { trainGuide, tripIntent, itinerary } from '../src/assets/js/modules/recommend.js';
import { matchVillages, memoryMatches } from '../src/assets/js/modules/villages.js';
import { hostDraft } from '../src/assets/js/modules/host-voice.js';
import { isOpen } from '../src/assets/js/modules/hours.js';

test('Bilingual ranking, duration and schedule respect preferences, hours and pace', () => {
  const { places } = JSON.parse(readFileSync('src/data/places.json'));
  const rank = trainGuide(places);
  const pool = places.filter(p => !p.city);
  assert.equal(rank('temples', pool)[0].group, 'temple');
  assert.equal(rank('உணவு', pool)[0].group, 'eat');
  const mixed = itinerary(rank('Plan two days in Madurai with museums and food', pool),
    { days: 2, weekday: 5, anchor: pool[0] }).flat().map(s => s.place);
  assert.ok(mixed.some(p => /museum/i.test(p.name)));
  assert.ok(mixed.some(p => p.type === 'meal'));
  const plan = tripIntent('மதுரையில் இரண்டு நாட்கள் உணவு');
  assert.equal(plan.days, 2);
  assert.equal(tripIntent('make it slower', plan).easy, true);
  assert.equal(tripIntent('where to eat?'), null);
  const days = itinerary(rank('museums',pool), { days: 3, weekday: 6, easy: true, anchor: pool[0] });
  assert.equal(days.length, 3);
  assert.equal(new Set(days.flat().map(x => x.place.id)).size, days.flat().length);
  days.forEach((stops,i) => {
    assert.equal(stops.length, 2);
    for (const {place,hour} of stops) assert.ok(isOpen(place,(6+i)%7,hour));
  });
});

test('Sound matching keeps ambiguous locations and respects a district filter', () => {
  const rows = ['d1','d2'].map(district => ({ district, name: 'Kanadukathan' }));
  assert.equal(matchVillages('கானாடுகாத்தான்', rows).length, 2);
  assert.equal(matchVillages('Kanadukatan', rows, 'd1')[0].district,'d1');
  assert.equal(matchVillages('xyz',rows).length, 0);
});

test('Tamil host notes produce editable suggestions without consent or phone fields', () => {
  const draft = hostDraft('கடை பெயர் செல்வி சமையல். மாவட்டம் மதுரை. ஊர் வாடிப்பட்டி. நேரம் காலை 9 முதல் 2 வரை. சிறப்பு அசைவ உணவு.');
  assert.equal(draft.type,'Home kitchen');
  assert.equal(draft.diet,'Non-vegetarian');
  assert.equal(draft.town,'வாடிப்பட்டி');
  assert.equal(draft.district,'மதுரை');
  assert.ok(!('phone' in draft || 'consent' in draft));
});

test('Partial memories use town hints without dropping other plausible places', () => {
  const rows = [
    {name:'Kanadukathan',taluk:'Karaikkudi',district:'sivaganga'},
    {name:'Kanadu',taluk:'Other',district:'other'}
  ];
  const found = memoryMatches('Kanadu',rows,'','காரைக்குடி');
  assert.equal(found.length,2);
  assert.equal(found[0].name,'Kanadukathan');
  assert.ok(found[0].nearby && found[0].partial);
  assert.equal(memoryMatches('Kanadu',rows,'other').length,1);
  assert.equal(memoryMatches('Ka',rows,'').length,0);
});

test('The guide keeps a daily cap across duration edits and respects exclusions', () => {
  const plan = tripIntent('two days in Madurai under ₹1,200 per day with temples');
  assert.equal(plan.budget,2400);
  const longer = tripIntent('add a day',plan);
  assert.equal(longer.budget,3600);
  const edited = tripIntent('replace temples with food',longer);
  assert.deepEqual(edited.avoid,['temple']);
  const cheaper = tripIntent('budget ₹600',edited);
  assert.equal(cheaper.budget,600);
  assert.equal(tripIntent('add a day',cheaper).budget,600);
  const {places}=JSON.parse(readFileSync('src/data/places.json'));
  const pool=places.filter(p=>!p.city);
  const days=itinerary(trainGuide(places)(cheaper.interests,pool),{...cheaper,weekday:2,anchor:pool[0]});
  assert(days.flat().length>0);
  for(const day of days) {
    assert(day.every(s=>s.place.type!=='temple'));
    assert(day.reduce((n,s)=>n+s.cost,0)<=200);
  }
});

import {rankDays,tourInfo} from '../src/assets/js/modules/extra-day.js';
test('One more day prefers nearby choices, then traveller interests and season',()=>{
  const {anchors}=JSON.parse(readFileSync('src/data/extend.json'));
  for(const a of anchors) {
    const days=rankDays(a,{month:7,interest:'nature',limit:60});
    assert.equal(new Set(days.map(x=>x.i)).size,a.ext.length);
    assert(days.every((d,i)=>!i || days[i-1].score>=d.score));
  }
  assert.equal(rankDays(anchors[0],{month:1,interest:'culture'})[0].i,1);
  assert.equal(rankDays(anchors[0],{month:1,interest:'culture',limit:30})[0].i,0);
});
test('Tour filters distinguish missing fares and seasonal durations',()=>{
  assert.equal(tourInfo('3-day Ooty','','₹4,500 – ₹7,300',0).from,4500);
  assert.equal(tourInfo('5-day Madurai','','Fare on TTDC site',0).from,null);
  assert.equal(tourInfo('108 Amman temples','5 days across Tamil Nadu','₹11,250',2).days,5);
});

import {summary} from '../src/assets/js/modules/demand.js';
test('District intelligence counts gaps only where travellers are waiting',()=>{
  assert.equal(summary([]).rate,'—');
  const stats=summary([
    {district:'madurai',pending:3,accepted:1,available_hosts:0},
    {district:'theni',pending:1,accepted:3,available_hosts:2},
    {district:'sivaganga',pending:0,accepted:0,available_hosts:0}
  ]);
  assert.equal(stats.rate,'50%');
  assert.equal(stats.available,2);
  assert.deepEqual(stats.gaps.map(d=>d.district),['madurai']);
});

test('Companion balances requested interests and honours late starts', () => {
  const { places } = JSON.parse(readFileSync('src/data/places.json'));
  const pool = places.filter(p => !p.city);
  const plan = tripIntent('2 days in Madurai temples food');
  const easy = tripIntent('Grandma is joining',plan);
  const rank = trainGuide(places)(easy.interests,pool);
  const build = opts => itinerary(rank,{...opts,weekday:5,anchor:pool[0]}).flat();
  assert.deepEqual(new Set(build(easy).map(stop=>stop.group)),new Set(['temple','eat']));
  const late = tripIntent('காலை ஓய்வு',easy);
  assert(build(late).length && build(late).every(stop=>stop.hour>=12));
  assert.equal(tripIntent('include mornings',late).late,false);
});

import {nearbyOptions} from '../src/assets/js/modules/time-fit.js';
import {estimateDay} from '../src/assets/js/modules/extra-day.js';

test('Nearby visits respect split shifts, closed days and return buffers',()=>{
  const p={lat:10,lng:78,type:'heritage',h:[[9,12],[13,17]],days:{'1':[]}};
  const run=opts=>nearbyOptions([p],{origin:p,start:660,day:0,mode:'walk',minutes:75,...opts});
  assert.equal(run({})[0].total,75);
  assert.equal(run({minutes:74}).length,0);
  assert.equal(run({start:661}).length,0);
  assert.equal(run({day:1}).length,0);
  assert.equal(run({gentle:true}).length,0);
  p.h=[[20,25]];
  assert.equal(run({start:1410}).length,1);
  assert.equal(run({start:0,day:1}).length,1);
  assert.equal(run({start:1,day:1}).length,0);
});

test('Interests rank feasible outings, without including distant matches',()=>{
  const origin={lat:10,lng:78}, cafe={...origin,h:[[0,24]],type:'meal'};
  const shrine={...cafe,type:'temple',lat:10.005};
  const far={...shrine,lat:10.5};
  const list=nearbyOptions([cafe,shrine,far],{origin,day:0,start:600,minutes:180,interest:'spiritual',mode:'walk'});
  assert.deepEqual(list.map(x=>x.place),[shrine,cafe]);
  assert.equal(list[0].total,2*list[0].leg+60+15);
});

test('Extra day ranking prioritises time and group budget before interest',()=>{
  const ext=[{km:170,title:'Weaving village',stops:['craft']},{km:10,title:'Palace',stops:['fort']}];
  const first=estimateDay(ext[0],{people:2});
  assert(first.hours>10);
  assert(first.cost>estimateDay(ext[1],{people:2}).cost);
  assert(first.hours<estimateDay(ext[0],{pace:'gentle'}).hours);
  const result=rankDays({ext},{interest:'culture',hours:6,budget:8000,people:2});
  assert.equal(result[0].i,1);
  assert(result[0].within && result[1].long && result[1].over);
});

import {intent} from '../src/assets/js/modules/search-intent.js';
const catalogue={
  cities:[['madurai','Madurai','மதுரை'],['chennai','Chennai','சென்னை']],
  routes:[['chettinad','Chettinad','செட்டிநாடு']],
  anchors:[['chennai',['state','abroad']],['palani',['state']]]
};
test('Outing search recognises Tamil digits, time words, accessibility and aliases',()=>{
  assert.equal(intent('மதுரையில் ௩ மணி நேரம்',catalogue).duration,180);
  const option=intent('four hours in Madras with wheelchair access',catalogue);
  assert.equal(option.city,'chennai');
  assert.equal(option.duration,240);
  assert.ok(option.gentle&&option.access);
});
test('Experience and family searches identify the appropriate services',()=>{
  assert.equal(intent('cooking class in Chettinad',catalogue).district,'sivaganga');
  assert.equal(intent('cooking class in Chettinad',catalogue).category,'cooking');
  assert.ok(intent('my grandfather came from Karaikudi',catalogue).family);
  assert.ok(intent('பாட்டியின் ஊர்',catalogue).family);
});
test('Visitor type respects planner coverage and length',()=>{
  assert.equal(intent('first visit to Palani',catalogue).anchor,undefined);
  assert.equal(intent('weekend in Palani',catalogue).anchor,'palani');
  assert.equal(intent('two days in Chennai',catalogue).days,'2');
  assert.equal(intent('12 days in Chennai',catalogue).days,null);
});

import { openings } from '../src/assets/js/modules/trip-desk.js';

test('Concierge checks India dates, district, party, available seats and itinerary conflicts',()=>{
  const plan={start:'2027-01-02',sc:{district:{id:'madurai'}},schedule:[[{hour:9,cost:200}]],days:1,budget:600,interests:'craft'};
  const slot={starts_at:'2027-01-02T03:30Z',remaining:3};
  const base={district:'madurai',scheduled:true,reviewed_at:'2026-12-10',category:'artisan',capacity:4,price:300,minutes:90,sessions:[slot]};
  const offers=[{...base,id:'busy'},{...base,id:'best',sessions:[{...slot,starts_at:'2027-01-01T23:30Z'}]},
    {...base,id:'extra',price:500},{...base,id:'wrong',district:'chennai'},{...base,id:'pending',reviewed_at:null}];
  const matches=openings(offers,plan,0,3,'artisan',Date.parse('2027-01-01T20:00Z'));
  assert.deepEqual(matches.map(m=>m.x.id),['best','busy','extra']);
  assert(matches[1].overlap && matches[2].over && matches[0].match);
  for(const [n,type,now] of [[4,'',0],[2,'cooking',0],[1,'',Date.parse('2027-01-02T04:00Z')]]){
    assert.deepEqual(openings(offers,plan,0,n,type,now),[]);
  }
});
