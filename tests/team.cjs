// Opt-in checks. These accounts are supplied locally. No live decisions are made.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const base=require('./site.cjs');
(async()=>{
  const b=await chromium.launch();
  try {
    const p=await b.newPage({viewport:{width:320,height:760}});
    const errors=[];
    await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
    p.on('pageerror',error=>errors.push(error.name));
    p.setDefaultTimeout(12000);
    const login=async file=>{
      const account=readFileSync(file,'utf8');
      await p.fill('.team-login [type=email]',account.match(/^Email: (.+)$/m)[1]);
      await p.fill('.team-login [type=password]',account.match(/^Password: (.+)$/m)[1]);
      await p.click('.team-login button');
    };
    await p.goto(base+'admin.html');
    await p.waitForURL('**/admin-login.html');
    await login(process.env.ROOTS_HOST_FILE);
    await p.waitForFunction(()=>document.querySelector('#team-message').textContent.includes('Only designated'));
    assert.equal(await p.locator('[data-ticket]').count(),0);
    await login(process.env.ROOTS_ADMIN_FILE);
    await p.waitForURL('**/admin.html');
    await p.waitForSelector('[data-ticket]');
    assert(await p.evaluate(()=>!localStorage.getItem('roots-team-session')));
    for(const width of [320,390,768,1440]){
      await p.setViewportSize({width,height:820});
      for(const item of await p.locator('.team-tabs button').all()){
        await item.click();
        if(width===320){
          const issues=await p.evaluate(async()=>(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes[0].target]));
          assert.deepEqual(issues,[]);
        }
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      }
      console.log('Team sections passed',width);
    }
    await p.click('#lang-btn');
    await p.waitForSelector('[data-ticket]');
    assert(await p.evaluate(()=>document.documentElement.dataset.lang==='ta'));
    await p.click('#exit-team');
    await p.waitForURL('**/admin-login.html');
    await p.goto(base+'roots.html?admin=1#live-requests');
    await p.waitForURL('**/admin-login.html');
    assert.deepEqual(errors,[]);
    console.log('Role denial, operator login, Tamil, sign-out and legacy redirect passed');
  }finally{await b.close();}
})().catch(e=>{console.error(e.message.slice(0,280));process.exitCode=1;});
