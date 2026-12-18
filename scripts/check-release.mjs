// Offline checks on the actual deployable directory. No credentials or network required.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const root='dist';
const files=readdirSync(root,{recursive:true}).filter(f=>statSync(join(root,f)).isFile());
const read=f=>readFileSync(join(root,f),'utf8');
const headers=read('_headers');
for(const rule of ["script-src 'self'","object-src 'none'","frame-ancestors 'none'","base-uri 'self'","form-action 'self'",'upgrade-insecure-requests','X-Content-Type-Options: nosniff','Referrer-Policy: no-referrer','X-Frame-Options: DENY']) assert(headers.includes(rule),rule);
assert.doesNotMatch(headers,/unsafe-inline|unsafe-eval/);
const pages=files.filter(f=>f.endsWith('.html'));
const missing=new Set();
const base=(process.env.BASE_PATH||'').replace(/\/$/,'');
for(const file of files){
  assert(!/(?:^|\/)\.env|\.pem$|\.key$|\.map$|auth\.json$/.test(file),file);
  if(!/\.(js|json|html|css|xml|txt|svg)$/.test(file))continue;
  const text=read(file);
  if (/sb_secret_[a-zA-Z0-9_-]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|postgres(?:ql)?:\/\/[^/ ]+:[^/ ]+@/.test(text)) throw Error('Secret-like content in '+file);
  if(!file.endsWith('.html')) continue;
  assert.match(text,/<html [^>]*lang=/,file);
  assert.match(text,/<title>.+<\/title>/,file);
  assert.match(text,/<main\b/,file);
  assert.doesNotMatch(text,/\son(?:click|load|error|submit|focus)=|(?:src|href)="javascript:/i,file);
  for(const [tag] of text.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g))assert.match(tag,/rel="[^"]*(?:noopener|noreferrer)/,file);
  for(const [,value] of text.matchAll(/\s(?:src|href)="([^"]+)"/g)){
    const link=new URL(value,'https://release.invalid'+base+'/'+file);
    if(link.origin!=='https://release.invalid')continue;
    const name=decodeURIComponent(link.pathname).slice(base.length);
    if(!existsSync(join(root,name)))missing.add(file+' → '+name);
  }
}
assert(!missing.size,[...missing].slice(0,8).join('\n'));
const precache=JSON.parse(read('guide-worker.js').match(/const FILES = (\[.+\]);/)[1]);
assert(precache.includes('aatruppadai.html') && precache.every(f=>files.includes(f)));
assert(!precache.some(f=>/supabase|requests\.js|^roots\.html|^dept\.html|^nanbar\.html/.test(f)));
console.log('Checked',pages.length,'pages,',files.length,'files and',precache.length,'offline assets');
