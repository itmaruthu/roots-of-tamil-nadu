const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const base = require('./site.cjs').slice(0,-1);
const file = '.preview/Roots-offline.html';
const slides = [];

async function rehearse(browser, width) {
  const page = await browser.newPage({viewport:{width,height:900}, isMobile:width<600});
  page.setDefaultTimeout(11000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => {
    const req = r.request();
    if (req.method() !== 'GET' || req.url().includes('supabase.co')) errors.push(req.url());
    return new URL(req.url()).origin === new URL(base).origin ? r.fallback() : r.abort();
  });
  await page.goto(base + '/?pitch=1');
  for (let i=1; i<=9; i++) {
    await page.waitForURL(url => url.searchParams.get('pitch') === String(i));
    await page.waitForSelector('.pitch[data-ready]');
    await page.waitForTimeout(450);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (i===2) assert.match(await page.innerText('#village-results'), /Kanadukathan/);
    if (i===4) assert.equal(await page.locator('#cc-log li').count(), 4);
    if (i===5) assert.match(await page.innerText('#host-preview'), /செல்வி/);
    if (i===6 || i===7) {
      await page.click('#demo-action');
      assert.match(await page.innerText('#request-data'), i===6 ? /Requested/ : /Accepted/);
    }
    if (i===8) assert.match(await page.innerText('#request-data'), /1 accepted/);
    if (i===9) {
      assert(await page.locator('#living-card[data-ready] .family-print').isVisible());
      assert.equal(await page.locator('#family-book').count(),0);
      await page.waitForTimeout(550);
    }
    if (width===1440) {
      const shot = await page.screenshot({type:'jpeg',quality:87,clip:{x:0,y:0,width,height:Math.floor((await page.locator('.pitch').boundingBox()).y)}});
      fs.writeFileSync('.preview/step'+i+'.jpg', shot);
      const label = await page.innerText('.pitch-n') + ' · ' + await page.innerText('.pitch-say b');
      const cue = await page.innerText('.pitch-say span');
      slides.push({label,cue,image:shot.toString('base64')});
    }
    console.log(width, i);
    if (i===3) {
      await page.click('.pitch-btn:not(.pitch-btn--next)');
      await page.waitForURL('**/roots.html?pitch=2');
      await page.waitForSelector('.pitch[data-ready]');
      await page.keyboard.press('ArrowRight');
      await page.waitForURL(url => url.searchParams.get('pitch') === '3');
      await page.waitForSelector('.pitch[data-ready]');
    }
    await page.click('.pitch-btn--next');
  }
  await page.waitForURL('**/?pitch=1');
  await page.click('.pitch-btn--x');
  await page.waitForURL(base+'/');
  assert.deepEqual(errors, []);
  await page.close();
}

async function run() {
  fs.mkdirSync('.preview',{recursive:true});
  const browser = await chromium.launch();
  try {
    for (const width of [1440,320,375]) await rehearse(browser,width);
    const html = fs.readFileSync('tests/deck.html','utf8').replace('/*slides*/', () => JSON.stringify(slides).replaceAll('<','\\u003c'));
    fs.writeFileSync(file,html);
    const page = await browser.newPage({offline:true});
    await page.goto(pathToFileURL(file).href);
    for (const slide of slides) {
      assert.equal(await page.innerText('strong'),slide.label);
      await page.evaluate(() => document.querySelector('img').decode());
      await page.keyboard.press('ArrowRight');
    }
    assert.equal(await page.innerText('strong'),slides[0].label);
    console.log('Offline replay passed',file);
  } finally { await browser.close(); }
}
run().catch(e => {console.error(e);process.exitCode=1;});
