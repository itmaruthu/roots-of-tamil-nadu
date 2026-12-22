const {chromium,webkit} = require('playwright');
const assert = require('node:assert/strict');
const base = require('./site.cjs');

(async () => {
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch();
    try {
      for (const [width,lang] of [[320,'ta'],[375,'en'],[768,'ta'],[1440,'en']]) {
        const p = await browser.newPage({viewport:{width,height:844},isMobile:width<800,hasTouch:width<800,reducedMotion:'reduce'});
        p.setDefaultTimeout(10000);
        const errors = [];
        p.on('pageerror',e=>errors.push(e.message));
        await p.addInitScript(lang=>localStorage.setItem('roots-lang',lang),lang);
        const fits = async () => assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await p.goto(base);
        await p.click('.trip-start');
        await p.click('.arrivals a[href="#family"]');
        await p.click('#home-how');
        await p.waitForSelector('#home-steps');
        await fits();
        await p.click('#home-how');
        await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
        if (process.env.PREVIEW_DIR) await p.screenshot({path:process.env.PREVIEW_DIR+'/hero'+width+'.png'});
        await p.click('#home-example');
        await p.waitForSelector('#home-results button');
        await fits();
        await p.click('#home-results button:has-text("Kanadukathan")');
        await p.waitForSelector('#welcome-home:not(:empty)');
        assert.equal(await p.inputValue('#r-district'),'sivaganga');
        assert(!p.url().includes('Kanadukathan'));
        await p.click('#next-step');
        await p.uncheck('#r-kids');
        await p.fill('#r-family','Private');
        await p.click('#roots-form [type=submit]');
        await p.waitForSelector('.roots-days');
        const trip = await p.evaluate(()=>sessionStorage.getItem('roots-homecoming-v1'));
        assert(!trip.includes('Private'));
        assert.equal(JSON.parse(trip).days,5);
        await p.goto(base+'extend.html#my-journey');
        await fits();
        await p.click('#homecoming-strip a[href$="#resume"]');
        await p.waitForSelector('.roots-days');
        assert.equal(await p.isChecked('#r-kids'),false);
        assert.equal(await p.inputValue('#r-village'),'Kanadukathan');
        await p.click('#homecoming-strip a[href$="aatruppadai.html"]');
        await p.waitForSelector('#trip-context');
        await p.click('#homecoming-strip button');
        await p.goto(base);
        assert.equal(await p.locator('#homecoming-strip').count(),0);
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,lang,'passed');
        await p.close();
      }
    } finally { await browser.close(); }
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
