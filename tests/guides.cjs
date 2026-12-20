const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const site = require('./site.cjs');

(async () => {
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({viewport:{width:320,height:820},reducedMotion:'reduce'});
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on('pageerror',e => errors.push(e.message));
      await page.goto(site);
      await page.fill('#where','Chettinad travel guide');
      await page.click('#matches a[href="guides/chettinad.html"]');
      await page.waitForSelector('.route-stops');
      assert.match(await page.title(),/Chettinad/);
      await page.click('.route-stops a[href*="athangudi"]');
      await page.click('main a[href="../guides/chettinad.html"]');
      await page.click('.crumbs a[href="../guides.html"]');
      const links=await page.locator('.route-card').evaluateAll(nodes=>nodes.map(a=>a.href));
      assert.equal(links.length,7);
      for (const url of links) {
        await page.goto(url);
        assert.equal(await page.locator('.route-stops li').count(),3);
        for (const width of [320,768,1280]) {
          await page.setViewportSize({width,height:850});
          assert(await page.evaluate(async()=>{await document.fonts.ready; return document.documentElement.scrollWidth<=innerWidth;}),url+' '+width);
        }
      }
      await page.goto(site+'guides/madurai.html');
      await page.click('#save-route button');
      await page.click('#save-route button');
      await page.click('#save-route a');
      await page.waitForSelector('.day-thread li');
      assert.equal(await page.locator('.day-thread li').count(),2);
      assert.match(await page.innerText('.day-thread'),/Madurai/);
      await page.goto(site+'guides/madurai.html');
      await page.click('aside a[href*="who=abroad"]');
      await page.waitForSelector('[data-who=abroad][aria-pressed=true]');
      assert.deepEqual(errors,[]);
      const staticPage=await browser.newPage({javaScriptEnabled:false});
      await staticPage.goto(site+'guides/ooty.html');
      assert.equal(await staticPage.locator('.route-stops a').count(),3);
      console.log(engine.name(),'guides passed');
    } finally { await browser.close(); }
  }
})();
