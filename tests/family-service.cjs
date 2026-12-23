// Shared synthetic case across three independent browser sessions. No live writes.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
async function journey(browser,width,lang,kind) {
  const host={user_id:'provider',display_name:'Local host',approved:true,available:true,district:'madurai',languages:'Tamil',introduction:'Sample'};
  const model={hosts:[host],requests:[],families:[],tracking:{},offers:[],partners:{}};
  let service,submitted,report;
  const errors=[];
  const page=async role=>{
    const p=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
    p.setDefaultTimeout(7000);
    await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('dialog',d=>d.accept());
    await p.addInitScript(({role,lang})=>{
      localStorage.setItem('roots-lang',lang);
      if(role==='admin')sessionStorage.setItem('roots-team-session',JSON.stringify({access_token:'test.test.test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:role,email:'operator@example.invalid'}}));
    },{role,lang});
    await p.route('https://*.supabase.co/**',route=>{
      const req=route.request(),url=new URL(req.url()),method=url.pathname.split('/').at(-1);
      const ok=json=>route.fulfill({json});
      const r=model.requests[0];
      if(method==='token')return ok({access_token:'test.test.test',refresh_token:'test',expires_in:3600,token_type:'bearer',user:{email:role+'@example.invalid',id:role}});
      if(method==='family_intake'){
        submitted=req.postDataJSON();
        model.requests=[{id:'ticket',days:submitted.trip_days,district:'madurai',stage:'received',created_at:new Date().toISOString(),village:submitted.place_hint,question:'Family service · '+kind,traveller_id:'family',family:'family@example.invalid'}];
        service={service:kind,report:null};
        return ok('ticket');
      }
      if(method==='roots_hosts')return ok(host);
      if(method==='case_desk')return ok(role==='admin'?true:model.requests);
      if(method==='roots_requests')return ok(role==='provider'?[]:model.requests.map(({findings,...safe})=>safe));
      if(method==='market_workspace')return ok(model);
      if(method==='family_records')return ok({ticket:service});
      if(method==='case_action'){
        const {action_name,body,chosen}=req.postDataJSON();
        if(action_name==='assign'){
          assert.equal(role,'admin');
          assert.equal(r.stage,'received');
          assert.equal(chosen,host.user_id);
          Object.assign(r,{researcher:chosen,stage:'assigned'});
        }
        if(action_name==='start'){
          assert.equal(role,'provider');
          assert.equal(r.stage,'assigned');
          r.stage='research';
        }
        if(action_name==='submit'){r.stage='review';r.findings=JSON.parse(body).source;}
        if(action_name==='release'){
          report=JSON.parse(body);
          service.report=report;service.reviewed_at=new Date().toISOString();
          Object.assign(r,{stage:'released',host_id:host.user_id,reply:'Report ready'});
        }
        return ok(true);
      }
      return ok({});
    });
    await p.goto(site+(role==='admin'?'admin.html':role==='provider'?'nanbar.html':'roots.html')+'#live-requests');
    if(role!=='admin'){
      await p.fill('#account [type=email]',role+'@example.invalid');
      await p.fill('#account [type=password]','test-password');
      await p.locator('#account button[type=submit]').first().click();
      await p.waitForSelector('#account .row-between');
    }
    return p;
  };
  const fits=async p=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url()+' overflow');
    if(width===320 && browser.browserType().name()==='chromium'){
      const issues=await p.evaluate(async()=>(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes[0].target]));
      assert.deepEqual(issues,[]);
    }
  };
  const family=await page('family');
  await family.click('.research-links [data-view=research]');
  await family.click('[data-package='+kind+']');
  await family.waitForSelector('.service-intake[open]');
  const form=family.locator('#service-start form');
  assert.equal(await form.locator('button.chip:visible').count(),0);
  await form.locator('[name=kind]').selectOption(kind);
  assert.equal(await form.locator('[name=travel_month]').isVisible(),kind==='assisted');
  await form.locator('[name=region]').selectOption('madurai');
  await form.locator('[name=place_hint]').fill('Village A');
  await form.locator('[name=clues]').fill('A school by a tank');
  await form.locator('[name=goal]').fill('Verify the landmark');
  if(kind==='assisted'){
    await form.locator('[name=travel_month]').fill('2032-01');
    await form.locator('[name=trip_days]').selectOption('2');
  }
  await form.locator('button[type=submit]').click();
  assert.equal(submitted,undefined);
  await form.locator('input[type=checkbox]').check();
  await fits(family);
  await form.locator('[name=goal]').fill('   ab  ');
  await form.locator('button[type=submit]').click();
  assert.equal(submitted,undefined);
  assert(await form.locator('[name=goal]').evaluate(input=>input.validity.customError));
  await form.locator('[name=goal]').fill('Verify the landmark');
  await form.locator('button[type=submit]').click();
  await family.waitForSelector('.service-form [role=status] a');
  await family.click('#track-cases');
  await family.waitForSelector('[data-request]');
  await family.waitForURL('**/roots.html#request-data');
  assert.equal(submitted.consent,true);
  assert.equal(submitted.travel_month,kind==='assisted'?'2032-01-01':null);
  const admin=await page('admin');
  const ticket=admin.locator('[data-ticket="ticket"]');
  await ticket.locator('select').first().selectOption(host.user_id);
  await ticket.getByRole('button',{name:/Assign request|ஒப்படை/}).first().click();
  await ticket.locator('select').first().waitFor({state:'detached'});
  assert.equal(model.requests[0].stage,'assigned');
  const provider=await page('provider');
  await provider.getByRole('button',{name:/Start research|தகவல் சேகரிப்பைத் தொடங்கு/}).click();
  const notes=provider.locator('.service-form');
  for(const key of ['source','finding','uncertain'])await notes.locator('[name='+key+']').fill('Private notes '+key);
  await fits(provider);
  await notes.locator('button').click();
  await notes.waitFor({state:'detached'});
  assert.equal(model.requests[0].stage,'review');
  await admin.reload();
  const release=admin.locator('.service-form');
  await release.locator('select').selectOption('possible');
  for(const key of ['source','finding','uncertain','next'])await release.locator('[name='+key+']').fill('Reviewed '+key);
  for(const day of await release.locator('[name=day]').all())await day.fill('Visit a public landmark');
  await release.locator('input[type=checkbox]').check();
  await fits(admin);
  await release.locator('button').click();
  await admin.waitForSelector('.village-report');
  await family.evaluate(()=>document.dispatchEvent(new Event('roots:plan')));
  await family.waitForSelector('.village-report');
  assert.equal(report.journey.length,kind==='assisted'?2:0);
  assert.equal(await family.locator('.visit-flow').count(),kind==='assisted'?1:0);
  await fits(family);
  const [download]=await Promise.all([family.waitForEvent('download'),family.click('.village-report button')]);
  const text=require('node:fs').readFileSync(await download.path(),'utf8');
  assert.match(text,/Reviewed source/);
  assert.doesNotMatch(text,/Private notes/);
  assert.deepEqual(errors,[]);
  for(const p of [family,provider,admin])await p.close();
  console.log(width,lang,kind,'passed');
}
(async()=>{
 for(const engine of [chromium,webkit]){
  const b=await engine.launch();
  try{for(const args of [[320,'ta','assisted'],[375,'en','report'],[1280,'en','assisted']])await journey(b,...args);}
  finally{await b.close();}
 }
})();
