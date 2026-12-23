// Run against a local release. Exercise each page template, including offline packs.
const {chromium,webkit}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base=require('./site.cjs');
const pages=fs.readdirSync('dist').filter(x=>x.endsWith('.html')).concat(
  'places/meenakshi-amman-temple.html','guides/madurai.html','packs/madurai.html');
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch();
    try{
      // Before fold.js loads, unrelated panels must not push the shortcuts down.
      const initial = await browser.newPage({javaScriptEnabled:false, viewport:{width:390,height:844}});
      await initial.goto(base);
      for(const id of ['domestic','first-visit','nearby','family']){
        assert(await initial.locator('#'+id).isHidden(),id);
      }
      await initial.goto(base+'#first-visit');
      assert(await initial.locator('#first-visit').isVisible());
      await initial.close();
      for(const [width,lang,theme] of [[320,'ta','dark'],[390,'en','light'],[820,'en','light'],[1024,'en','light']]){
        const p=await browser.newPage({viewport:{width,height:850},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block'});
        p.setDefaultTimeout(8000);
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        await p.addInitScript(l=>localStorage.setItem('roots-lang',l),lang);
        const fit=async file=>{
          await p.evaluate(()=>document.fonts.ready);
          const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
          assert(overflow<=1,file+' '+width+'px overflow by '+overflow);
        };
        for(const file of pages){
          const response=await p.goto(base+file);
          assert.equal(response.status(),200,file);
          if(file==='admin.html')await p.waitForURL('**/admin-login.html');
          await fit(file);
          if(file==='roots.html'){
            await p.click('.research-links a[href="#heritage-service"]');
            await p.waitForSelector('.nav a[aria-current="location"][href$="#heritage-service"]',{state:'attached'});
            assert.equal(await p.locator('.nav a[aria-current]').count(),1);
            await p.locator('.sample-report summary').first().click();
            await fit(file);
            await p.click('.research-links a[href="#village-finder"]');
            await p.waitForSelector('#village-finder[open]');
            await fit(file);
          }
          if(file==='districts.html'){
            await p.locator('#interest-count').filter({hasText:'All interests'}).waitFor();
            await p.click('.interest-picker summary');
            const box=p.locator('#dg-filter input').first();
            await box.uncheck();
            assert.match(await p.innerText('#interest-count'),/of/);
            await box.check();
            await fit(file);
          }
          if(['join.html','nanbar.html'].includes(file)){
            const intro=p.locator('.host-intro');
            assert.equal(await intro.evaluate(d=>d.open),width>860);
            await intro.locator('summary').click();
            await fit(file);
          }
          if(['packages.html','extend.html'].includes(file)){
            assert(await p.locator('.intro-photo').evaluate(img=>img.naturalWidth>0),file);
          }
          if(file==='404.html')assert(await p.locator('.lost-page').evaluate(e=>getComputedStyle(e).borderRadius!=='0px'));
        }
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,lang,theme,pages.length,'layouts passed');
        await p.close();
      }
    }finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
