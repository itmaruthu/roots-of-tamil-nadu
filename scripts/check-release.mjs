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

// Verify the static output crawlers see, including deployments below a base path.
const sitemap=read('sitemap.xml');
const site=read('index.html').match(/rel="canonical" href="([^"]+)\/"/)[1];
assert(read('robots.txt').includes('Sitemap: '+site+'/sitemap.xml'));
const titles=new Set(), descriptions=new Set();
for (const file of pages.filter(f=>f.startsWith('guides/') || f==='guides.html')) {
  const html=read(file), url=site+'/'+file;
  assert(html.includes('rel="canonical" href="'+url+'"'),file);
  assert(html.includes('property="og:url" content="'+url+'"'),file);
  assert(sitemap.includes('<loc>'+url+'</loc>'),file);
  assert(!html.includes('noindex'),file);
  const title=html.match(/<title>(.+)<\/title>/)[1];
  const description=html.match(/name="description" content="([^"]+)"/)[1];
  assert(!titles.has(title) && !descriptions.has(description),file);
  titles.add(title); descriptions.add(description);
  const structured=[...html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  const page=structured.find(x=>x.url===url);
  assert.equal(structured.find(x=>x['@type']==='BreadcrumbList').itemListElement.at(-1).item,url);
  assert(page.mainEntity.itemListElement.length>=3,file);
  for (const item of page.mainEntity.itemListElement) {
    const target=item.url.slice(site.length+1);
    assert(html.includes('href="'+(file==='guides.html'?'':'../')+target+'"'),file);
    if(file!=='guides.html') assert(read(target).includes('href="../'+file+'"'),target);
  }
}
for (const file of ['demo.html','admin.html','admin-login.html','dept.html','table.html']) {
  assert(read(file).includes('name="robots" content="noindex'),file);
  assert(!sitemap.includes('/'+file+'</loc>'),file);
}
console.log('Verified',titles.size,'guide pages and public search boundaries');

// Offline packs must remain self-contained, script-free and limited to public content.
const packs=pages.filter(f=>f.startsWith('packs/'));
assert.equal(packs.length,titles.size-1);
for(const file of packs){
  const html=read(file);
  assert(!sitemap.includes('/'+file+'</loc>'),file);
  assert.match(html,/name="robots" content="noindex/);
  assert.doesNotMatch(html,/<(?:script|form|iframe|img|link|embed|object)\b|https?:\/\/|url\(|@import|supabase/i,file);
  assert.equal((html.match(/class="driver-card visitor-panel"/g)||[]).length,3,file);
  assert.equal((html.match(/class="phrase-grid"/g)||[]).length,6,file);
}
console.log('Verified',packs.length,'standalone visitor packs');
