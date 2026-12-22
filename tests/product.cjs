const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');
const site = require('./site.cjs');

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const width of [320, 1120]) {
        const page = await browser.newPage({viewport:{width,height:840},reducedMotion:'reduce'});
        page.setDefaultTimeout(8000);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(site);
        assert.equal(await page.locator('#live-wait, #hosts, .pitch, [href*="judge="]').count(),0);
        assert.equal(await page.locator('#homecoming:visible, #family:visible, #journeys:visible, .discover:visible').count(),0);
        assert.equal(await page.locator('#beyond .city:visible').count(),3);
        await page.click('.trip-start');
        await page.click('.arrivals a[href="#family"]');
        await page.click('#family a[href="#homecoming"]');
        await page.waitForSelector('#homecoming');
        await page.click('.trip-start');
        assert.equal(await page.locator('#homecoming:visible, #family:visible').count(),0);
        await page.click('.arrivals a[href="#first-visit"]');
        await page.click('#first-visit a[href*="abroad"]');
        await page.waitForURL('**/extend.html?who=abroad*');
        await page.waitForSelector('[data-who=abroad][aria-pressed=true]');
        await page.goto(site);
        await page.fill('#where','தர்மபுரி');
        await page.waitForSelector('#matches a[href="districts.html#dharmapuri"]');
        await page.fill('#where','Dharmapuri');
        await page.waitForSelector('#matches a[href="districts.html#dharmapuri"]');
        await page.fill('#where','Chettinad');
        const tile = page.locator('#matches a[href*="athangudi-tiles"]');
        await tile.waitFor();
        assert.match(await tile.textContent(),/Sivaganga/);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await tile.click();
        await page.waitForSelector('.crumbs a[href$="#sivaganga"]');
        assert.match(await page.title(),/Sivaganga/);
        const place = JSON.parse(await page.locator('script[type="application/ld+json"]').first().textContent());
        assert.equal(place.address.addressLocality,'Athangudi');
        assert.equal(place.containedInPlace.name,'Sivaganga district');
        await page.click('.crumbs a:first-child');
        await page.waitForSelector('#sivaganga a[href*="athangudi-tiles"]');
        await page.goto(site+'demo.html');
        assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
        await page.click('aside a[href="#live"]');
        await page.waitForSelector('#live-wait');
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'product and rehearsal passed');
        await page.close();
      }
    } finally { await browser.close(); }
  }
})();
