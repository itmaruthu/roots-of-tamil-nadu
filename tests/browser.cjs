// Run against npm start with Playwright and Chromium installed.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');

async function exercise(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 }, reducedMotion: 'reduce',
    isMobile: width <= 768, hasTouch: width <= 768
  });
  // Keep test clipboard contents and map tiles local to this browser context.
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => {} }
  }));
  await page.route('https://tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>'
  }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(6000);
  const go = path => page.goto(require('./site.cjs') + path);
  const click = selector => width<=768 ? page.locator(selector).first().tap() : page.locator(selector).first().click();
  const checkLayout = async () => {
    const clipped = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      return [...document.querySelectorAll('header.site-header a, header.site-header summary, header.site-header button, .hero .btn, .plan-progress li')]
        .filter(node => node.checkVisibility() && !node.closest('details:not([open]) nav,details:not([open]) .nav-panel'))
        .filter(node => {
          const rect = node.getBoundingClientRect();
          return rect.left < -1 || rect.right > width + 1;
        }).map(node => node.textContent.trim());
    });
    assert.deepEqual(clipped, [], `${width}px: ${clipped}`);
  };
  await go('');
  await checkLayout();
  await page.keyboard.press(process.env.WEBKIT ? 'Alt+Tab' : 'Tab');
  assert(await page.locator('.skip:focus').count(), 'Skip link first');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#main:target');
  const menu = page.locator('header details:visible').first();
  const summary = menu.locator('summary').first();
  await summary.focus();
  await page.keyboard.press('Enter');
  assert(await menu.evaluate(el => el.open));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Escape');
  assert(await summary.evaluate(el => document.activeElement === el && !el.parentElement.open));
  await go('');
  for (const slug of ['samanar-hills', 'thalaiyar-falls', 'koodal-azhagar-temple', 'dindigul-rock-fort']) {
    await click('.vista-controls button:last-child');
    await page.waitForSelector('a.vista-place[href$="/' + slug + '.html"]');
    assert(await page.locator('#hero-img').evaluate(img => img.naturalWidth > 0));
  }
  await click('.hero-actions a[href="#explore"]');
  await page.waitForSelector('#explore');
  await click('.map-leaflet .pin-count');
  await click('.pin-option');
  await click('#lang-btn');
  await page.waitForSelector('html[data-lang=ta]');
  await checkLayout();
  if (width <= 768) {
    await click('.nav-menu summary');
    await checkLayout();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.nav-menu[open]').count(), 0);
  }
  await go('packages.html');
  await page.waitForSelector('.pk-card');
  await page.fill('#pb-q', 'Meenakshi');
  await click('#pb-results [data-add]');
  assert.equal(await page.textContent('#pb-count'), '(1)');
  await click('#pb-clear');
  assert.equal(await page.textContent('#pb-count'), '');
  await go('roots.html');
  await click('[data-view=plan][href]');
  await checkLayout();
  await page.fill('#r-district-name', 'Sivaganga');
  await click('#r-district-name + ul .combo-opt');
  await page.fill('#r-village', 'Kanadukathan');
  await click('#next-step');
  await click('#previous-step');
  assert.equal(await page.inputValue('#r-village'), 'Kanadukathan');
  await click('#next-step');
  await click('#roots-form [type=submit]');
  await page.waitForSelector('#roots-plan h2');
  assert.match(await page.textContent('#roots-plan h2'), /Kanadukathan/);
  await click('#roots-tab-2');
  assert.ok(await page.isVisible('#roots-day-2'));
  await click('.roots-actions > button:last-of-type');
  await page.waitForSelector('.roots-actions button:text("நகலெடுக்கப்பட்டது")');
  await click('.roots-actions button');
  assert.ok(await page.isVisible('#origin-step'));
  await go('table.html#s=new-janani-mess&n=3&g=12025550115&r=R-123');
  await page.waitForSelector('#tb-body .lw-warn');
  assert.equal(await page.locator('.tb-answer').count(), 0);
  await go('index.html#explore');
  await click('#mode-3d');
  await click('.chip3d.pin-count');
  await click('.pin-option');
  assert.equal(await page.locator('dialog[open]').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`Passed at ${width}px`);
}

(async () => {
  const browser = process.env.WEBKIT ? await webkit.launch() : await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const width of [320, 375, 768, 1440]) await exercise(browser, width);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
