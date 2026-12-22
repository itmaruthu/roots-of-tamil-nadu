const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=require('./site.cjs');
(async()=>{
  for (const engine of [chromium,webkit]) {
    const browser=await engine.launch();
    try {
      for(const [width,lang] of [[320,'ta'],[375,'en'],[1280,'en']]) {
        const p=await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        p.setDefaultTimeout(7000);
        await p.addInitScript(l=>{
          localStorage.setItem('roots-lang',l);
          Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok,fail){
            if(window.deny) fail(); else ok({coords:{latitude:window.remote?0:9.9195,longitude:78.1193}});
          }}});
        },lang);
        const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
        await p.goto(base+'#nearby');
        await p.waitForFunction(()=>document.querySelector('#near-origin').options.length>1);
        await p.selectOption('#near-origin','gps');
        await p.evaluate(()=>window.deny=true);
        await p.fill('#near-time','09:00');
        await p.selectOption('#near-day','2');
        await p.click('#near-form [type=submit]');
        await p.waitForFunction(()=>document.querySelector('#near-out').textContent.match(/unavailable|கிடைக்கவில்லை/));
        await p.evaluate(()=>{window.deny=false;window.remote=true;});
        await p.click('#near-form [type=submit]');
        await p.waitForSelector('#near-out h3');
        assert.equal(await p.locator('#near-out article').count(),0);
        await p.evaluate(()=>window.remote=false);
        await p.selectOption('#near-interest','spiritual');
        await p.selectOption('#near-pace','gentle');
        await p.click('#near-form [type=submit]');
        await p.waitForSelector('#near-out article');
        await fits();
        await p.locator('#near-out article button').first().click();
        await p.waitForSelector('#near-out .journey-save a');
        await p.selectOption('#near-origin','madurai');
        await p.click('#near-form [type=submit]');
        await p.waitForSelector('#near-out article');
        if (process.env.PREVIEW_DIR) {
          await p.locator('#nearby').screenshot({path:process.env.PREVIEW_DIR+'/near'+width+'.png'});
        }
        await p.click('#near-out a[href^="extend.html"]');
        await p.waitForSelector('.ext-card');
        assert.equal(await p.inputValue('#ext-pace'),'gentle');
        assert.equal(await p.inputValue('#ext-interest'),'spiritual');
        await p.click('.planner-options summary');
        await p.selectOption('#ext-hours','6');
        await p.selectOption('#ext-budget','6000');
        assert.equal(await p.locator('.ext-card .tour-match').count(),0);
        await p.selectOption('#ext-tier','simple');
        await p.click('.planner-options summary');
        await p.waitForSelector('#selected-preferences');
        assert.match(await p.textContent('#selected-preferences'),/6,000/);
        await fits();
        await p.locator('.ext-add').first().click();
        await fits();
        const link=new URL(await p.locator('#ext-plan a[href*="wa.me"]').getAttribute('href'));
        const share=new URL(link.searchParams.get('text').split('\n').at(-1));
        assert.equal(share.searchParams.get('hours'),'6');
        assert(!share.href.includes('9.9195'));
        await p.goto(share.href);
        await p.waitForSelector('.ext-add[aria-pressed=true]');
        assert.equal(await p.inputValue('#ext-tier'),'simple');
        assert.deepEqual(errors,[]);
        await p.close();
        console.log(engine.name(),width,lang,'passed');
      }
    } finally {await browser.close();}
  }
})();
