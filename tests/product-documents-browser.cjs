const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const net = require("node:net");
const { chromium } = require(process.env.HVAC_PLAYWRIGHT_CORE || "../../../KumaMonitoring/tools/browser-probe-fixture/node_modules/playwright-core");
(async () => {
  const listener = net.createServer(); listener.listen(0, "127.0.0.1"); await once(listener, "listening");
  const port = listener.address().port; await new Promise(resolve => listener.close(resolve));
  const origin = "http://127.0.0.1:" + port;
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: process.cwd(), windowsHide: true, stdio: "ignore",
    env: { ...process.env, NEXT_PUBLIC_API_URL: "http://127.0.0.1:1", NEXT_TELEMETRY_DISABLED: "1" }
  });
  let browser;
  try {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(origin + "/login")).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
    browser = await chromium.launch({ channel: "msedge", headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
    await context.addCookies([{ name: "admin_session", value: "synthetic-only", url: origin }]);
    let rows = []; const adds = []; let productWrites = 0;
    const fixture = { id: 7, name: "QA product", slug: "qa-product", sku: "QA-7", shortDescription: "QA", description: "QA", basePrice: 100, discountPrice: 90, quantity: 5, isPublished: true, categoryId: 1, brand: "QA", brandLogoUrl: "", cardHighlights: [], gtin: "", mpn: "", metaTitle: "", metaDescription: "", metaKeywords: "", canonicalUrl: "", ogTitle: "", ogDescription: "", ogImage: "", twitterCardType: "", technicalDetails: "", deliveryInstallationDetails: "", documentsDetails: "<p>Legacy notes</p>", productImages: [], attributeCombinations: [] };
    await context.route("**/*", async route => {
      const req = route.request(); const url = new URL(req.url());
      if (url.origin !== origin) return route.abort();
      const p = url.pathname; const send = (data,status=200) => route.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
      if (p === "/api/auth/session") return send({ user: { name: "QA" } });
      if (p.endsWith("/admin/AdminProduct/7")) {
        if (req.method() !== "GET") productWrites++;
        return send({success:true,data:fixture});
      }
      if (p.endsWith("/Lookup/lookup-categories")) return send({success:true,data:[{id:1,name:"QA"}]});
      if (p.endsWith("/admin/product-documents/product/7")) {
        if (req.method() === "GET") return send({ success:true,data:rows });
        assert.equal(req.method(),"POST");
        const data = req.postDataBuffer().toString("utf8");
        const field = name => new RegExp('name="' + name + '"\\r\\n\\r\\n([^\\r\\n]*)').exec(data)?.[1];
        const id = "00000000-0000-4000-8000-00000000000" + (adds.length+1);
        const row = {id,productId:7,title:field("title"),documentType:field("documentType"),sortOrder:Number(field("sortOrder")),isPublished:field("isPublished")==="true",url:field("linkUrl") || "/api/hvac-product-documents/"+id+"/file",mimeType:field("linkUrl")?null:"application/pdf"};
        assert.equal(field("sourceApproved"),"true");
        if (!field("linkUrl")) assert.ok(data.includes("%PDF-1.4"));
        adds.push(row); rows.push(row); return send({success:true,data:row});
      }
      if (p.includes("/admin/product-documents/product/7/")) {
        const id = p.split("/").at(-1);
        if (req.method()==="PUT") { const body=req.postDataJSON(); rows=rows.map(row=>row.id===id?{...row,...body}:row);return send({success:true,data:rows.find(row=>row.id===id)}); }
        if(req.method()==="DELETE") { rows=rows.filter(row=>row.id!==id);return route.fulfill({status:204}); }
      }
      if (p.startsWith("/api/")) return send({success:true,data:[]});
      return route.continue();
    });
    const page = await context.newPage(); page.setDefaultTimeout(12000);
    await page.goto(origin+"/products/edit/7");
    const section = page.getByRole("region", {name:"Ürüne bağlı teknik dokümanlar"});
    await section.getByText("Bu ürüne henüz doküman bağlanmadı.").waitFor();
    const file = { name:"fixture.pdf",mimeType:"application/pdf",buffer:Buffer.from("%PDF-1.4\nFixture\n%%EOF\n") };
    const add = async (type,title,order,link=false) => {
      await section.getByLabel("Yeni belge başlığı").fill(title);
      await section.getByLabel("Yeni belge türü").selectOption(type);
      await section.getByLabel("Yeni belge sırası").fill(String(order));
      if(link) { await section.getByLabel("Kaynak türü").selectOption("link"); await section.getByLabel("Üretici HTTPS bağlantısı").fill("https://manufacturer.example/form.pdf"); }
      else await section.getByLabel("Belge dosyası").setInputFiles(file);
      await section.getByLabel("Belgenin üretici kaynağından veya onaylı kullanım hakkıyla sağlandığını doğruluyorum.").check();
      await section.getByLabel("Belgeyi yayımla").check();
      await section.getByRole("button",{name:"Dokümanı ekle"}).click();

      await section.getByText("Doküman kaydedildi.").waitFor();
    };
    await add("brochure","QA brochure",10);
    await add("manual","QA guide",5);
    await add("product-information","QA form",20,true);
    assert.deepEqual(adds.map(row=>row.documentType),["brochure","manual","product-information"]);
    assert.equal(adds[2].url,"https://manufacturer.example/form.pdf");
    await section.getByLabel("Doküman 1 sırası").fill("0");
    await section.getByRole("button",{name:"Dokümanı güncelle"}).first().click();
    await section.getByText("Doküman güncellendi.").waitFor();
    assert.equal(rows[0].sortOrder,0);
    page.once("dialog", dialog=>dialog.accept());
    await section.getByRole("button",{name:"Dokümanı sil"}).last().click();
    await section.getByText("Doküman kaldırıldı.").waitFor();
    assert.equal(rows.length,2); assert.equal(productWrites,0);
    console.log("HVAC_DOC_ADMIN_BROWSER_PASS: three kinds, source approval, file/link, order, delete, no product mutation");
  } finally { if(browser)await browser.close(); server.kill(); }
})().catch(error=>{console.error(error);process.exitCode=1});
