const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const base=require('./site.cjs');
async function scenario(browser,width) {
  const context=await browser.newContext({viewport:{width,height:845},reducedMotion:'reduce'});
  const p=await context.newPage();
  p.setDefaultTimeout(9000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const reply=p.locator('.cc-msg--bot').last();
  const ask=async q=>{
    const n=await p.locator('.cc-msg--bot').count();
    await p.fill('#cc-input',q);
    await p.press('#cc-input','Enter');
    if (q==='clear plan') await p.waitForSelector('#companion[hidden]',{state:'attached'});
    else await p.waitForFunction(n=>document.querySelectorAll('.cc-msg--bot').length>n,n);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    return reply.innerText();
  };
  await p.goto(base+'roots.html?district=sivaganga&village=Kanadukathan&days=2&family=Private');
  await p.click('.roots-plan-head a[href*="aatruppadai"]');
  await p.waitForSelector('#trip-context');
  assert.match(await p.innerText('#trip-context'),/Sivaganga/);
  assert.doesNotMatch(await p.evaluate(()=>sessionStorage.getItem('roots-companion-v1')),/Private|Kanadukathan/);
  await p.waitForFunction(()=>document.querySelector('#offline-guide').textContent.includes('ready offline'));
  await ask('clear plan');
  assert.match(await ask('2 days in Chennai with temples and food tomorrow'),/Chennai/);
  assert.match(await ask('make it slower'),/Easy pace/);
  assert.equal(await reply.locator('li').count(),4);
  const before=await p.inputValue('#guide-date');
  assert.match(await ask('under ₹600'),/Chennai/);
  assert.equal(await p.inputValue('#guide-budget'),'600');
  const costs=(await reply.locator('li').allInnerTexts()).map(s=>Number(s.split('₹').at(-1)));
  assert(costs.length && costs.reduce((a,b)=>a+b,0)<=600);
  assert.equal(await p.inputValue('#guide-date'),before);
  assert.match(await ask('add a day'),/Easy pace/);
  assert.equal(await p.inputValue('#guide-length'),'3');
  await ask('undo');
  assert.equal(await p.inputValue('#guide-length'),'2');
  await context.setOffline(true);
  await p.reload();
  await p.waitForSelector('#trip-context');
  assert.match(await p.innerText('#trip-context'),/Chennai/);
  assert.equal(await p.inputValue('#guide-budget'),'600');
  assert.match(await ask('வழக்கமான வேகம்'),/Standard pace/);
  await ask('remove budget');
  const first=await reply.locator('li a').first().innerText();
  const count=await reply.locator('li').count();
  await ask('remove stop 1');
  assert.equal(await reply.locator('li').count(),count-1);
  assert(!(await reply.locator('li a').allInnerTexts()).includes(first));
  await ask('undo');
  await ask('swap stop 1');
  assert(!(await reply.locator('li a').allInnerTexts()).includes(first));
  await ask('skip temples');
  assert.equal(await p.evaluate(()=>JSON.parse(sessionStorage.getItem('roots-companion-v1')).avoid.includes('temple')),true);
  if(process.env.PREVIEW_DIR) {
    await p.locator('#companion').scrollIntoViewIfNeeded();
    await p.screenshot({path:process.env.PREVIEW_DIR+'/companion'+width+'.png'});
  }
  await ask('clear plan');
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('roots-companion-v1')),null);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Companion and offline reload passed',width);
}
(async()=>{
  const browser=await chromium.launch();
  try { for(const width of [320,375,768,1440]) await scenario(browser,width); }
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
