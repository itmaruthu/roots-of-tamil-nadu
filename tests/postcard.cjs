const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=require('./site.cjs');
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch();
  try {
   for(const width of [320,375,768,1440]){
    const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<800,isMobile:width<800,reducedMotion:'reduce'});
    const secret='Private marigold 427';
    const errors=[];
    p.setDefaultTimeout(8500);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(decodeURI(r.url()).includes(secret)||r.postData()?.includes(secret))errors.push('Private text sent');});
    if([320,768].includes(width))await p.addInitScript(()=>localStorage.setItem('roots-lang','ta'));
    await p.goto(base+'roots.html#living-card');
    await p.waitForSelector('#card-note');
    const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width+' '+p.url());
    await fits();
    await p.click('#easy-read');
    await fits();
    for(const id of ['card-place','card-family','card-note']){
      const hint=await p.getAttribute('#'+id,'placeholder');
      assert(hint && /[஀-௿]/.test(hint)===[320,768].includes(width));
    }
    await p.fill('#card-place','Kanadukathan');
    await p.fill('#card-note',secret);
    await p.click('.card-media summary');
    const audio=Buffer.alloc(1644);
    audio.write('RIFF');audio.writeUInt32LE(1636,4);audio.write('WAVEfmt ',8);
    audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(1,22);
    audio.writeUInt32LE(8000,24);audio.writeUInt32LE(16000,28);audio.writeUInt16LE(2,32);
    audio.writeUInt16LE(16,34);audio.write('data',36);audio.writeUInt32LE(1600,40);
    await p.setInputFiles('#card-voice',{name:'sample.wav',mimeType:'audio/wav',buffer:audio});
    await p.waitForFunction(()=>document.querySelector('#living-card audio').duration>0);
    const before=await p.locator('.family-print').evaluate(c=>c.toDataURL().length);
    await p.setInputFiles('#card-photo','dist/assets/img/brand/icon-192.png');
    await p.waitForFunction(n=>document.querySelector('.family-print').toDataURL().length!==n,before);
    // Four colour markers must survive both tall and panoramic uploads.
    for(const [w,h] of [[120,360],[480,90]]) {
      const png=await p.evaluate(([w,h])=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const ctx=c.getContext('2d');
        ['red','lime','blue','magenta'].forEach((color,i)=>{
          ctx.fillStyle=color;
          ctx.fillRect(i%2*(w-16),i>1?h-16:0,16,16);
        });
        return c.toDataURL().split(',')[1];
      },[w,h]);
      await p.setInputFiles('#card-photo',{name:'edges.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
      await p.waitForFunction(()=> {
        const canvas=document.querySelector('.family-print');
        const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        const found=new Set();
        for(let i=0;i<pixels.length;i+=4*13) {
          const rgb=pixels[i]*65536+pixels[i+1]*256+pixels[i+2];
          if([0xff0000,0xff00,0xff,0xff00ff].includes(rgb))found.add(rgb);
        }
        return found.size===4;
      });
    }
    await p.click('#show-moment');
    await p.waitForSelector('#family-moment[open] canvas');
    await p.waitForSelector('#family-moment audio');
    await p.click('#close-moment');
    await p.waitForSelector('.card-print canvas');
    await p.click('#card-save');
    assert(await p.locator('#card-permission:focus').count());
    await p.check('#card-permission');
    const download=p.waitForEvent('download');
    await p.click('#card-save');
    assert.equal((await download).suggestedFilename(),'our-homecoming.png');
    await p.click('#family-book > summary');
    await p.fill('#book-pass','a test passphrase');
    await p.click('#book-open');
    await p.click('#book-save');
    await p.waitForSelector('#family-book details');
    assert(!await p.evaluate(q=>JSON.stringify([localStorage,sessionStorage]).includes(q),secret));
    await p.click('#book-lock');
    assert.equal(await p.inputValue('#card-note'),'');
    await p.reload();
    assert.equal(await p.getAttribute('#easy-read','aria-pressed'),'true');
    await p.click('#family-book > summary');
    await p.fill('#book-pass','incorrect password');
    await p.click('#book-open');
    await p.waitForSelector('#family-book [role=status]:not(:empty)');
    assert.equal(await p.locator('#book-save').count(),0);
    await p.fill('#book-pass','a test passphrase');
    await p.click('#book-open');
    await p.click('#family-book details summary');
    await p.click('#use-note-0');
    assert.equal(await p.inputValue('#card-note'),secret);
    await fits();
    await p.goto(base+'roots.html?pitch=9');
    await p.waitForSelector('#living-card[data-ready]');
    assert(!(await p.content()).includes(secret));
    assert.equal(await p.locator('#family-book').count(),0);
    await fits();
    await p.goto(base+'roots.html#living-card');
    await p.click('#family-book > summary');
    await p.fill('#book-pass','a test passphrase');
    await p.click('#book-open');
    p.once('dialog',d=>d.accept());
    await p.click('#erase-book');
    assert.equal(await p.evaluate(()=>localStorage.getItem('roots-family-book-v1')),null);
    for(const path of ['index.html','roots.html#family-story','aatruppadai.html','nanbar.html','extend.html','packages.html']){
      await p.goto(base+path);
      await fits();
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,'passed');
    await p.close();
   }
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
