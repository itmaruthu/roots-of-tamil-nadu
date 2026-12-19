// Opt-in smoke test. Never accept or change a request.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
const credentials=require('node:fs').readFileSync(process.env.ROOTS_HOST_FILE,'utf8');
const email=credentials.match(/^Email: (.+)$/m)[1];
assert(email.endsWith('@example.invalid'));
(async()=>{
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({viewport:{width:320,height:750}});
    p.setDefaultTimeout(10000);
    p.on('pageerror',e=>console.error(e.name));
    await p.goto(site+'nanbar.html#live-requests');
    await p.fill('#account input[type=email]',email);
    await p.fill('#account input[type=password]',credentials.match(/^Password: (.+)$/m)[1]);
    await p.locator('#account button[type=submit]').first().click();
    await p.waitForSelector('.inbox-tabs');
    await p.waitForSelector('.request-list li');
    assert.equal(await p.locator('.request-list li').count(),1);
    assert(await p.locator('.request-list .claim').count());
    await p.waitForFunction(()=>/Live updates connected/.test(document.querySelector('#sync-state').innerText));
    console.log('One pending request, acceptance enabled, realtime connected');
    for(const [path,width] of [['',320],['index.html',375],['roots.html',1366],['extend.html',1440],['nanbar.html',768]]){
      await p.setViewportSize({width,height:760});
      if(path) await p.goto(site+path);
      await p.click('.profile-menu summary');
      await p.locator('.profile-content strong').filter({hasText:'Test host'}).waitFor();
      assert((await p.innerText('.profile-content')).includes(email));
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
        [...document.querySelectorAll('.profile-content,.site-header .wrap > *')].every(el=>{
          const r=el.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth;
        })),path+' '+width);
      console.log('Header passed',path,width);
    }
    await p.click('.profile-content button');
    await p.waitForSelector('#account input[type=email]');
    await p.waitForSelector('.profile-menu',{state:'detached'});
    console.log('Header logout passed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e.message.split('\n').slice(0,3).join('\n'));process.exitCode=1;});
