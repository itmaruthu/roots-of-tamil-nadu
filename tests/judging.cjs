const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const a=await chromium.launch(), b=await webkit.launch();
  try {
    const errors=[];
    const pages=await Promise.all([a,b].map(async(browser,i)=>{
      const p=await browser.newPage({viewport:{width:i?320:1360,height:850},isMobile:!!i,hasTouch:!!i});
      p.setDefaultTimeout(15000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(r.url().includes('/rest/v1/')&&r.method()!=='GET')errors.push('Unexpected write');});
      if(i)await p.addInitScript(()=>localStorage.setItem('roots-lang','ta'));
      const file=require('node:url').pathToFileURL('.preview/Ooru-Nanbar-Live.html').href;
      await p.goto(i && process.env.PORTABLE ? file+'#ta' : require('./site.cjs')+'nanbar.html?judge=1#live-requests');
      return p;
    }));
    const [traveller,host]=pages;
    await traveller.click('#room-create');
    await host.fill('#request-data input',await traveller.innerText('#room-code'));
    await host.tap('#request-data form button');
    for(const [i,actor] of [0,1,1,0,1,0].entries()){
      if(actor)await host.tap('#room-next');else await traveller.click('#room-next');
      for(const p of pages){
        await p.waitForSelector('[data-stage="'+(i+1)+'"]');
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      }
      console.log('Synced stage',i+1);
    }
    assert.deepEqual(errors,[]);
  }finally{await a.close();await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
