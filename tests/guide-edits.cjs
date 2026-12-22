const {chromium,webkit} = require('playwright');
const assert = require('node:assert/strict');
const site = require('./site.cjs');
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try {
      for(const width of [320,375,768,1440]){
        const p=await b.newPage({viewport:{width,height:844},isMobile:width<800,hasTouch:width<800,reducedMotion:'reduce'});
        const ta=width===320 || width===768;
        p.setDefaultTimeout(8000);
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        if(ta) await p.addInitScript(()=>localStorage.setItem('roots-lang','ta'));
        const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        const shot=async name=>{
          if(process.env.PREVIEW_DIR && engine===chromium) await p.screenshot({path:process.env.PREVIEW_DIR+'/'+name+width+'.png'});
        };
        const ask=async text=>{
          const count=await p.locator('.cc-msg--bot').count();
          await p.fill('#cc-input',text);
          await p.press('#cc-input','Enter');
          await p.locator('.cc-msg--bot').nth(count).waitFor();
          await fit();
        };
        await p.goto(site+'aatruppadai.html');
        await p.waitForSelector('#guide-start button');
        await fit();
        await shot('guide-start');
        assert.equal(await p.locator('#aat-needs button').count(),4);
        await p.click('.guide-more summary');
        await p.waitForSelector('#extra-needs button');
        await fit();
        await p.click('.guide-more summary');
        await p.click('#guide-start button');
        await p.waitForSelector('#trip-context');
        await ask('under ₹1500');
        await ask(ta?'பாட்டி வருகிறார்':'Grandma is joining');
        assert(await p.isChecked('#guide-easy'));
        const stops=p.locator('.cc-msg--bot').last().locator('li');
        const original=await stops.allTextContents();
        await ask(ta?'காலை ஓய்வு':'keep mornings free');
        assert((await stops.count())<original.length);
        assert.equal(await p.inputValue('#guide-budget'),'1500');
        await ask(ta?'ஒப்பிடு':'compare plans');
        await p.waitForSelector('#route-compare[open]');
        await fit();
        await shot('guide-diff');
        await p.click('#route-compare button');
        assert.deepEqual(await stops.allTextContents(),original);
        await p.locator('.cc-msg--bot').last().locator('.guide-reasons summary').click();
        await fit();
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'passed');
        await p.close();
      }
    } finally {await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
