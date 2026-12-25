const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const net=require("node:net");
const {randomUUID}=require("node:crypto");
const {chromium}=require(process.env.HVAC_PLAYWRIGHT_CORE||"playwright-core");
const {readFileSync,existsSync}=require("node:fs");
(async()=>{
 const listen=net.createServer();listen.listen(0,"127.0.0.1");await once(listen,"listening");
 const port=listen.address().port;await new Promise(r=>listen.close(r));
 const origin="http://127.0.0.1:"+port;
 const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(port)],{windowsHide:true,stdio:"ignore",env:{...process.env,NEXT_PUBLIC_API_URL:"http://127.0.0.1:1",NEXT_TELEMETRY_DISABLED:"1"}});
 let browser;
 try{
  for(let i=0;i<100;i++){try{if((await fetch(origin+"/login")).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
  browser=await chromium.launch({channel:"msedge",headless:true});
    const tokens=existsSync("../THEME-TOKENS.json")
    ? JSON.parse(readFileSync("../THEME-TOKENS.json","utf8").replace(/^\uFEFF/,""))
    : [{key:"theme-blue",label:"Ana mavi",group:"Temel palet",defaultValue:"#174D78"},{key:"theme-canvas",label:"Sayfa arka planı",group:"Temel palet",defaultValue:"#F5F8FA"},{key:"theme-navigation-bg-edf4f8",label:"Üst menü arka planı",group:"Üst menü",defaultValue:"#EDF4F8"}];
  const token=tokens.find(t=>t.key==="theme-blue");assert.ok(token);
  for(const width of [390,1280]){
   const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:"block"});
   await ctx.addCookies([{name:"admin_session",value:"synthetic-only",url:origin}]);
   let state={activeMode:"default",version:null,draftColors:{},publishedColors:{},tokens},writes=0,stale=false;
   const external=[];
   await ctx.route("**/*",route=>{
    const req=route.request(),u=new URL(req.url());if(u.origin!==origin){external.push(u.href);return route.abort()}
    const send=(data,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify({success:status===200,data,message:status===409?"Conflict":undefined})});
    const base="/api/backend/admin/storefront-theme";
    if(u.pathname===base&&req.method()==="GET")return send(state.version===null?{...state,version:undefined}:state);
    if(u.pathname===base+"/draft"||u.pathname===base+"/publish"){
     const body=req.postDataJSON();
     if(stale||body.expectedVersion!==state.version)return send(null,409);
     writes++;state={...state,version:randomUUID()};
     if(u.pathname.endsWith("/draft")){assert.equal(req.method(),"PUT");state.draftColors=body.colors;}
     else{assert.equal(req.method(),"POST");state.activeMode=body.mode;state.publishedColors=body.mode==="custom"?{...state.draftColors}:{};}
     return send(state)
    }
    if(u.pathname.startsWith("/api/"))return send([]);
    return route.continue()
   });
   const page=await ctx.newPage();page.setDefaultTimeout(12000);
   await page.goto(origin+"/settings/storefront-theme");await page.getByText("Yayında:",{exact:false}).waitFor();
   const field=page.locator("#theme-blue-hex"),preview=page.getByTestId("theme-preview").locator("div").first();
   assert.equal(await field.isDisabled(),true);
   const trigger=page.locator("#theme-blue-palette-trigger"),panel=page.locator("#theme-blue-palette");
   assert.equal(await trigger.isEnabled(),true);
   await trigger.click();await panel.waitFor({state:"visible"});
   assert.equal(await page.getByRole("radio",{name:"Özel tema"}).isChecked(),true);assert.equal(state.activeMode,"default");
   assert.equal(await trigger.getAttribute("aria-expanded"),"true");
   await panel.getByRole("button",{name:"Rengi seç #F37021",exact:true}).click();
   assert.equal(await field.inputValue(),"#F37021");
   assert.equal(await preview.evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(243, 112, 33)");
   const opacity=panel.getByRole("slider");
   await opacity.fill("128");assert.equal(await field.inputValue(),"#F3702180");
   await panel.getByRole("button",{name:"Rengi seç #2563EB",exact:true}).click();
   assert.equal(await field.inputValue(),"#2563EB80");
   await opacity.fill("255");assert.equal(await field.inputValue(),"#2563EB");
   await panel.locator('input[type="color"]').fill("#224466");
   assert.equal(await field.inputValue(),"#224466");
   await panel.getByRole("button",{name:"Kapat",exact:true}).click();
   await panel.waitFor({state:"hidden"});
   await trigger.focus();await trigger.press("Enter");await panel.waitFor({state:"visible"});
   await panel.getByRole("button",{name:"Rengi seç #FFFFFF",exact:true}).focus();
   await page.keyboard.press("Escape");await panel.waitFor({state:"hidden"});
   assert.equal(await trigger.evaluate(e=>document.activeElement===e),true);
   assert.equal(writes,0);
   await field.fill("javascript");assert.equal(await page.getByRole("button",{name:"Taslağı kaydet",exact:true}).isDisabled(),true);
   await field.fill("#224466");assert.equal(await preview.evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(34, 68, 102)");assert.equal(writes,0);
   await page.getByRole("button",{name:"Taslağı kaydet",exact:true}).click();await page.getByText("Taslak kaydedildi. Mağaza değişmedi.",{exact:true}).waitFor();assert.equal(writes,1);
   assert.equal(state.activeMode,"default");assert.equal(state.draftColors["theme-blue"],"#224466");
   await page.getByText("Kaydedilmiş özel temayı tüm ziyaretçilere yayınlamak istiyorum.").click();
   await page.getByRole("button",{name:"Özel temayı yayınla",exact:true}).click();await page.getByText("Özel tema yayımlandı.",{exact:true}).waitFor();assert.equal(writes,2);
   await page.getByRole("radio",{name:"Varsayılan tema"}).check();assert.equal(await preview.evaluate(e=>getComputedStyle(e).backgroundColor),"rgb(23, 77, 120)");
   await page.getByText("Varsayılan tema yayınlanacak; özel taslak silinmeyecek.").click();
   await page.getByRole("button",{name:"Varsayılanı yayınla",exact:true}).click();await page.getByText("Varsayılan tema yayımlandı. Özel taslak korundu.",{exact:true}).waitFor();assert.equal(state.draftColors["theme-blue"],"#224466");assert.equal(state.activeMode,"default");
   await page.reload();await page.getByRole("radio",{name:"Özel tema"}).check();assert.equal(await field.inputValue(),"#224466");
   await page.getByText("Kaydedilmiş özel temayı tüm ziyaretçilere yayınlamak istiyorum.").click();await page.getByRole("button",{name:"Özel temayı yayınla",exact:true}).click();await page.getByText("Özel tema yayımlandı.",{exact:true}).waitFor();
   await field.fill("#12345678");stale=true;await page.getByRole("button",{name:"Taslağı kaydet",exact:true}).click();
   await page.getByText("Tema başka bir oturumda değişti.",{exact:false}).waitFor();assert.equal(await field.inputValue(),"#12345678");assert.equal(writes,4);
   assert.equal(external.length,0);await ctx.close();console.log("THEME_ADMIN_"+width+"_DRAFT_PREVIEW_CUSTOM_DEFAULT_REPUBLISH_STALE_PASS")
  }
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
