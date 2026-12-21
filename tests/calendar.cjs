// Synthetic marketplace, no persistent customers, listings or payments.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
async function run(browser,width,lang){
 const item={id:'lesson',title:'Tile workshop',description:'Print your own tile',locality:'Athangudi',district:'sivaganga',provider:'Test studio',languages:'Tamil',category:'artisan',price:400,capacity:5,minutes:60,available:true,reviewed_at:new Date().toISOString(),sessions:[],scheduled:true};
 const host={user_id:'partner',display_name:'Test studio',district:item.district,available:true,approved:true,languages:'Tamil',introduction:'Test'};
 const day=new Date(Date.now()+86400000*4).toISOString().slice(0,10);
 let request,proposal;
 const errors=[];
 async function open(role){
  const p=await browser.newPage({viewport:{width,height:820},timezoneId:'America/New_York',reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(6500);
  await p.addInitScript({path:require.resolve('axe-core/axe.min.js')});
  await p.addInitScript(({lang,role})=>{
   localStorage.setItem('roots-lang',lang);
   if(role==='admin')sessionStorage.setItem('roots-team-session',JSON.stringify({access_token:'test.test.test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:role,email:'admin@example.invalid'}}));
  },{lang,role});
  await p.route('https://*.supabase.co/**',route=>{
   const req=route.request(),method=new URL(req.url()).pathname.split('/').at(-1);
   const ok=json=>route.fulfill({json});
   if(method==='token')return ok({access_token:'test.test.test',refresh_token:'test',expires_in:3600,token_type:'bearer',user:{id:role,email:role+'@example.invalid'}});
   if(method==='case_desk')return ok(role==='admin'?true:[]);
   if(method==='market_workspace')return ok({hosts:[host],families:[],requests:[],tracking:{},offers:[item],partners:{}});
   if(method==='market_inventory')return ok([item]);
   if(method==='market_schedule'){
    const {starts,capacity_limit,stop_sales}=req.postDataJSON();
    item.sessions=[{id:'slot',starts_at:new Date(starts).toISOString(),seats:capacity_limit,held:1,paused:stop_sales}];
    return ok(true);
   }
   if(method==='market_list')return ok([{...item,sessions:item.sessions.filter(s=>!s.paused).map(s=>({...s,remaining:s.seats-s.held}))}]);
   if(method==='request_session'){request=req.postDataJSON();return ok('ticket');}
   if(method==='roots_hosts')return ok(host);
   if(method==='roots_requests')return ok(request?[{id:'ticket',stage:'released',district:item.district,days:1,host_id:'partner',created_at:new Date().toISOString(),village:item.title}]:[]);
   if(method==='partner_times')return ok({ticket:{times:item.sessions,selected:'slot'}});
   if(method==='roots_visits'){proposal=req.postDataJSON();return ok({revision:1});}
   if(method==='booking-payment')errors.push('Unexpected payment call');
   return ok({});
  });
  await p.goto(site+({partner:'nanbar',admin:'admin',buyer:'experiences'})[role]+'.html');
  if(role!=='admin'){
   await p.fill('#account input[type=email]',role+'@example.invalid');
   await p.fill('#account input[type=password]','test-password');
   await p.locator('#account button[type=submit]').first().click();
   await p.waitForSelector('#account .row-between');
  }
  return p;
 }
 const admin=await open('admin');
 await admin.locator('.team-tabs button').nth(3).click();
 const form=admin.locator('.slot-editor').first();
 await form.locator('[type=datetime-local]').fill(day+'T03:30');
 await form.locator('[type=number]').fill('4');
 await form.locator('button').click();
 const row=admin.locator('.slot-editor').nth(1);
 await row.waitFor();
 assert.match(await admin.innerText('.slot-day'),/03:30 IST/);
 assert.equal(item.sessions[0].starts_at,new Date(day+'T03:30+05:30').toISOString());
 await row.locator('button[type=button]').click();
 await admin.waitForFunction(()=>/Paused|இடைநிறுத்தம்/.test(document.querySelector('.slot-editor strong')?.parentElement.innerText));
 const buyer=await open('buyer');
 await buyer.waitForSelector('.market-card');
 assert.equal(await buyer.locator('.market-enquiry').count(),0);
 await row.locator('button[type=button]').click();
 await admin.waitForFunction(()=>/Scheduled|திட்டமிட்டது/.test(document.querySelector('.slot-editor strong')?.parentElement.innerText));
 await buyer.click('#market-refresh');
 await buyer.waitForSelector('.market-enquiry select');
 await buyer.fill('#market-date',day);
 await buyer.selectOption('#market-party','4');
 assert.equal(await buyer.locator('.market-card').count(),0);
 await buyer.selectOption('#market-party','3');
 await buyer.selectOption('.market-enquiry select','slot');
 await buyer.click('.market-enquiry button');
 await buyer.waitForSelector('.market-enquiry a');
 assert.deepEqual(request,{listing:'lesson',party:3,visit_day:day,slot:'slot'});
 const partner=await open('partner');
 await partner.click('.slot-partner summary');
 await partner.waitForSelector('.slot-editor strong');
 await partner.locator('[data-tab=accepted]').click();
 await partner.waitForSelector('.visit-flow select');
 assert.equal(await partner.inputValue('.visit-flow select'),day+'T03:30');
 await Promise.all([partner.waitForResponse(r=>r.url().includes('/roots_visits')),partner.locator('.visit-flow details button').first().click()]);
 assert.equal(proposal.visit_at,item.sessions[0].starts_at);
 for(const p of [buyer,partner,admin]){
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  const selector=p===buyer?'#market':'.inventory';
  const issues=await p.evaluate(async sel=>(await axe.run(sel,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(x=>x.id),selector);
  assert.deepEqual(issues,[]);
  await p.close();
 }
 assert.deepEqual(errors,[]);
 console.log(width,lang,'calendar passed');
}
(async()=>{for(const engine of [chromium,webkit]){
 const b=await engine.launch();
 try{for(const [width,lang] of [[320,'ta'],[390,'en'],[1280,'en']])await run(b,width,lang);}
 finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
