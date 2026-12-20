// Mock the network for admin UI checks. No live hosts, listings or account writes.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
(async()=>{
 const b=await chromium.launch();
 try{
  for(const width of [320,1280]){
   const p=await b.newPage({viewport:{width,height:810},reducedMotion:'reduce'});
   p.setDefaultTimeout(6000);
   const host={user_id:'one',approved:true,available:true,email:'test@example.invalid',district:'madurai',display_name:'Studio'};
   const model={hosts:[host,{...host,user_id:'two'}],families:[],offers:[],partners:{ticket:'one'},tracking:{},
    requests:[{id:'ticket',district:'madurai',created_at:new Date().toISOString(),days:1,stage:'received',question:'Experience enquiry · Sample'}]};
   const calls=[];
   await p.addInitScript(()=>sessionStorage.setItem('roots-team-session',JSON.stringify({access_token:'test.test.test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'operator',email:'operator@example.invalid'}})));
   await p.route('https://*.supabase.co/**',r=>{
    const method=r.request().url().split('/').at(-1);
    if(method==='market_manage'){
     const args=r.request().postDataJSON();
     calls.push(args);
     model.offers=args.retire_id?[]:[{...args.details,partner:args.partner_id,id:'offer'}];
    }
    return r.fulfill({json:method==='market_workspace'?model:true});
   });
   await p.goto(site+'admin.html');
   await p.waitForSelector('[data-ticket]');
   assert.equal(await p.locator('[data-ticket] select option').count(),2);
   await p.locator('.team-tabs button').nth(2).click();
   const box=p.locator('.market-editor').first();
   await box.locator('summary').click();
   for(const [key,value] of Object.entries({title:'Studio visit',provider:'Public name',locality:'Madurai',description:'Learn a craft',languages:'Tamil',minutes:90,capacity:4,price:500})){
    await box.locator('[name='+key+']').fill(String(value));
   }
   await box.locator('[type=checkbox]').check();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await box.locator('button[type=submit]').click();
   await box.locator('strong').waitFor();
   assert.equal(calls[0].partner_id,'one');
   p.on('dialog',d=>d.accept());
   await box.locator('.chip').click();
   await box.locator('strong').waitFor({state:'detached'});
   assert.equal(calls[1].retire_id,'offer');
   console.log(width,'admin publication passed');
   await p.close();
  }
 }finally{await b.close();}
})();
