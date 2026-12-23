const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
async function test(browser,width,lang){
 const at=new Date().toISOString(),ticket='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',code='00000000-0000-0000-0000-000000000001';
 const request={id:ticket,stage:'released',village:'Sample',district:'madurai',days:1,question:'Family service · Confidential clue',reply:'Reviewed',host_id:'provider',created_at:at};
 const report={outcome:'possible',finding:'Public school',uncertain:'Meaning unknown',source:'Reviewed evidence',next:'Compare spellings',journey:[]};
 const errors=[];
 let invite,joined=false,notes=[];
 async function open(role){
  const owner=role==='owner';
  const p=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  await p.addInitScript(lang=>localStorage.setItem('roots-lang',lang),lang);
  await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
  await p.route('https://*.supabase.co/**',route=>{
    const req=route.request(),method=new URL(req.url()).pathname.split('/').at(-1);
    const ok=json=>route.fulfill({json});
    if(method==='token')return ok({access_token:'test.test.test',refresh_token:'test',expires_in:3600,token_type:'bearer',user:{id:role,email:role+'@example.invalid'}});
    if(method==='roots_requests')return ok(owner?[request]:[]);
    if(method==='family_records')return ok({[ticket]:{service:'report',indicative_inr:12500,milestones:Array(5).fill(at),report,reviewed_at:at}});
    if(method==='family_room'){
      const {operation,room_id,entry}=req.postDataJSON();
      if(operation==='list')return ok(joined?[{id:ticket}]:[]);
      if(operation==='join'){joined=room_id===code;return ok(joined?ticket:false);}
      if(!owner&&!joined)return ok(false);
      if(operation==='invite'){invite={id:code,email:entry,expires:new Date(Date.now()+86400000).toISOString()};return ok(code);}
      if(operation==='read')return ok({owner,members:invite?[{...invite,accepted:joined}]:[],notes:notes.map(n=>({...n,mine:n.byOwner===owner}))});
      if(operation==='write')notes.push({body:entry,id:String(notes.length),byOwner:owner,at});
      if(operation==='remove'){joined=false;invite=null;notes=notes.filter(n=>n.byOwner);}
      return ok(true);
    }
    return ok({});
  });
  // Make package selection race the lazy account bundle on a slow connection.
  let resume;
  const loading=new Promise(resolve=>{resume=resolve;});
  if(owner && width===320)await p.route('**/requests.js',async route=>{
    await loading;
    await route.fallback();
  });
  await p.goto(site+'roots.html#heritage-service',{waitUntil:'domcontentloaded'});
  if(owner && width===390){
    await p.click('.find-village');
    await p.fill('#village-clue','Kanadukathan');
    await p.click('#village-search button');
    await p.click('.pin-option:has-text("Kanadukathan")');
    await p.click('.match-next a');
  }
  assert.equal(await p.locator('.sample-report').count(),2);
  await p.locator('.sample-report summary').first().click();
  assert.deepEqual((await p.locator('.package-price').allTextContents()).slice(-2),['₹12,500','₹17,500']);
  await p.click('[data-package=assisted]');
  assert.match(await p.innerText('#service-choice'), /₹17,500/);
  resume();
  await p.fill('#account [type=email]',role+'@example.invalid');
  await p.fill('#account [type=password]','test-password');
  await p.locator('#account button[type=submit]').first().click();
  await p.waitForSelector('.service-intake[open]');
  assert(await p.isHidden('#service-choice'));
  assert.deepEqual((await p.locator('.service-intake [name=kind] option').allTextContents()).map(label=>label.split('₹').pop()),['12,500','17,500']);
  assert.equal(await p.inputValue('.service-intake [name=kind]'),'assisted');
  if(owner && width===390){
    await p.click('.service-intake button.chip:visible');
    assert.equal(await p.inputValue('.service-intake [name=region]'),'sivaganga');
    assert.match(await p.inputValue('.service-intake [name=place_hint]'),/Kanadukathan/i);
    assert.equal(await p.inputValue('.service-intake [name=clues]'),'');
    assert.equal(await p.isChecked('.service-intake [name=consent]'),false);
  }
  await p.click('#track-cases');
  await p.waitForSelector('#tracking-content');
  return p;
 }
 const owner=await open('owner');
 await owner.locator('[data-request] .heritage-panel summary').first().click();
 assert.equal(await owner.locator('.milestone-list li').count(),5);
 await owner.click('.family-room summary');
 await owner.fill('.family-room [type=email]','relative@example.invalid');
 await owner.locator('.family-room form').first().locator('button').click();
 await owner.waitForSelector('.family-room [readonly]');
 const member=await open('member');
 await member.click('.join-room > summary');
 await member.fill('.join-room input',code);
 await member.click('.join-room button[type=submit]');
 await member.click('.family-room summary');
 await member.fill('.family-room textarea','The jasmine stalls <script>test</script>');
 await member.click('.family-room form button');
 await member.waitForSelector('.room-entry');
 assert.doesNotMatch(await member.innerText('body'),/Reviewed evidence|Confidential clue/);
 await owner.locator('.family-room .memory-actions button').first().click();
 await owner.waitForSelector('.family-room [type=checkbox]');
 const download=async()=>{
   const [file]=await Promise.all([owner.waitForEvent('download'),owner.locator('.family-room button').last().click()]);
   return require('node:fs').readFileSync(await file.path(),'utf8');
 };
 assert.doesNotMatch(await download(),/jasmine stalls/);
 await owner.check('.family-room [type=checkbox]');
 const html=await download();
 assert.match(html,/Reviewed evidence/);
 assert.match(html,/jasmine stalls &lt;script&gt;/);
 assert.doesNotMatch(html,/Confidential clue|@example|<script>/);
 for(const p of [member,owner]){
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const issues=await p.evaluate(async()=>(await axe.run('.family-room',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')+n.failureSummary)));
  assert.deepEqual(issues,[]);
 }
 await owner.locator('.family-room .room-entry button').first().click();
 await owner.waitForSelector('.room-entry',{state:'detached'});
 await member.locator('.family-room .memory-actions button').first().click();
 await member.waitForSelector('.room-entry',{state:'detached'});
 assert.deepEqual(errors,[]);
 await member.close();await owner.close();
 console.log(width,lang,'collaboration and book passed');
}
(async()=>{for(const engine of [chromium,webkit]){
 const b=await engine.launch();
 try{for(const [w,l] of [[320,'ta'],[390,'en'],[1280,'en']])await test(b,w,l);}
 finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
