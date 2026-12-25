const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const net = require("node:net");
const { randomUUID } = require("node:crypto");
const { chromium } = require(process.env.HVAC_PLAYWRIGHT_CORE || "playwright-core");
(async () => {
  const listener = net.createServer(); listener.listen(0, "127.0.0.1"); await once(listener, "listening");
  const port = listener.address().port; await new Promise(r => listener.close(r));
  const origin = "http://127.0.0.1:" + port;
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], { windowsHide:true, stdio:"ignore", env:{...process.env,NEXT_PUBLIC_API_URL:"http://127.0.0.1:1",NEXT_TELEMETRY_DISABLED:"1"} });
  let browser;
  try {
    for(let i=0;i<100;i++){try { if((await fetch(origin+"/login")).ok)break; }catch{} await new Promise(r=>setTimeout(r,100));}
    browser = await chromium.launch({channel:"msedge",headless:true});
    const context = await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
    await context.addCookies([{name:"admin_session",value:"synthetic-only",url:origin}]);
    let version = null, png, writes = 0; const external = [];
    await context.route("**/*", route=>{
      const req=route.request(), u=new URL(req.url());
      if(u.origin!==origin){external.push(req.url());return route.abort();}
      const send=(data,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify({success:status===200,data})});
      const base="/api/backend/admin/site-branding";
      if(u.pathname===base && req.method()==="GET")return send({hasLogo:!!version,version});
      if(u.pathname===base+"/logo" && req.method()==="POST"){
        const payload=req.postDataBuffer().toString("latin1");
        assert.ok(payload.includes('name="file"'));if(version)assert.ok(payload.includes(version));
        else assert.ok(!payload.includes('name="expectedVersion"'));
        version=randomUUID();writes++;return send({hasLogo:true,version});
      }
      if(u.pathname===base+"/logo" && req.method()==="DELETE"){
        assert.equal(u.searchParams.get("expectedVersion"),version);version=null;writes++;return send({hasLogo:false,version:null});
      }
      if(u.pathname.startsWith("/api/backend/site-branding/logo/"))return route.fulfill({status:200,contentType:"image/png",body:png});
      if(u.pathname==="/api/auth/session")return send({user:{name:"QA"}});
      if(u.pathname.startsWith("/api/"))return send([]);
      return route.continue();
    });
    const page=await context.newPage();page.setDefaultTimeout(10000);
    await page.goto(origin+"/settings/site-branding");
    const data=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=300;c.height=90;const x=c.getContext("2d");x.fillStyle="#226644";x.fillRect(0,0,300,90);return c.toDataURL("image/png").split(",")[1]});
    png=Buffer.from(data,"base64");
    const upload=page.getByLabel("Yeni logo dosyası"); const publish=page.getByRole("button",{name:"Logoyu yayınla"});
    await page.getByText("Varsayılan Kombi Klima Burada logosu kullanılıyor.").waitFor();assert.equal(await publish.isDisabled(),true);
    await upload.setInputFiles({name:"bad.svg",mimeType:"image/svg+xml",buffer:Buffer.from("<svg/>")});
    await page.getByText("En fazla 5 MB PNG, JPG veya WebP dosyası seçin.",{exact:true}).waitFor();assert.equal(await publish.isDisabled(),true);
    await upload.setInputFiles({name:"logo.png",mimeType:"image/png",buffer:png});
    await page.getByAltText("Yeni logo önizlemesi").waitFor();assert.equal(writes,0);await publish.click();
    await page.getByText("Logo kaydedildi ve mağazada yayınlandı.").waitFor();assert.equal(writes,1);
    await page.reload();await page.getByAltText("Yayındaki site logosu").waitFor();
    await upload.setInputFiles({name:"logo2.png",mimeType:"image/png",buffer:png});await publish.click();
    await page.getByText("Logo kaydedildi ve mağazada yayınlandı.").waitFor();assert.equal(writes,2);
    const reset=page.getByRole("button",{name:"Varsayılan logoya dön",exact:true});
    assert.equal(await reset.isDisabled(),true);await page.getByLabel("Varsayılan logoya dönmek istiyorum.").check();await reset.click();
    await page.getByText("Varsayılan logo geri yüklendi.").waitFor();assert.equal(writes,3);
    await page.reload();await page.getByText("Varsayılan Kombi Klima Burada logosu kullanılıyor.").waitFor();assert.equal(external.length,0);
    console.log("HVAC_LOGO_ADMIN_MOBILE_UPLOAD_REPLACE_RELOAD_RESET_PASS");
  }finally{if(browser)await browser.close();server.kill();}
})().catch(e=>{console.error(e);process.exitCode=1});
