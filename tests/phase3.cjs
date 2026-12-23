const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = require('./site.cjs');
async function scenario(browser, width) {
  const p = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce', hasTouch: width < 800, isMobile: width < 800 });
  p.setDefaultTimeout(6000);
  const errors = [];
  const snapshot = async name => {
    if (process.env.PREVIEW_DIR && [375, 1440].includes(width)) await p.screenshot({path: process.env.PREVIEW_DIR + '/' + name + '-' + width + '.png'});
  };
  p.on('pageerror', err => errors.push(err.message));
  await p.addInitScript(() => {
    window.SpeechRecognition = class extends EventTarget {
      start() {
        if (this.lang !== 'ta-IN') throw Error('Expected Tamil');
        if (window.deny) this.onerror({ error: 'not-allowed' });
        else this.onresult({ results: [[{ transcript: 'கடை பெயர் செல்வி சமையல். மாவட்டம் மதுரை. ஊர் வாடிப்பட்டி. சிறப்பு சைவ உணவு.' }]] });
        this.onend();
      }
    };
  });
  const fits = async selector => {
    const clipped = await p.locator(selector).evaluate(node => [...node.querySelectorAll('button,input,select,textarea,a,summary')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width && (r.x < -1 || r.right > document.documentElement.clientWidth+1);
    }).map(el => el.id || el.textContent));
    assert.deepEqual(clipped,[]);
  };
  await p.goto(base + 'aatruppadai.html');
  await p.click('#personalise summary');
  await p.selectOption('#guide-city','chennai');
  await p.fill('#guide-interest','temples and food');
  await p.check('#guide-easy');
  await fits('#guide-plan');
  await p.locator('#personalise').scrollIntoViewIfNeeded();
  await snapshot('guide');
  await p.click('#guide-plan button');
  const response = p.locator('#cc-log .cc-msg--bot').last();
  assert.match(await response.innerText(), /Chennai/);
  assert.equal(await response.locator('li').count(),4);
  await p.fill('#cc-input','மதுரையில் இரண்டு நாட்கள் கோயில்கள்');
  await p.press('#cc-input','Enter');
  await p.waitForSelector('#cc-log strong:text("Madurai")');
  await p.fill('#cc-input','make it slower');
  await p.press('#cc-input','Enter');
  await p.waitForSelector('#cc-log .cc-msg:last-child strong:text("Easy pace")');
  const count = await response.locator('li').count();
  await response.locator('a[href*="stops="]').click();
  await p.waitForSelector('#pb-chips [data-del]');
  assert.equal(await p.locator('#pb-chips [data-del]').count(),count);
  await p.goto(base + 'roots.html#village-finder');
  await p.fill('#village-clue','கானாடுகாத்தான்');
  await p.click('#village-search button');
  await p.waitForSelector('#village-results button');
  await fits('#village-finder');
  await snapshot('village');
  await p.click('#village-results button:has-text("Kanadukathan")');
  await p.waitForSelector('[data-screen=plan] #welcome-home .welcome-card');
  assert(await p.isHidden('#village-finder'));
  assert.equal(await p.locator('#village-finder').evaluate(el=>el.open),false);
  assert.equal(await p.inputValue('#r-district'),'sivaganga');
  assert.equal(await p.inputValue('#r-village'),'Kanadukathan');
  await p.click('#next-step');
  await p.click('#roots-form button[type=submit]');
  await p.waitForSelector('#roots-plan h2');
  await p.goto(base + 'join.html');
  await p.click('#host-voice summary');
  await p.click('#host-mic');
  await p.waitForSelector('#host-preview li');
  assert.equal(await p.inputValue('#j-place'),'');
  await fits('#host-voice');
  await snapshot('voice');
  await p.click('#host-apply');
  await p.waitForSelector('#host-feedback:not(:empty)');
  assert.equal(await p.inputValue('#j-place'),'செல்வி சமையல்');
  assert.equal(await p.inputValue('#j-town'),'வாடிப்பட்டி');
  assert.equal(await p.inputValue('#j-diet'),'Vegetarian');
  assert.equal(await p.isChecked('[name=consent]'),false);
  await p.evaluate(() => { window.deny = true; });
  await p.click('#host-mic');
  assert.match(await p.innerText('#host-feedback'),/microphone/);
  await p.click('#host-account');
  await p.waitForURL('**/nanbar.html?district=madurai#live-requests');
  await p.waitForSelector('#account input[type=email]');
  await p.goto(base + 'dept.html');
  await p.waitForSelector('#request-data strong');
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('Phase 3 passed', width);
}
(async () => {
  const browser = await chromium.launch();
  try { for (const width of [320, 375, 768, 1440]) await scenario(browser,width); }
  finally { await browser.close(); }
})().catch(e => {console.error(e);process.exitCode=1;});
