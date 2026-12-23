// Exercise unknown-village research without a live family, email or case.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const site = require('./site.cjs');

async function check(browser, width, lang) {
  const page = await browser.newPage({viewport:{width,height:840}, reducedMotion:'reduce', serviceWorkers:'block'});
  page.setDefaultTimeout(6000);
  const errors = [], calls = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(value => localStorage.setItem('roots-lang',value),lang);
  await page.addInitScript({path:require.resolve('axe-core/axe.min.js')});
  await page.route('https://*.supabase.co/**', route => {
    const request = route.request();
    const method = new URL(request.url()).pathname.split('/').pop();
    calls.push(method);
    const json = method === 'token' ? {
      access_token:'test.test.test', refresh_token:'test', expires_in:3600,
      user:{id:'family',email:'family@example.invalid'}
    } : [];
    return route.fulfill({json});
  });
  const view = async name => {
    await page.waitForSelector('.research-links [data-view="'+name+'"][aria-current]');
    assert.equal(await page.locator('[data-screen]:visible').count(),1);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
    assert(!page.url().includes('Karaikudi'));
    assert(!page.url().includes('pond'));
  };
  await page.goto(site+'roots.html');
  await view('discover');
  await page.click('#limited-clues summary');
  await page.fill('#area-search input','zqxvnotaplace');
  await page.click('#area-search button');
  await page.waitForSelector('#area-results p');
  assert.equal(await page.locator('#area-results button').count(),0);
  await page.fill('#area-search input',lang==='ta'?'காரைக்குடி':'Karaikudi');
  await page.click('#area-search button');
  await page.click('#area-results button');
  assert.equal(await page.inputValue('#village-area'),'sivaganga');
  await page.fill('#clue-note','The school beside the pond');
  await page.click('#use-area');
  await view('research');
  await page.click('[data-package=report]');
  await page.fill('#account [type=email]','family@example.invalid');
  await page.fill('#account [type=password]','test-password');
  await page.click('#account button[type=submit]');
  const form = page.locator('.service-intake form');
  await form.waitFor();
  assert.equal(await form.locator('[name=clues]').inputValue(),'');
  await form.locator('button.chip').first().click();
  await form.locator('button.chip').last().click();
  assert.equal(await form.locator('[name=region]').inputValue(),'sivaganga');
  assert.equal(await form.locator('[name=clues]').inputValue(),'The school beside the pond');
  assert(!(await form.locator('[name=consent]').isChecked()));
  assert(!(await form.locator('[name=travel_month]').isVisible()));
  const violations = await page.evaluate(async () => (await axe.run('#research-enquiry',{
    runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}
  })).violations.map(issue=>issue.id));
  assert.deepEqual(violations,[]);
  await page.click('#track-cases');
  await view('track');
  await page.goBack();
  await view('research');
  assert.equal(await form.locator('[name=clues]').inputValue(),'The school beside the pond');
  await page.click('.research-links [data-view=plan]');
  await view('plan');
  await page.click('.research-links [data-view=discover]');
  await view('discover');
  // A family can skip the village name entirely and use a town instead.
  await page.goto(site+'roots.html#family-story');
  await page.click('#paati-next');
  await page.fill('#memory-1','Karaikudi');
  await page.click('#paati-next');
  await page.fill('#memory-2','The temple by a pond');
  await page.click('#use-memory');
  await page.waitForURL('**/roots.html#limited-clues');
  await page.waitForSelector('#area-results button');
  // Fragment navigation preserves unsent notes. Only copy into an empty note.
  assert.equal(await page.inputValue('#clue-note'),'The school beside the pond');
  await page.fill('#clue-note','');
  await page.click('#limited-clues a[href="#family-story"]');
  await page.click('#paati-next');
  await page.click('#paati-next');
  await page.click('#use-memory');
  await page.waitForURL('**/roots.html#limited-clues');
  assert.equal(await page.inputValue('#clue-note'),'The temple by a pond');
  await view('discover');
  assert(!calls.includes('family_intake'));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(browser.browserType().name(),width,lang,'four views and limited clues passed');
}
(async () => {
  for (const engine of [chromium,webkit]) {
    const browser = await engine.launch();
    try {
      for (const [width,lang] of [[320,'ta'],[390,'en'],[820,'en'],[1366,'en']]) await check(browser,width,lang);
    } finally { await browser.close(); }
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
