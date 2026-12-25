const { chromium } = require("../../../KumaMonitoring/tools/browser-probe-fixture/node_modules/playwright-core");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
(async () => {
  const listener = net.createServer();
  await new Promise(resolve => listener.listen(0, "127.0.0.1", resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  const origin = "http://127.0.0.1:" + port;
  const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], { cwd: process.cwd(), windowsHide: true, env: { ...process.env, NEXT_PUBLIC_API_URL: "http://127.0.0.1:1", API_URL: "http://127.0.0.1:1", NEXT_TELEMETRY_DISABLED: "1" }, stdio: "ignore" });
  let browser;
  try {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(origin + "/login")).ok) break; } catch {} await new Promise(resolve => setTimeout(resolve, 100)); }
    browser = await chromium.launch({ channel: "msedge", headless: true });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addCookies([{ name: "admin_session", value: "synthetic", url: origin }]);
    let media = [{ id: 100, imageId: 11, sortOrder: 0, url: "https://127.0.0.1/uploads/images/cover.png" }, { id: 101, imageId: 12, sortOrder: 1, url: "https://127.0.0.1/uploads/images/other.png" }];
    const dto = { id: 7, title: "Synthetic blog", slug: "synthetic", content: "<p>Test</p>", excerpt: "QA", publishDate: "2026-12-01T00:00:00Z", isPublished: true, isFeatured: false, blogCategoryId: 1, blogCategoryName: "QA", tags: [{ id: 4, name: "Test etiketi" }], metaTitle: "SEO", metaDescription: "", metaKeywords: "", ogTitle: "", ogDescription: "", ogImageUrl: "", canonicalUrl: "", schemaJson: "{}" };
    const writes = []; let relatedWrites = 0; let relatedFail = true;
    const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7ioAAAAASUVORK5CYII=", "base64");
    await ctx.route("**/*", async route => {
      const request = route.request(); const url = new URL(request.url());
      if (url.origin !== origin) return route.abort();
      const response = (json, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
      const p = url.pathname;
      if (p === "/api/auth/session") return response({ user: { name: "QA" } });
      if (p.startsWith("/_next/image")) return route.fulfill({ status: 200, contentType: "image/png", body: pixel });
      if (p.endsWith("/admin/AdminBlog/blogposts/7")) return response({ success: true, data: { ...dto, images: media } });
      if (p.endsWith("/admin/AdminBlog/posts/7/products")) {
        if (request.method() === "PUT") { relatedWrites++; return response({ success: true }); }
        return relatedFail ? response({ success: false }, 503) : response([{ productId: 33 }]);
      }
      if (p.endsWith("/Lookup/lookup-blogcategories")) return response({ success: true, data: [{ id: 1, name: "QA" }] });
      if (p.endsWith("/admin/Images/upload")) return response({ success: true, data: { id: 13, url: "https://127.0.0.1/uploads/images/new.png" } });
      if (p.endsWith("/admin/AdminBlog/posts/7") && request.method() === "PUT") { const body = request.postDataJSON(); writes.push(body); if (body.replaceImages) media = body.imageIds.map((id, index) => ({ id: id + 100, imageId: id, sortOrder: index, url: "https://127.0.0.1/uploads/images/" + id + ".png" })); return response({ success: true, data: {} }); }
      if (p.includes("/api/")) return response({ success: true, data: [], items: [{ ...dto }], totalCount: 1, totalPages: 1 });
      return route.continue();
    });
    const page = await ctx.newPage();
    async function edit() { await page.goto(origin + "/blogs/edit/7"); await page.getByRole("button", { name: "Güncelle", exact: true }).waitFor(); }
    async function save() { await page.getByRole("button", { name: "Güncelle", exact: true }).click(); await page.waitForURL("**/blogs"); }
    await edit();
    assert.equal(await page.getByPlaceholder(/Ürün ID/).isDisabled(), true);
    await page.getByRole("textbox").first().fill("New title");
    await save();
    assert.equal(writes.length, 1); assert.equal("imageIds" in writes[0], false); assert.equal("tagIds" in writes[0], false); assert.equal(relatedWrites, 0);
    relatedFail = false; await edit(); await page.getByPlaceholder(/Ürün ID/).waitFor(); await page.getByRole("button", { name: "Kapak yap" }).click(); await save();
    assert.deepEqual(writes[1].imageIds, [12, 11]); assert.equal(writes[1].replaceImages, true); assert.equal(relatedWrites, 0);
    await edit(); await page.locator("input[type=file]").setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: pixel }); await page.getByText("Yeni kapak kaydedilmeye hazır.").waitFor(); await save();
    assert.deepEqual(writes[2].imageIds, [13, 11]); assert.equal(relatedWrites, 0);
    await edit(); const remove = page.getByRole("button", { name: "Kaldır", exact: true }); await remove.first().click(); await remove.first().click(); await save();
    assert.deepEqual(writes[3].imageIds, []); assert.equal(writes[3].replaceImages, true); assert.equal(relatedWrites, 0);
    console.log("BLOG_ADMIN_BROWSER_METADATA_LINK_FAILURE_REORDER_UPLOAD_EXPLICIT_REMOVE_PASS");
  } finally { if (browser) await browser.close(); app.kill(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
