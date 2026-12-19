// Exercise the real SDK and browser storage without sending email or modifying accounts.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const site=require('./site.cjs');
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const [path,width,lang] of [['roots.html',375,'en'],['nanbar.html',320,'ta']]) {
      const email='example@example.invalid', user={email,id:'test-user',identities:[]};
      const calls=[];
      async function openBrowser() {
        const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
        page.setDefaultTimeout(8000);
        await page.addInitScript(value=>localStorage.setItem('roots-lang',value),lang);
        await page.route('https://*.supabase.co/auth/v1/**',async route=>{
          const req=route.request(), url=new URL(req.url()), body=req.postDataJSON();
          const endpoint=url.pathname.split('/').pop();
          calls.push({endpoint,body,url});
          if(url.searchParams.get('grant_type')==='password') return route.fulfill({status:400,json:{code:'email_not_confirmed',message:'Email not confirmed'}});
          if(endpoint==='token') return route.fulfill({json:{access_token:'test.test.test',refresh_token:'test',expires_in:3600,token_type:'bearer',user}});
          return route.fulfill({json:endpoint==='user'?user:{}});
        });
        await page.route('https://*.supabase.co/rest/v1/**',r=>r.fulfill({json:[]}));
        return page;
      }
      let page=await openBrowser(), account=page.locator('#account');
      const target=site+path;
      await page.goto(target+'#live-requests');
      await account.locator('[type=email]').fill(email);
      await account.locator('[type=password]').fill('short');
      await account.locator('[type=submit]').first().click();
      await page.waitForSelector('#account + [role=status]:visible');
      assert.equal(calls.at(-1).url.searchParams.get('grant_type'),'password');
      await account.locator('.auth-help button').last().click();
      await page.waitForFunction(()=>document.querySelector('#account + [role=status]').innerText.includes('confirmation email')||document.querySelector('#account + [role=status]').innerText.includes('உறுதி மின்னஞ்சலை'));
      assert.equal(calls.at(-1).endpoint,'resend');
      await account.locator('.auth-help button').first().click();
      await account.locator('h3').waitFor();
      assert.equal(calls.at(-1).endpoint,'recover');
      assert.equal(calls.at(-1).url.searchParams.get('redirect_to'),target);
      assert(!calls.at(-1).body.code_challenge);
      await page.close();
      // A mail app may launch a browser with no storage from the request.
      page=await openBrowser();
      account=page.locator('#account');
      await page.goto(target+'#access_token=sample&refresh_token=sample&expires_in=3600&token_type=bearer&type=recovery');
      const inputs=account.locator('[autocomplete=new-password]');
      await inputs.first().fill('sample-password-1');
      assert.equal(page.url(),target+'#live-requests');
      await inputs.last().fill('sample-password-2');
      await account.locator('[type=submit]').click();
      assert.equal(calls.at(-1).endpoint,'user');
      assert(!calls.at(-1).body?.password);
      assert.equal(await page.evaluate(()=>localStorage.getItem('roots-password-recovery')),null);
      await inputs.last().fill('sample-password-1');
      await account.locator('[type=submit]').click();
      await inputs.first().waitFor({state:'detached'});
      assert(calls.some(c=>c.endpoint==='user' && c.body?.password==='sample-password-1'));
      await account.locator('[type=email]').waitFor();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.close();
      console.log('Auth UI passed',path,lang,width);
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
