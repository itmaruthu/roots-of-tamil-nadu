// Local, read-only regression checks for all district covers, links and listing filters.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const {districts}=require('../src/data/districts.json');
const site=require('./site.cjs');
(async()=>{
  assert.equal(districts.length,38);
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try {
      for(const width of [320,390,900,1440]){
        const page=await browser.newPage({viewport:{width,height:850},colorScheme:[320,900].includes(width)?'dark':'light',reducedMotion:'reduce'});
        page.setDefaultTimeout(8000);
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.goto(site+'districts.html#virudhunagar');
        await page.waitForSelector('#virudhunagar .district-print');
        const visible=page.locator('.dg:not([hidden])');
        const next=page.locator('#district-next');
        const images=new Set();
        for(const d of districts){
          await next.click();
          await page.waitForSelector('#'+d.id+' .district-print');
          assert.equal(await visible.count(),1);
          assert.equal(await page.inputValue('#dg-pick'),d.id);
          assert.equal(await visible.locator('h2 span').textContent(),d.ta);
          assert.equal(await visible.locator('.district-notes dd').count(),3);
          const picture=await visible.locator('img').first().evaluate(async img=>{
            await img.decode();
            return img.currentSrc;
          });
          images.add(picture);
          assert(picture.endsWith('/'+d.id+'.svg'));
          assert(await visible.locator('.dg-cat li a').count());
          assert(await visible.locator('a[href="roots.html?district='+d.id+'"]').count());
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),d.id+' '+width);
          assert(await next.evaluate(a=>a.getBoundingClientRect().top>=document.querySelector('.site-header').getBoundingClientRect().bottom-1),d.id+' selector hidden');
        }
        assert.equal(images.size,38);
        const more=visible.locator('.dg-cat details').first();
        await more.locator('summary').click();
        await more.locator('li a').first().waitFor();
        await more.locator('summary').click();
        await page.click('#district-prev');
        await page.waitForSelector('#viluppuram .district-print');
        await page.goBack();
        await page.waitForSelector('#virudhunagar .district-print');
        const search=page.locator('#dg-search');
        for(const [query,id] of [['Trichy','tiruchirappalli'],['மதுரை','madurai'],['Ooty','nilgiris']]){
          await search.fill(query);
          await search.press('Enter');
          await page.waitForSelector('#'+id+' .district-print');
        }
        await search.fill('no-such-district');
        await page.waitForSelector('#dg-empty');
        await search.clear();
        await page.click('.interest-picker summary');
        const boxes=page.locator('#dg-filter input');
        for(const box of await boxes.all())await box.uncheck();
        await page.waitForSelector('#dg-none');
        await page.click('#dg-none button');
        await page.waitForSelector('.dg:not([hidden]) .dg-cat');
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'all 38 districts passed');
        await page.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
