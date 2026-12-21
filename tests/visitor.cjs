const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const site=require('./site.cjs');
async function run(engine){
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({viewport:{width:320,height:820},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
  await p.addInitScript(()=>{
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>window.simulated?[{lang:'ta-IN',localService:true}]:[],
      speak:u=>{window.spoken=u.text;u.onend();},cancel(){}}});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text;}}});
  });
  const fits=async page=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
  await p.goto(site+'#first-visit');
  await p.click('#first-visit a[href$="#phrasebook"]');
  await p.waitForSelector('#phrasebook[open]');
  for(const lang of ['en','hi','fr','de','es','ja']){
    await p.selectOption('#phrase-language',lang);
    assert.equal(await p.locator('[data-phrases]:visible article').count(),13);
    await fits(p);
  }
  await p.locator('#phrasebook button:visible').first().click();
  assert.match(await p.locator('[data-phrases]:visible [role=status]').first().innerText(),/unavailable/);
  await p.evaluate(()=>window.simulated=true);
  await p.locator('#phrasebook button:visible').nth(4).click();
  assert.match(await p.evaluate(()=>window.spoken),/கட்டணம்/);
  await p.click('#etiquette summary');
  await p.waitForSelector('#etiquette[open]');
  const issues=await p.evaluate(async()=>(await axe.run('#visitor-tools',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes[0].target]));
  assert.deepEqual(issues,[]);
  const links=await p.locator('.pack-links a').all();
  assert.equal(links.length,7);
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'roots-packs-'));
  const off=await browser.newPage({viewport:{width:320,height:820},offline:true,javaScriptEnabled:false});
  off.setDefaultTimeout(5000);
  off.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url());});
  for(const link of links){
    const [download]=await Promise.all([p.waitForEvent('download'),link.click()]);
    const file=path.join(dir,download.suggestedFilename());
    await download.saveAs(file);
    const html=fs.readFileSync(file,'utf8');
    assert.doesNotMatch(html,/<script|supabase|<form|<iframe|<img|https?:\/\//i);
    await off.goto(pathToFileURL(file).href);
    assert.equal(await off.locator('.driver-card').count(),3);
    await off.locator('.driver-card summary').first().click();
    assert.match(await off.locator('.driver-card[open]').innerText(),/கட்டணம்/);
    await off.click('summary[lang=fr]');
    assert.equal(await off.locator('.phrase-grid:visible article').count(),13);
    await fits(off);
    fs.unlinkSync(file);
  }
  fs.rmdirSync(dir);
  await p.goto(site+'guides/madurai.html#phrasebook');
  assert.equal(await p.inputValue('#phrase-language'),'ja');
  for(const route of ['guides/madurai.html','places/meenakshi-amman-temple.html']){
    await p.goto(site+route);
    await p.locator('.driver-card summary').first().click();
    await p.locator('.driver-card button').first().click();
    await p.waitForSelector('.driver-card [role=status]:not(:empty)');
    assert.match(await p.locator('.driver-card').first().innerText(),/மீனாட்சி/);
    for(const width of [320,390,768,1440]){
      await p.setViewportSize({width,height:840});
      await fits(p);
    }
  }
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'six languages, voice fallback, driver cards and seven offline downloads passed');
 }finally{await browser.close();}
}
(async()=>{await run(chromium);await run(webkit);})().catch(e=>{console.error(e);process.exitCode=1;});
