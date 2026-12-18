const { chromium } = require('playwright');
const assert = require('node:assert/strict');

async function check(browser,width,lang) {
  const p = await browser.newPage({viewport:{width,height:844},reducedMotion:width===320?'reduce':'no-preference'});
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(lang=>{
    localStorage.setItem('roots-lang',lang);
    window.SpeechRecognition=class {
      start() {
        if (this.lang!=='ta-IN') throw Error();
        if (window.deny) this.onerror();
        else this.onresult({results:[[{transcript:'கானாடுகாத்தான்.'}]]});
      }
      abort(){}
    };
  },lang);
  await p.goto(require('./site.cjs')+'roots.html?test=private#ask-paati');
  const checkLayout = async name=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow at '+width);
    if(process.env.PREVIEW_DIR) await p.screenshot({path:process.env.PREVIEW_DIR+'/'+name+width+lang+'.png'});
  };
  await p.click('#paati-fields button');
  assert.equal(await p.inputValue('#memory-0'),'கானாடுகாத்தான்');
  await p.evaluate(()=>window.deny=true);
  await p.click('#paati-fields button');
  assert.match(await p.innerText('#paati-status'),/Microphone|குரல்/);
  await p.fill('#memory-1','காரைக்குடி');
  await p.fill('#memory-2','அய்யனார்');
  await checkLayout('paati');
  await p.click('#invite-paati');
  assert.match(await p.inputValue('#paati-preview'),/குலதெய்வக் கோயில் எது/);
  assert.doesNotMatch(await p.inputValue('#paati-preview'),/127\.0\.0\.1|private|அய்யனார்|கானாடுகாத்தான்/);
  await p.click('#answer-paati');
  assert.match(await p.inputValue('#paati-preview'),/அய்யனார்/);
  await p.click('#use-memory');
  await p.waitForSelector('.memory-plot select');
  await p.waitForTimeout(500);
  await checkLayout('matches');
  await p.selectOption('.memory-plot select','sivaganga');
  assert.equal(await p.locator('.memory-list .pin-option').count(),1);
  await p.click('.memory-list .pin-option');
  await p.waitForSelector('.welcome-card');
  await p.waitForTimeout(500);
  await checkLayout('arrival');
  assert.equal(await p.inputValue('#r-temple'),'அய்யனார்');
  assert.equal(await p.inputValue('#r-village'),'Kanadukathan');
  await p.click('#next-step');
  await p.fill('#r-from','Singapore');
  await p.click('#roots-form button[type=submit]');
  await p.waitForSelector('#roots-plan .home-arc');
  assert.match(await p.innerText('#roots-plan .home-arc'),/Singapore → Kanadukathan/);
  await checkLayout('plan');
  await p.click('a[href="#ask-paati"]');
  await p.click('#clear-paati');
  assert.equal(await p.inputValue('#memory-0'),'');
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('Memory passed',width,lang);
}
(async()=>{
  const b=await chromium.launch();
  try {for(const w of [320,375,768,1440]) for(const lang of ['en','ta']) await check(b,w,lang);}
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
