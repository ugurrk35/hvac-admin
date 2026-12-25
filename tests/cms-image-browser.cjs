const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'C:/Users/ugurr/Downloads/KumaMonitoring/tools/browser-probe-fixture/node_modules/playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.HVAC_TEST_ORIGIN;
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base || '')) throw new Error('Exact loopback test origin required');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR9kAAAAASUVORK5CYII=', 'base64');
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
    await context.addCookies([{name:'admin_session', value:'fixture-only',url:base}]);
    let stored={id:42,title:'CMS fixture',slug:'cms-fixture',contentHtml:'<p>Existing text</p><img src="/uploads/images/first.jpg" alt="First" width="320"><img src="/api/uploads/images/second.webp" alt="Second">',isPublished:true};
    let uploads=0,saves=0,external=0;
    const json=(route,data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
    await context.route('**/*',async route=>{
      const req=route.request(); const url=new URL(req.url());
      if(url.origin==='https://api.kombiklimaburada.com' && /^\/uploads\/images\/(first\.jpg|second\.webp|uploaded\.png)$/.test(url.pathname)){
        return route.fulfill({status:200,contentType:'image/png',body:png});
      }
      if(url.origin!==base){external++; return route.abort();}
      if(url.pathname==='/api/auth/session')return json(route,{user:{name:'Fixture',email:'fixture@invalid',roles:['Admin']}});
      if(url.pathname==='/api/backend/admin/pages/42'&&req.method()==='GET')return json(route,{success:true,data:stored});
      if(url.pathname==='/api/backend/admin/pages/42'&&req.method()==='PUT'){saves++; stored={...stored,...req.postDataJSON()}; return json(route,{success:true,data:stored});}
      if(url.pathname==='/api/backend/admin/Images/upload'&&req.method()==='POST'){uploads++; await new Promise(resolve=>setTimeout(resolve,600)); return json(route,{success:true,data:{id:3,url:'/uploads/images/uploaded.png',altText:'Upload'}});}
      if(url.pathname.startsWith('/api/'))return json(route,{success:true,data:[]});
      return route.continue();
    });
    const page=await context.newPage(); page.on('dialog',d=>d.accept());
    await page.goto(base+'/pages/42',{waitUntil:'networkidle'});
    await page.locator('.tiptap img').first().waitFor({timeout:15000});
    assert.equal(await page.locator('.tiptap img').count(),2);
    assert.equal(await page.locator('.tiptap img').first().getAttribute('width'),'320');
    await page.locator('.tiptap').press('End');
    await page.locator('.tiptap').press('ArrowRight');
    await page.locator('.tiptap').press('Enter');
    await page.locator('.tiptap').pressSequentially('Edited content');
    await page.getByLabel('İçeriğe görsel yükle').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:png});
    await page.locator('input[value="CMS fixture"]').fill('CMS title changed during upload');
    await page.locator('.tiptap img[src$="uploaded.png"]').waitFor();
    assert.equal(uploads,1);
    assert.equal(await page.locator('.tiptap img').count(),3);
    await page.getByRole('button',{name:'Kaydet',exact:true}).click();
    await page.waitForFunction(()=>true);
    for(let i=0;i<40 && saves===0;i++) await page.waitForTimeout(100);
    assert.equal(saves,1);
    assert.equal(stored.title,'CMS title changed during upload');
    assert.match(stored.contentHtml,/Edited content/);
    assert.match(stored.contentHtml,/first\.jpg/);
    assert.match(stored.contentHtml,/second\.webp/);
    assert.match(stored.contentHtml,/uploaded\.png/);
    assert.match(stored.contentHtml,/width="320"/);
    await page.reload({waitUntil:'networkidle'});

    await page.locator('.tiptap img[src$="uploaded.png"]').waitFor();
    assert.equal(await page.locator('.tiptap img').count(),3);
    console.log('CMS_EDGE_390_UPLOAD_EDIT_SAVE_RELOAD_PASS (3 images, 1 upload, 1 save; external blocked '+external+')');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
