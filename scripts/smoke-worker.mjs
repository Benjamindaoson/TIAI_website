import assert from "node:assert/strict";
import { legalPageSlugs, locales } from "../src/lib/site.ts";
import { preview } from "vite";

// Exercise the built Worker over loopback. No valid challenge or email is sent.
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
try {
  const base = server.resolvedUrls.local[0];
  const origin = "https://texasaiinstitute.org";
  const get = (path, options) => fetch(new URL(path, base), options);
  for (const lang of ["en", "zh"]) {
    const redirect = await get("/", { redirect: "manual", headers: { "accept-language": lang } });
    assert.ok([302, 307, 308].includes(redirect.status));
    assert.equal(new URL(redirect.headers.get("location"), base).pathname, "/" + lang);
  }
  const robots = await get("/robots.txt");
  assert.equal(robots.status, 200);
  assert.ok((await robots.text()).includes(origin + "/sitemap.xml"));
  const xml = await get("/sitemap.xml");
  assert.equal(xml.status, 200);
  const urls = [...(await xml.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]));
  assert.ok(urls.length >= 28, "expected indexed pages for both locales");
  const noindex = new Set(locales.flatMap(lang => legalPageSlugs.map(slug => "/" + lang + "/" + slug)));
  assert.ok(urls.every(url => !noindex.has(url.pathname)));
  urls.push(...[...noindex].map(path => new URL(path, origin)));
  const paths = new Set(urls.map(url => url.pathname));
  for (const url of urls) {
    assert.equal(url.origin, origin);
    const res = await get(url.pathname);
    assert.equal(res.status, 200, url.pathname);
    const html = await res.text();
    if (noindex.has(url.pathname)) assert.match(html, /<meta name="robots" content="noindex/);
    const lang = url.pathname.split("/")[1];
    assert.ok(html.includes('<html lang="' + lang + '"'), url.pathname);
    assert.match(html, /hreflang="en"/i);
    assert.match(html, /hreflang="zh"/i);
    const canonical = html.match(/<link[^>]*rel="canonical"[^>]*>/)?.[0];
    assert.ok(canonical?.includes('href="' + url.href + '"'), "canonical " + url.pathname);
    assert.doesNotMatch(res.headers.get("link") || "", /127\.0\.0\.1|localhost/);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    if (!url.pathname.endsWith("/blog")) assert.equal(res.headers.get("x-vinext-cache"), "HIT", url.pathname);
    if (url.pathname.endsWith("/blog/welcome")) {
      assert.ok(html.includes(lang === "en" ? "Our Mission" : "我们的使命"), "MDX body");
    }
    if (url.pathname === "/" + lang) {
      assert.ok(html.includes('name="privacyConsent"'), "contact form");
      const asset = html.match(/(?:src|href)="([^"]*\/_next\/static\/[^"]+\.(?:js|css))"/);
      assert.ok(asset);
      assert.equal((await get(asset[1])).status, 200);
    }
  }
  for (const lang of ["en", "zh"]) {
    assert.ok(paths.has("/" + lang + "/blog/welcome"));
    const missing = await get("/" + lang + "/missing-page");
    assert.equal(missing.status, 404);
    const html = await missing.text();
    assert.ok(html.includes('<html lang="' + lang + '"'));
    if (lang === "zh") assert.ok(html.includes("页面不存在"));
  }
  const submit = (body) => get("/api/contact", {
    method: "POST", headers: { "content-type": "application/json" }, body,
  });
  assert.equal((await get("/api/contact")).status, 405);
  assert.equal((await submit("{")).status, 400);
  assert.equal((await submit("x".repeat(32769))).status, 413);
  const inquiry = { name: "Local test", email: "test@example.com", program: "other", message: "test", lang: "en" };
  assert.equal((await submit(JSON.stringify(inquiry))).status, 400);
  inquiry.privacyConsent = true;
  assert.equal((await submit(JSON.stringify(inquiry))).status, 400);
  inquiry.company = "honeypot";
  assert.equal((await submit(JSON.stringify(inquiry))).status, 200);
  console.log(`Verified ${urls.length} localized pages, SEO, redirects, 404s, static assets and contact API.`);
} finally {
  await server.close();
}
