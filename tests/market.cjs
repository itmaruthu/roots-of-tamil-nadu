const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
const fixture={id:'00000000-0000-0000-0000-000000000001',title:'Studio visit',description:'Practice a tile pattern with a maker.',district:'sivaganga',category:'artisan',provider:'Sample studio',locality:'Athangudi',languages:'Tamil',capacity:4,price:500,minutes:90,reviewed_at:'2026-01-15'};
(async()=>{
 for(const engine of [chromium,webkit]){
  const b=await engine.launch();
  try{
   for(const [width,lang] of [[320,'ta'],[375,'en'],[1280,'en']]){
    const p=await b.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
    const errors=[],posts=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(8500);
    await p.addInitScript(l=>localStorage.setItem('roots-lang',l),lang);
    await p.route('https://*.supabase.co/auth/v1/**',r=>r.fulfill({json:{access_token:'test.test.test',refresh_token:'test',expires_in:3600,token_type:'bearer',user:{email:'example@example.invalid',id:'test-user'}}}));
    await p.route('https://*.supabase.co/rest/v1/**',r=>{
      const req=r.request(),url=req.url();
      if(url.endsWith('market_list'))return r.fulfill({json:[fixture]});
      if(url.endsWith('market_request')){
        posts.push(req.postDataJSON());
        return r.fulfill({json:'ticket'});
      }
      return r.fulfill({json:[]});
    });
    await p.goto(site+'experiences.html');
    await p.waitForSelector('.market-card');
    const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
    await fits();
    await p.selectOption('#market-type','cooking');
    assert.equal(await p.locator('.market-card').count(),0);
    assert.equal(await p.locator('[data-idea]:visible').count(),1);
    await p.click('#market-filters button');
    await p.waitForSelector('.market-card');
    await p.selectOption('#market-party','5');
    assert.equal(await p.locator('.market-card').count(),0);
    await p.selectOption('#market-party','3');
    await p.waitForSelector('.market-card');
    assert.match(await p.innerText('.market-card'),/1,500/);
    const date=await p.getAttribute('.market-enquiry input','max');
    await p.fill('.market-enquiry input',date);
    await p.click('.market-enquiry button');
    assert.equal(posts.length,0);
    await p.fill('#account input[type=email]','example@example.invalid');
    await p.fill('#account input[type=password]','fake-password');
    await p.locator('#account button[type=submit]').first().click();
    await p.waitForSelector('#account .row-between');
    await p.click('.market-enquiry button');
    await p.waitForSelector('.market-enquiry button:disabled');
    assert.deepEqual(posts,[{listing:fixture.id,party:3,visit_day:date}]);
    await fits();
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,'passed');
    await p.close();
   }
  }finally{await b.close();}
 }
})();
