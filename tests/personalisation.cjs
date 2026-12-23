const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
   for(const [width,lang] of [[320,'ta'],[390,'en'],[1280,'en']]){
    const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce',hasTouch:width<500,isMobile:width<500});
    const errors=[];
    page.setDefaultTimeout(6500);
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(lang=>localStorage.setItem('roots-lang',lang),lang);
    await page.addInitScript({path:require.resolve('axe-core/axe.min.js')});
    const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
    async function search(text,selector){
      await page.fill('#where',text);
      const link=page.locator('#matches '+selector).first();
      await link.waitFor();
      await fits();
      await link.click();
    }
    await page.route('**/data/discover.json', route => route.fulfill({status:503}), {times:1});
    await page.goto(site);
    const field = page.locator('#where');
    await field.fill('Madurai');
    await page.waitForSelector('#matches p');
    assert.equal(await page.locator('#matches a').count(), 1);
    await field.fill('zzzzzzzz');
    await page.waitForSelector('#matches a[href="aatruppadai.html"]');
    const violations = await page.evaluate(async () =>
      (await axe.run('#matches', {runOnly:['color-contrast']})).violations.map(v => v.id));
    assert.deepEqual(violations, []);
    await field.press('ArrowDown');
    assert(await page.locator('#matches a:first-of-type:focus').count());
    await page.keyboard.press('ArrowUp');
    assert(await page.locator('#where:focus').count());
    await field.press('Escape');
    assert.equal(await page.locator('#matches a').count(), 0);
    await search('மதுரையில் ௪ மணி நேரம்','a[href="#nearby"]');
    await page.waitForSelector('#near-form');
    assert.equal(await page.inputValue('#near-duration'),'240');
    assert.equal(await page.inputValue('#near-origin'),'madurai');
    await search('wheelchair in Chennai','a[href="#nearby"]');
    await page.waitForSelector('#access-note');
    assert.equal(await page.inputValue('#near-pace'),'gentle');
    assert.equal(await page.inputValue('#near-origin'),'chennai');
    await search('three hours in Chettinad','a[href="#nearby"]');
    assert.equal(await page.inputValue('#near-origin'),'');
    await page.fill('#where','weekend in Thanjavur');
    await page.waitForSelector('#matches a[href="guides/thanjavur.html"]');
    assert.equal(await page.locator('#matches [href="#domestic"]').count(),0);
    await search('cooking class in Madurai','a[href*="category=cooking"]');
    await page.waitForURL('**/experiences.html?*');
    await page.waitForFunction(()=>document.querySelector('#market-type')?.value==='cooking');
    assert.equal(await page.inputValue('#market-region'),'madurai');
    await page.goto(site);
    await search('my grandfather lived near Karaikudi','a[href="#family"]');
    await page.waitForSelector('#home-search');
    assert(!page.url().includes('Karaikudi'));
    await fits();
    for(const [target,who] of [['domestic','state'],['first-visit','abroad']]){
      await page.goto(site);
      await search((who==='abroad'?'first visit':'weekend')+' in Chennai with parents','a[href="#'+target+'"]');
      const form=page.locator('#'+target+' .trip-starter');
      await form.waitFor();
      assert.equal(await form.locator('[name=to]').inputValue(),'chennai');
      assert.equal(await form.locator('[name=pace]').inputValue(),'gentle');
      await form.locator('[name=people]').selectOption('3');
      await form.locator('[name=interest]').selectOption('culture');
      await fits();
      if(width===320&&engine===chromium){
       const issues=await page.evaluate(async selector=>(await axe.run(selector,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(i=>i.id),'#'+target);
       assert.deepEqual(issues,[]);
      }
      await form.locator('button').click();
      await page.waitForSelector('#ext-result:not([hidden])');
      await page.waitForSelector('[data-who='+who+'][aria-pressed=true]');
      for(const [key,val] of Object.entries({people:'3',interest:'culture',pace:'gentle',where:'chennai'}))
        assert.equal(await page.inputValue('#ext-'+key),val);
      await fits();
    }
    if(width<500){
      await page.click('.nav-menu > summary');
      await page.locator('.nav-fold summary').first().click();
      await page.click('.nav-fold a[href$="#nearby"]');
      await page.waitForSelector('#near-form');
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,lang,'journeys and search passed');
    await page.close();
   }
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
