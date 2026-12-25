const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {once}=require("node:events");
const net=require("node:net");
const {chromium}=require(process.env.HVAC_PLAYWRIGHT_CORE || "../../../KumaMonitoring/tools/browser-probe-fixture/node_modules/playwright-core");

(async()=>{
 const listener=net.createServer();listener.listen(0,"127.0.0.1");await once(listener,"listening");
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const origin="http://127.0.0.1:"+port;
 const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(port)],{cwd:process.cwd(),windowsHide:true,stdio:"ignore",env:{...process.env,NEXT_PUBLIC_API_URL:"http://127.0.0.1:1",NEXT_TELEMETRY_DISABLED:"1"}});
 let browser;
 try {
  for(let i=0;i<100;i++){try{if((await fetch(origin+"/login")).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:"msedge",headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:"block"});
  await context.addCookies([{name:"admin_session",value:"synthetic-only",url:origin}]);
  const fixture={id:7,name:"QA product",slug:"qa-product",sku:"QA-7",shortDescription:"QA",description:"QA",basePrice:100,discountPrice:90,quantity:5,isPublished:true,categoryId:1,brand:"QA",brandLogoUrl:"",cardHighlights:[],gtin:"",mpn:"",metaTitle:"",metaDescription:"",metaKeywords:"",canonicalUrl:"",ogTitle:"",ogDescription:"",ogImage:"",twitterCardType:"summary_large_image",technicalDetails:"",deliveryInstallationDetails:"",documentsDetails:"",productImages:[],attributeCombinations:[],youtubeVideoId:"AbCdEfGhI12"};
  const writes=[];const external=[];
  await context.route("**/*",route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin!==origin){external.push(req.url());return route.abort();}
   const p=u.pathname;const send=(data,status=200)=>route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
   if(p==="/api/auth/session")return send({user:{name:"QA"}});
   if(p.endsWith("/admin/AdminProduct/7")){
     if(req.method()==="PUT"){const payload=req.postDataJSON();writes.push(payload);if("youtubeVideoUrl" in payload)fixture.youtubeVideoId=payload.youtubeVideoUrl?new URL(payload.youtubeVideoUrl).pathname.slice(1):null;return send({success:true,data:fixture});}
     return send({success:true,data:fixture});
   }
   if(p.endsWith("/Lookup/lookup-categories"))return send({success:true,data:[{id:1,name:"QA"}]});
   if(p.startsWith("/api/"))return send({success:true,data:[],items:[],totalCount:0,totalPages:0});
   return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(12000);page.on("dialog",d=>d.accept());
  const input=page.getByLabel("YouTube video bağlantısı",{exact:true});
  const saveButton=page.getByRole("button",{name:"Değişiklikleri Kaydet",exact:true});
  const preview=page.getByRole("button",{name:"Önizleme & Kaydet",exact:true});
  const basics=page.getByRole("button",{name:"Temel Bilgiler",exact:true});
  async function edit(){await page.goto(origin+"/products/edit/7");await input.waitFor();}
  async function save(){await preview.click();await saveButton.click();await page.waitForURL("**/products");}
  await edit();assert.equal(await input.inputValue(),"https://www.youtube.com/watch?v=AbCdEfGhI12");
  await save();assert.equal(writes.length,1);assert.equal("youtubeVideoUrl" in writes[0],false);
  await edit();await input.fill("https://youtube.com.evil.example/watch?v=AbCdEfGhI12");
  await page.getByText("Geçerli bir YouTube video bağlantısı girin.",{exact:true}).waitFor();
  await preview.click();assert.equal(await saveButton.isDisabled(),true);assert.equal(writes.length,1);
  await basics.click();await input.fill("https://youtu.be/ZyXwVuTsR_1?si=qa");
  await save();assert.equal(writes[1].youtubeVideoUrl,"https://youtu.be/ZyXwVuTsR_1?si=qa");
  await edit();assert.equal(await input.inputValue(),"https://www.youtube.com/watch?v=ZyXwVuTsR_1");
  await page.getByRole("button",{name:"Video bağlantısını kaldır",exact:true}).click();
  await save();assert.equal(writes[2].youtubeVideoUrl,"");
  await edit();assert.equal(await input.inputValue(),"");
  assert.equal(external.filter(url=>/youtube|youtu\.be/i.test(url)).length,0);
  console.log("HVAC_YOUTUBE_ADMIN_BROWSER_PASS: old value read, unchanged omitted, invalid blocked, replacement, canonical re-open, explicit clear");
 }finally{if(browser)await browser.close();server.kill();}
})().catch(error=>{console.error(error);process.exitCode=1});
