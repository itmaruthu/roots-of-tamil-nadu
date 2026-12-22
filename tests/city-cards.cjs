const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
(async()=>{
  for(const engine of [chromium,webkit]){
    const b=await engine.launch();
    try{
      for(const [width,lang] of [[320,'en'],[390,'ta'],[751,'en'],[1440,'en']]){
        const p=await b.newPage({viewport:{width,height:845},colorScheme:width===751?'dark':'light',reducedMotion:'reduce'});
        await p.addInitScript(lang=>localStorage.setItem('roots-lang',lang),lang);
        await p.goto(site+'index.html#beyond');
        const cards=p.locator('#beyond .city:not([hidden])');
        await cards.first().waitFor();
        assert.equal(await cards.count(),9);
        assert(await p.locator('#beyond .circuits').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
        for(const card of await cards.all()){
          const count=Number(await card.getAttribute('data-count'));
          assert.equal(await card.locator('.city-more li a').count(),count);
          await card.locator('.city-print img').evaluate(async img=>{img.loading='eager';await img.decode()});
          assert(await card.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
        }
        await p.locator('#beyond-trichy summary').click();
        assert(await p.locator('#beyond-trichy .city-kind').first().isVisible());
        await p.locator('#beyond-trichy summary').click();
        await p.locator('#beyond-trichy .city-print').click();
        await p.waitForSelector('#tiruchirappalli .district-print');
        await p.goto(site+'index.html?city=chennai#beyond');
        await p.waitForSelector('#beyond-madurai .city-print');
        assert.equal(await p.locator('#beyond-chennai').isVisible(),false);
        console.log(engine.name(),width,lang,'passed');
        await p.close();
      }
    } finally {await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
