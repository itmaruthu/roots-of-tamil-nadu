// Opt-in only. Use three dedicated synthetic accounts and an isolated test district.
const { chromium }=require('playwright');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {emails,password,village}=JSON.parse(readFileSync(process.env.ROOTS_QA_ACCOUNTS,'utf8'));
assert(emails.length===3 && emails.every(e=>e.endsWith('@example.invalid')) && /^QA-[a-f0-9]+$/.test(village));
const adminFile=readFileSync(process.env.ROOTS_ADMIN_FILE,'utf8');
const base=require('./site.cjs');
(async()=>{
  const b=await chromium.launch();
  const errors=[];
  try {
    async function open(path,i,width) {
      const p=await b.newPage({viewport:{width,height:880},reducedMotion:'reduce'});
      p.setDefaultTimeout(17000);
      p.on('response',r=>{if(r.status()>=400)console.log('HTTP',i,r.status(),new URL(r.url()).pathname);});
      p.on('pageerror',e=>errors.push(e.message));
      if(i===1) await p.addInitScript(()=>localStorage.setItem('roots-lang','ta'));
      await p.goto(base+path);
      if(i===3) {
        await p.fill('.team-login input[type=email]',adminFile.match(/^Email: (.+)$/m)[1]);
        await p.fill('.team-login input[type=password]',adminFile.match(/^Password: (.+)$/m)[1]);
        await p.click('.team-login button');
        await p.waitForSelector('.team-tabs button');
        p.on('dialog',d=>d.accept());
        return p;
      }
      if(i!=null) {
        if (p.url().includes('roots.html')) await p.click('.research-links [data-view=track]');
        await p.fill('#account input[type=email]',emails[i]);
        await p.fill('#account input[type=password]',password);
        await p.click('#account button[type=submit]');
        await p.waitForSelector('#account .row-between');
      }
      await p.waitForFunction(()=>/Live updates connected|நேரடி இணைப்பு/.test(document.querySelector('#sync-state').innerText));
      return p;
    }
    const [dashboard,traveller,first,other,admin]=await Promise.all([
      open('dept.html',null,1440),open('roots.html?district=sivaganga&days=3&village='+village,0,375),
      open('nanbar.html',1,320),open('nanbar.html',2,768),open('admin-login.html',3,375)]);
    const expectMetric=(key,n)=>dashboard.waitForFunction(([key,n])=>document.querySelector('[data-metric='+key+']')?.innerText===String(n),[key,n]);
    const metric=async key=>Number(await dashboard.innerText('[data-metric='+key+']'));
    await dashboard.waitForSelector('[data-metric=hosts]');
    const pending=await metric('pending'),accepted=await metric('accepted');
    await admin.locator('.team-tabs button').nth(2).click();
    for(const address of emails.slice(1)){
      const host=admin.locator('.team-results article').filter({hasText:address});
      if(await host.getByText('Approve host').count())await host.getByText('Approve host').click();
      await host.getByText('Suspend access').waitFor();
    }
    await admin.locator('.team-tabs button').nth(1).click();
    const family=admin.locator('.team-results article').filter({hasText:emails[0]});
    await family.locator('textarea').fill('QA follow-up');
    await family.locator('input').check();
    await Promise.all([admin.waitForResponse(r=>r.url().endsWith('/rpc/team_decision')),family.getByText('Save follow-up').click()]);
    await admin.waitForFunction(()=>document.querySelector('#team-message').innerText.includes('Changes saved'));
    await admin.waitForFunction(()=>document.querySelector('.team-results input:checked'));
    await admin.locator('.team-tabs button').first().click();
    console.log('Host approvals and family follow-up passed');
    for(const p of [first,other]) {
      const heading=p.locator('.host-heading button');
      if(/Resume|தொடங்கு/.test(await heading.innerText())){
        await heading.click();
        await p.locator('.host-heading button').filter({hasText:/Pause|இடைநிறுத்து/}).waitFor();
      }
    }
    for(const [i,p] of [first,other].entries()) {
      await p.click('.host-editor summary');
      await p.fill('.host-fields [name=display_name]',i?'Test host':'சோதனை');
      await p.fill('.host-fields textarea','QA profile');
      await p.click('.host-fields button');
      await p.waitForSelector('.host-editor:not([open])');
    }
    console.log('Live subscriptions and profiles passed');
    await traveller.fill('#request-data textarea','Which street?');
    await traveller.click('#request-data button:text("Send to M2P Nexus")');
    const target=p=>p.locator('.request-list li').filter({hasText:village});
    const card=admin.locator('[data-ticket]').filter({hasText:village});
    await Promise.all([expectMetric('pending',pending+1),card.waitFor()]);
    assert((await card.innerText()).includes(emails[0]));
    assert(!(await dashboard.innerText('#request-data')).includes(village));
    assert.equal(await target(first).count(),0);
    await card.locator('select').selectOption({label:'Test host · '+emails[2]});
    await card.getByText('Assign request').click();
    const winner=other;
    await target(winner).getByText('Start research').click();
    assert.equal(await target(first).count(),0);
    assert(!(await target(winner).innerText()).includes(emails[0]));
    await target(winner).locator('textarea').fill('Private findings');
    await target(winner).getByText('Submit for admin review').click();
    await card.getByText('Private findings').waitFor();
    await target(traveller).getByText(/reviewing/).waitFor();
    assert(!(await target(traveller).innerText()).includes('Private findings'));
    await card.locator('textarea').fill('Reviewed reply');
    await card.getByText('Send response to family').click();
    await target(traveller).getByText('Reviewed reply').waitFor();
    assert(!(await target(traveller).innerText()).includes('Private findings'));
    await expectMetric('accepted',accepted+1);
    await expectMetric('pending',pending);
    await winner.locator('[data-tab=accepted]').filter({hasText:/1$/}).click();
    console.log('Assignment, research, private review and delivery passed.');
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
    await card.locator('summary').filter({hasText:/Completed/}).waitFor();
    await admin.click('#exit-team');
    await admin.waitForURL('**/admin-login.html');
    await Promise.all([first,other,traveller].map(p=>p.click('#account .row-between button')));
    await Promise.all([first,other,traveller].map(p=>p.waitForSelector('#account input[type=email]')));
  } finally {await b.close();}
})().catch(e=>{console.error(e.message.slice(0,430));process.exitCode=1;});
