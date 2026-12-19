// From project root, after npm run build
import fs from 'node:fs';
import {soundKey,memoryMatches} from '../src/assets/js/modules/villages.js';
const data=JSON.parse(fs.readFileSync('dist/data/village-directory.json'));
const rows=Object.entries(data).flatMap(([district,areas])=>Object.entries(areas).flatMap(([taluk,names])=>names.map(name=>({name,district,taluk,key:soundKey(name)}))));
let seed=20261219;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const cases=[];
for(const d of Object.keys(data)){
 const pool=rows.filter(r=>r.district===d&&/^[a-z]{6,}$/i.test(r.name));
 for(let j=0;j<10&&pool.length;j++){
 const [r]=pool.splice(Math.floor(rand()*pool.length),1);
 let i=1+Math.floor(rand()*(r.name.length-2)),q=r.name.slice(0,i)+r.name.slice(i+1);
 const rank=district=>memoryMatches(q,rows,district).findIndex(a=>a.name===r.name&&a.district===d&&a.taluk===r.taluk)+1;
 cases.push({...r,q,alone:rank(''),withDistrict:rank(d)});
 }}
const districts = new Map();
for (const row of rows) {
  const name = row.name.trim().toLowerCase();
  if (!districts.has(name)) districts.set(name, new Set());
  districts.get(name).add(row.district);
}
console.log({
  records: rows.length,
  ambiguous: rows.filter(row => districts.get(row.name.trim().toLowerCase()).size > 1).length,
  syntheticQueries: cases.length,
  topThree: cases.filter(row => row.alone > 0 && row.alone <= 3).length,
  topThreeWithDistrict: cases.filter(row => row.withDistrict > 0 && row.withDistrict <= 3).length,
  recoveryExample: cases.find(row => (!row.alone || row.alone > 3) && row.withDistrict === 1)
});
