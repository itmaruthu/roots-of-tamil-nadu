const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
   for(const width of [320,1280]){
    const p=await browser.newPage({serviceWorkers:'block',viewport:{width,height:850},reducedMotion:'reduce'});
    p.setDefaultTimeout(6000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const date=new Date(Date.now()+86400000+19800000).toISOString().slice(0,10);
    let seats=3,calls=0;
    const fixture={id:'studio',scheduled:true,title:'Maker class',district:'madurai',category:'artisan',provider:'Test',locality:'Madurai',languages:'Tamil',capacity:4,price:500,minutes:90,reviewed_at:'2026-01-15',sessions:[{id:'slot',starts_at:date+'T09:00:00+05:30',remaining:3}]};
    await p.route('https://*.supabase.co/**',r=>{
      if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'*'}});
      if(!new URL(r.request().url()).pathname.endsWith('/market_list'))return r.fulfill({json:[]});
      calls++;
      fixture.sessions[0].remaining=seats;
      return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:[fixture,{...fixture,id:'other',district:'chennai'}]});
    });
    const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const ask=async q=>{await p.fill('#cc-input',q);await p.press('#cc-input','Enter');};
    await p.goto(site+'aatruppadai.html');
    await p.waitForSelector('#guide-start button');
    await ask('2 days in madurai tomorrow food');
    const desk=p.locator('#trip-desk');
    await desk.waitFor();
    assert.equal(calls,0);
    await ask('my train is delayed');
    await desk.getByText('Free earlier hours').click();
    await p.waitForSelector('#route-compare');
    assert((await p.evaluate(()=>JSON.parse(sessionStorage['roots-companion-v1']))).freeSlots.includes('0-9'));
    await ask('undo');
    await ask('the museum is closed');
    const closed=await desk.locator('select').last().inputValue();
    await desk.getByText('Find a replacement').click();
    await p.waitForSelector('#route-compare');
    assert((await p.evaluate(()=>JSON.parse(sessionStorage['roots-companion-v1']))).excluded.map(String).includes(closed));
    await ask('undo');
    await ask('talk to a human');
    await desk.locator('textarea').fill('Question & reply');
    assert((await desk.locator('a').getAttribute('href')).endsWith('Question%20%26%20reply'));
    await fit();
    await ask('artisan workshop');
    await desk.locator('article').waitFor();
    assert.equal(await desk.locator('article').count(),1);
    assert.match(await desk.innerText(),/Overlaps/);
    await fit();
    await desk.locator('select').nth(1).selectOption('3');
    await desk.getByText('Check times').click();
    const link=desk.locator('article a');
    await link.waitFor();
    if(width===320)seats=1;
    await link.click();
    await p.waitForSelector('#market-results article');
    assert.equal(await p.inputValue('#market-party'),'3');
    if(seats===1)assert.match(await p.innerText('#market-status'),/unavailable/);
    else assert.equal(await p.inputValue('#market-results article select'),'slot');
    await fit();
    await p.goto(site+'aatruppadai.html');
    await desk.waitFor();
    await p.context().setOffline(true);
    await desk.getByText('Partner times').click();
    await desk.getByText(/Cannot verify/).waitFor();
    await fit();
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,'passed');
    await p.close();
   }
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
