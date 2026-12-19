// Opt-in only. Use three dedicated synthetic accounts and an isolated test district.
const { chromium }=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {emails,password,village}=JSON.parse(readFileSync(process.env.ROOTS_QA_ACCOUNTS,'utf8'));
assert(emails.length===3 && emails.every(e=>e.endsWith('@example.invalid')) && /^QA-[a-f0-9]+$/.test(village));
const base=require('./site.cjs');
(async()=>{
  const b=await chromium.launch();
  const errors=[];
  try {
    async function open(path,i,width) {
      const p=await b.newPage({viewport:{width,height:880},reducedMotion:'reduce'});
      p.setDefaultTimeout(10000);
      p.on('pageerror',e=>errors.push(e.message));
      if(i===1) await p.addInitScript(()=>localStorage.setItem('roots-lang','ta'));
      await p.goto(base+path);
      if(i!=null) {
        await p.fill('#account input[type=email]',emails[i]);
        await p.fill('#account input[type=password]',password);
        await p.click('#account button[type=submit]');
        await p.waitForSelector('#account .row-between');
      }
      await p.waitForFunction(()=>/Live updates connected|நேரடி இணைப்பு/.test(document.querySelector('#sync-state').innerText));
      return p;
    }
    const [dashboard,traveller,first,other]=await Promise.all([
      open('dept.html',null,1440),open('roots.html?district=madurai&days=3&village='+village,0,375),
      open('nanbar.html',1,320),open('nanbar.html',2,768)]);
    const expectMetric=(key,n)=>dashboard.waitForFunction(([key,n])=>document.querySelector('[data-metric='+key+']')?.innerText===String(n),[key,n]);
    await expectMetric('hosts',2);
    await first.click('.host-heading button');
    await expectMetric('hosts',1);
    await first.click('.host-heading button');
    await expectMetric('hosts',2);
    for(const [i,p] of [first,other].entries()) {
      await p.click('.host-editor summary');
      await p.fill('.host-fields [name=display_name]',i?'Test host':'சோதனை');
      await p.fill('.host-fields textarea','QA profile');
      await p.click('.host-fields button');
      await p.waitForSelector('.host-editor:not([open])');
    }
    console.log('Live subscriptions, host pause, resume and profiles passed');
    await traveller.click('#request-data button:text("Send to district hosts")');
    const target=p=>p!==traveller?p.locator(".request-list li"):p.locator('.request-list li').filter({hasText:village});
    await Promise.all([expectMetric('pending',1),... [first,other].map(p=>target(p).locator('summary').click())]);
    assert(!(await dashboard.innerText('#request-data')).includes(village));
    for (const [i,p] of [first,other,traveller,dashboard].entries()) {
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.PREVIEW_DIR) {
        await p.locator('#live-requests').evaluate(e=>e.scrollIntoView());
        await p.screenshot({path:process.env.PREVIEW_DIR+'/desk'+i+'.png'});
      }
    }
    for(const p of [first,other]) assert(!(await target(p).innerText()).includes(village));
    // Hold both browser claim requests until both have been sent.
    let release;
    const gate=new Promise(r=>{release=r;});
    let count=0;
    for(const p of [first,other]) await p.route('**/rest/v1/rpc/claim_visit',async r=>{
      if(r.request().method()==='POST') {
        if(++count===2) release();
        await gate;
      }
      await r.continue();
    });
    const timer=setTimeout(release,6000);
    await Promise.all([first,other].map(p=>target(p).locator('.claim button').click()));
    await gate;
    clearTimeout(timer);
    assert.equal(count,2);
    await Promise.all([expectMetric('accepted',1),expectMetric('pending',0),target(traveller).locator('.host-preview').waitFor()]);
    assert.match(await target(traveller).innerText(),/QA profile/);
    // The host performs a second, masked queue read after the participant query.
    await Promise.any([first,other].map(p=>p.locator('[data-tab=accepted]').filter({hasText:/1$/}).waitFor()));
    const claims=await Promise.all([first,other].map(p=>p.locator('[data-tab=accepted]').innerText()));
    assert.equal(claims.filter(c=>c.endsWith('1')).length,1);
    assert.deepEqual(errors,[]);
    console.log('Concurrent claim passed. One winner, matched traveller profile and district totals updated.');
    const winner=[first,other][claims.findIndex(c=>c.endsWith('1'))];
    await winner.click('[data-tab=accepted]');
    const controls=p=>target(p).locator('.visit-flow');
    async function propose(offset){
      const at=new Date(Date.now()+19800000+offset).toISOString().slice(0,16);
      await controls(winner).locator('input').fill(at);
      await controls(winner).locator('details button').first().click();
      await traveller.waitForSelector('[data-visit=proposed]');
    }
    await propose(3600000);
    await controls(traveller).getByText('Request another time').click();
    await winner.waitForSelector('[data-visit=change]');
    await propose(80000);
    await controls(traveller).getByText('Confirm time').click();
    await expectMetric('scheduled',1);
    console.log('Time proposed, revised and confirmed.');
    await controls(winner).locator(':scope > button').first().click({timeout:125000});
    await traveller.waitForSelector('[data-visit=visited]');
    await controls(traveller).locator('input').fill('1200');
    await controls(traveller).getByText('Confirm completed visit').click();
    await Promise.all([expectMetric('completed',1),expectMetric('scheduled',0),expectMetric('reports',0),winner.waitForSelector('[data-visit=completed]')]);
    assert.equal(await dashboard.innerText('[data-metric=spend]'),'—');
    await target(traveller).locator('.visit-safety summary').click();
    await target(traveller).locator('.visit-safety button').click();
    await target(traveller).getByText('Saved for manual review.').waitFor();
    for(const p of [winner,traveller,dashboard])assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log('Two-party completion and local spending passed.');
    await Promise.all([first,other,traveller].map(p=>p.click('#account .row-between button')));
    await Promise.all([first,other,traveller].map(p=>p.waitForSelector('#account input[type=email]')));
  } finally {await b.close();}
})().catch(e=>{console.error(e.message.slice(0,430));process.exitCode=1;});
