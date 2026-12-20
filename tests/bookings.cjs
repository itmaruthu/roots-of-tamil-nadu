const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
async function flow(browser,width){
 const visit_at=new Date(Date.now()+172800000).toISOString();
 const ticket={id:'ticket',district:'madurai',stage:'released',created_at:new Date().toISOString(),days:1,question:'Visit',traveller_id:'family',family:'family@example.invalid',researcher:'partner',host_id:'partner',reply:'Ready',roots_visits:{state:'confirmed',visit_at,revision:1}};
 const model={requests:[ticket],tracking:{ticket:{visit_state:'confirmed'}},families:[],partners:{},offers:[],hosts:[{user_id:'partner',scope:'ticket',approved:true,available:true,district:'madurai',email:'host@example.invalid'}]};
 let booking={expected:125000},quote;
 const errors=[],gateway=[];
 async function open(role){
  const p=await browser.newPage({viewport:{width,height:800},reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  const admin=role==='admin';
  if(admin)await p.addInitScript(()=>sessionStorage.setItem('roots-team-session',JSON.stringify({access_token:'test.test.test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'operator',email:'operator@example.invalid'}})));
  await p.route('https://*.supabase.co/**',route=>{
   const req=route.request(),method=new URL(req.url()).pathname.split('/').at(-1);
   const ok=json=>route.fulfill({json});
   if(method==='token')return ok({access_token:'test.test.test',refresh_token:'test',expires_in:3600,token_type:'bearer',user:{email:role+'@example.invalid',id:role}});
   if(method==='market_workspace')return ok(model);
   if(method==='roots_requests')return ok([ticket]);
   if(method==='case_desk')return ok(true);
   if(method==='booking_read')return ok({ticket:admin?booking:{...booking,fee:null,rate_bps:null,earned:null}});
   if(method==='booking_quote'){
    quote=req.postDataJSON();
    booking={id:'sample',visit_at,amount:quote.total_paise,state:'quoted',fee:15625,rate_bps:1250,earned:0};
    return ok(true);
   }
   if(method==='booking-payment'){
    const {action}=req.postDataJSON();
    gateway.push(action);
    if(action==='checkout')return route.fulfill({status:503,json:{}});
    if(action==='sync')Object.assign(booking,{state:'paid',paid_at:new Date().toISOString(),payment_id:'pay_fixture'});
    if(action==='refund')Object.assign(booking,{state:'refunded',refunded_at:new Date().toISOString(),refund_id:'rfnd_fixture'});
    return ok({state:booking.state});
   }
   return ok({});
  });
  await p.goto(site+(admin?'admin.html':'roots.html#live-requests'));
  if(!admin){
   await p.fill('#account [type=email]','family@example.invalid');
   await p.fill('#account [type=password]','test-password');
   await p.locator('#account button[type=submit]').first().click();
  }
  return p;
 }
 const admin=await open('admin');
 await admin.locator('.booking-admin summary').last().click();
 const form=admin.locator('.booking-panel');
 assert.ok(await form.locator('input').first().evaluate(i=>i.readOnly));
 await form.locator('input').last().fill('12.5');
 assert.match(await form.locator('output').innerText(),/156.25/);
 await form.locator('button').click();
 await admin.waitForSelector('[data-booking=quoted]');
 assert.deepEqual(quote,{ticket_id:'ticket',total_paise:125000,commission_bps:1250});
 const tab=admin.locator('.team-tabs button').last();
 await tab.click();
 await admin.locator('.commerce [data-booking=quoted]').waitFor();
 const source=admin.locator('.team-filters select').first();
 const status=admin.locator('.team-filters select').last();
 await source.selectOption('sample');
 const grid=admin.locator('.commerce-grid strong');
 assert.equal(await grid.first().innerText(),'₹11,450.00');
 assert.equal(await grid.nth(4).innerText(),'₹636.25');
 assert.ok(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(width===320){
   const violations=await admin.evaluate(async()=>(await axe.run('.commerce',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(x=>x.id));
   assert.deepEqual(violations,[]);
 }
 await status.selectOption('refunds');
 assert.equal(await admin.locator('.commerce article').count(),2);
 await admin.getByRole('button',{name:'Simulate refund',exact:true}).click();
 await admin.getByRole('button',{name:'Simulate confirmation'}).first().click();
 assert.equal(await grid.nth(2).innerText(),'₹2,400.00');
 await status.selectOption('refunded');
 assert.equal(await grid.nth(1).innerText(),'₹3,000.00');
 await admin.locator('.team-filters input').fill('DEMO-RF-SAMPLE-1');
 assert.equal(await admin.locator('.commerce article').count(),1);
 await source.selectOption('ledger');
 assert.deepEqual(gateway,[]);
 await admin.getByRole('button',{name:'Open request'}).click();
 await admin.locator('[data-ticket]').waitFor();
 const buyer=await open('family');
 await buyer.locator('[data-booking=quoted] button').first().click();
 await buyer.locator('.booking-panel [role=status]').filter({hasText:'awaits configuration'}).waitFor();
 booking.state='checkout';
 const customer=await open('family');
 await customer.locator('[data-booking=checkout] button').last().click();
 await customer.waitForSelector('[data-booking=paid]');
 async function download(p,pattern){
  const [file]=await Promise.all([p.waitForEvent('download'),p.locator('.booking-panel .chip').last().click()]);
  assert.match(require('node:fs').readFileSync(await file.path(),'utf8'),pattern);
 }
 await download(customer,/pay_fixture/);
 booking.state='refund_due';
 await admin.reload();
 await tab.click();
 await admin.locator('[data-booking=refund_due] button.btn').last().click();
 await admin.waitForSelector('[data-booking=refunded]');
 await download(admin,/rfnd_fixture/);
 for(const p of [admin,customer,buyer]){
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.close();
 }
 assert.deepEqual(errors,[]);
 console.log(width,'quote, payment, invoice, refund and credit passed');
}
(async()=>{for(const engine of [chromium,webkit]){
 const browser=await engine.launch();
 try{for(const w of [320,1280])await flow(browser,w);}finally{await browser.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
