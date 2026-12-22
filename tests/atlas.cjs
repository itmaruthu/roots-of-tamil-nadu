const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const site = require('./site.cjs');
(async()=>{
  for(const engine of [chromium,webkit]) {
    const b = await engine.launch();
    try {
      for(const width of [320,375,768,1440]) {
        const p = await b.newPage({viewport:{width,height:850},hasTouch:width<800,isMobile:width<800,
          reducedMotion:width===320?'reduce':'no-preference'});
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        p.setDefaultTimeout(7000);
        const fit = async()=> assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if(width===320 || width===768) await p.addInitScript(()=>localStorage.setItem('roots-lang','ta'));
        await p.goto(site);
        await p.click('.trip-start');
        await p.click('.arrivals a[href="#family"]');
        await p.click('#home-search a[href$="#family-story"]');
        await p.fill('#memory-0','கானாடுகாத்தான்');
        await p.click('#paati-next');
        await p.waitForSelector('#paati-prompt:has-text("Karaikkudi")');
        await p.fill('#memory-1','Karaikudi');
        await p.click('#paati-next');
        await p.click('#paati-trail button:nth-child(2)');
        assert.equal(await p.inputValue('#memory-1'),'Karaikudi');
        await p.click('#paati-next');
        await p.fill('#memory-2','Test temple');
        await fit();
        await p.click('#paati-next');
        await p.click('#use-memory');
        await p.click('.atlas-why summary');
        assert(await p.locator('.atlas-why[open] li').count()>=3);
        await fit();
        await p.click('.atlas-refine button:last-child');
        await p.click('.pin-option:has-text("Kanadukathan")');
        await p.waitForSelector('.atlas-dawn');
        await fit();
        if(width===320) assert(await p.isHidden('.atlas-replay'));
        else await p.click('.atlas-replay');
        assert(!p.url().includes('Karaikudi'));
        assert(!await p.evaluate(()=>sessionStorage.getItem('roots-homecoming-v1').includes('Test temple')));
        if(process.env.PREVIEW_DIR && width===375) {
          await p.waitForTimeout(2600);
          await p.locator('.welcome-card').screenshot({path:process.env.PREVIEW_DIR+'/atlas.png'});
        }
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'passed');
        await p.close();
      }
    } finally { await b.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
