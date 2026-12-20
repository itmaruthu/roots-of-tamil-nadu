const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try{
   const p=await browser.newPage({viewport:{width:320,height:800}});
   p.setDefaultTimeout(3500);
   const external=[];
   p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8096/'))external.push(r.url());});
   p.on('pageerror',e=>console.error(e.message));
   p.on('dialog',d=>d.accept());
   const click=name=>p.getByRole('button',{name}).click();
   const download=async name=>{
    const [file]=await Promise.all([p.waitForEvent('download'),click(name)]);
    assert.match(file.suggestedFilename(),/LOCAL-DEMO/);
   };
   for(const cancel of [true,false]){
    await p.goto('http://127.0.0.1:8096/');
    await click('Send test quote');
    await click('Try simulated checkout');
    await click('Simulate decline');
    await p.getByText(/Payment declined/).waitFor();
    await click('Try simulated checkout');
    await click('Simulate success');
    await download('Download test invoice');
    if(cancel){
     await click('Cancel visit');
     await click('Process full test refund');
     await download('Download credit note');
    }else{
     await click('Complete visit');
     await p.getByText(/Earned after completion ₹1,093.75/).waitFor();
    }
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   }
   assert.deepEqual(external,[]);
   console.log(engine.name(),'passed');
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
