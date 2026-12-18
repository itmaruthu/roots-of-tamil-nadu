// Compare Tamil and Roman spellings using a shared sound key. Never infer ancestry.
const vowels = [...'அஆஇஈஉஊஎஏஐஒஓஔ'];
const marks = [...'ாிீுூெேைொோௌ்'];
const sounds = ['a','a','i','i','u','u','e','e','ai','o','o','au',''];
const letters = Object.fromEntries([...'கஙசஞடணதநபமயரலவழளறனஜஷஸஹ'].map((c,i) =>
  [c, 'k ng s ny t n t n p m y r l v zh l r n j sh s h'.split(' ')[i]]));
export function soundKey(name) {
  const chars = [...name.toLowerCase().normalize('NFC')];
  let key = '';
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (letters[c]) {
      const mark = marks.indexOf(chars[i+1]);
      key += letters[c] + (mark < 0 ? 'a' : sounds[mark+1]);
      if (mark >= 0) i++;
    } else key += vowels.includes(c) ? sounds[vowels.indexOf(c)] : c;
  }
  return key.replace(/[^a-z]/g,'').replace(/ch|sh/g,'s').replace(/zh/g,'l').replace(/th|dh|d/g,'t')
    .replace(/g/g,'k').replace(/b/g,'p').replace(/oo/g,'u').replace(/ee/g,'i').replace(/(.)\1+/g,'$1');
}
function distance(a,b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const next = [i+1];
    for (let j = 0; j < b.length; j++) next.push(Math.min(next[j]+1, row[j+1]+1, row[j]+Number(a[i] !== b[j])));
    row = next;
  }
  return row[b.length];
}
export function matchVillages(text, entries, district = '') {
  const key = soundKey(text), limit = Math.min(3, Math.floor(key.length / 4));
  if (key.length < 3) return [];
  const matches = [];
  for (const entry of entries) {
    if (district && entry.district !== district) continue;
    const word = entry.key || soundKey(entry.name);
    if (Math.abs(word.length - key.length) > limit) continue;
    const diff = distance(word, key);
    if (diff <= limit) matches.push({ ...entry, diff, exact: entry.name.toLowerCase() === text.toLowerCase().trim() });
  }
  return matches.sort((a,b) => a.diff - b.diff || Number(b.exact) - Number(a.exact) || a.name.localeCompare(b.name));
}

// A remembered town is a ranking hint, never grounds to discard another village.
export function memoryMatches(text, entries, district, nearby = '') {
  const key = soundKey(text);
  const hint = soundKey(nearby);
  const matches = matchVillages(text, entries, district);
  if (key.length >= 4) {
    const seen = new Set(matches.map(m => JSON.stringify([m.district,m.taluk,m.name])));
    for (const e of entries) {
      if (district && district !== e.district) continue;
      if ((e.key || soundKey(e.name)).startsWith(key) && !seen.has(JSON.stringify([e.district,e.taluk,e.name]))) {
        matches.push({...e, partial:true});
      }
    }
  }
  for (const m of matches) {
    m.nearby = hint.length >= 3 && [m.taluk,m.district].some(v => {
      const area = soundKey(v);
      return area === hint || (hint.length >= 5 && distance(area,hint) <= 1);
    });
  }
  return matches.sort((a,b) => Number(b.nearby)-Number(a.nearby) || Number(!!b.exact)-Number(!!a.exact));
}

// Shared by the homepage and the full Memory Map. Fetch only on first search.
let directory;
export function villageDirectory() {
  return directory ??= fetch(new URL('../../../data/village-directory.json', import.meta.url))
    .then(response => response.json())
    .then(raw => Object.entries(raw).flatMap(([district, areas]) =>
      Object.entries(areas).flatMap(([taluk, names]) =>
        names.map(name => ({ district, taluk, name, key: soundKey(name) })))))
    .catch(error => { directory = undefined; throw error; });
}
