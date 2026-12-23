const {chromium}=require('playwright');
const fs=require('node:fs');
const files=fs.readdirSync('dist').filter(f=>f.endsWith('.html'));
files.push(...fs.readdirSync('dist/guides').map(f=>'guides/'+f));
files.push('roots.html#limited-clues','roots.html#live-requests','roots.html#roots-form','roots.html#heritage-service','roots.html#living-card','roots.html?pitch=9','places/meenakshi-amman-temple.html','index.html#explore','roots.html#ask-paati','extend.html?who=state&to=madurai','aatruppadai.html#personalise','?pitch=1');
(async()=>{
 const browser=await chromium.launch(), issues={};
 try {
 await Promise.all([375,1440].map(async width=>{
 const p=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce',colorScheme:process.env.DARK?'dark':'light'});
 await p.route('https://tile.openstreetmap.org/**',r=>r.abort());
 if(width===375) await p.addInitScript(()=>localStorage.setItem('roots-lang','ta'));
 await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
 for(const file of files){
  await p.goto(require('./site.cjs')+file);
  await p.waitForTimeout(300);
  if (file==='index.html') await p.locator(width===375?'.nav-menu summary':'.nav-group summary').first().click();
  if(file==='roots.html#heritage-service'){
    await p.locator('.sample-report summary').first().click();
  }
  if(file==='roots.html#living-card'){
    await p.click('#easy-read');
    await p.click('#family-book > summary');
    await p.click('.card-media summary');
    await p.evaluate(()=>localStorage.removeItem('roots-easy'));
  }
  if(file==='roots.html?pitch=9')await p.waitForSelector('#living-card[data-ready]');
  if (file==='roots.html#ask-paati') {
    await p.fill('#memory-0','Kanadu');
    await p.click('#use-memory');
    await p.waitForSelector('.memory-plot');
  }
  if (file==='aatruppadai.html#personalise') {
    await p.click('#guide-plan button');
    await p.waitForSelector('#trip-context');
  }
  if (file.includes('who=state')) {
    await p.locator('.ext-add').first().click();
    await p.click('#save-days');
    await p.locator('.day-thread [aria-pressed]').last().click();
    await p.locator('.ttdc-list button').first().click();
  }
  await p.evaluate(()=>document.fonts.ready);
  const results=await p.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>[n.target.join(' '),n.failureSummary])]));
  for(const [id,nodes] of results)(issues[id]??=[]).push([file,width,nodes]);
 }
 }));
 }finally{await browser.close();}
 fs.mkdirSync('.preview',{recursive:true});
 fs.writeFileSync(process.env.DARK?'.preview/dark.json':'.preview/accessibility.json',JSON.stringify(issues,null,2));
 console.log('Accessibility scans',files.length*2,Object.fromEntries(Object.entries(issues).map(([k,v])=>[k,v.length])));
 if(Object.keys(issues).length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
