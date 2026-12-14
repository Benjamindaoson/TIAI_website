import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Miniflare } from "miniflare";

// Run the production modules with local bindings. Intercept every external fetch.
const root = ".cloudflare/output/v1/workers/default";
const { name, compatibilityDate, compatibilityFlags, manifest } =
  JSON.parse(readFileSync(join(root, "worker.config.json"), "utf8"));
const bundle = join(root, "bundle");
const modules = {};
for (const path of readdirSync(bundle, { recursive: true }).filter(path => path.endsWith(".js"))) {
  modules[path.replaceAll("\\", "/")] = { type: "esm", contents: readFileSync(join(bundle, path), "utf8") };
}

const mail = [];
const leads = [];
let verifications = 0;
async function provider(request) {
  const url = new URL(request.url);
  assert.equal(request.method, "POST");
  switch (url.href) {
    case "https://challenges.cloudflare.com/turnstile/v0/siteverify": {
      const fields = await request.formData();
      assert.equal(fields.get("secret"), "local-challenge");
      verifications++;
      return Response.json({ success: fields.get("response") === "local-response" });
    }
    case "https://api.resend.com/emails":
      assert.equal(request.headers.get("authorization"), "Bearer local-mail");
      mail.push(await request.json());
      return Response.json({ id: "local-message" });
    case "https://api.airtable.com/v0/local-base/Contacts":
      assert.equal(request.headers.get("authorization"), "Bearer local-leads");
      leads.push(await request.json());
      return Response.json({ id: "local-lead" });
    default:
      throw new Error("Unexpected outbound request: " + url.origin + url.pathname);
  }
}

const values = {
  ADMIN_EMAIL: "admin@example.com", RESEND_API_KEY: "local-mail",
  TURNSTILE_SECRET_KEY: "local-challenge", AIRTABLE_BASE_ID: "local-base", AIRTABLE_API_KEY: "local-leads",
};
const env = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { type: "text", value }]));
env.ASSETS = { type: "fetcher", handler: () => new Response(null, { status: 404 }) };
const mf = new Miniflare({
  cf: {}, telemetry: { enabled: false },
  workers: [{
    config: { name, compatibilityDate, compatibilityFlags, env, manifest: { mainModule: manifest.mainModule, modules } },
    dev: { outboundService: { type: "fetcher", handler: provider } },
  }],
});
try {
  const inquiry = { name: "QA", email: "reader@example.com", program: "other", message: "Local test", privacyConsent: true };
  function submit(lang, turnstileToken) {
    return mf.dispatchFetch("http://localhost/api/contact", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...inquiry, lang, turnstileToken }),
    });
  }
  assert.equal((await submit("en", "invalid")).status, 400);
  assert.equal(mail.length, 0);
  for (const lang of ["en", "zh"]) {
    const response = await submit(lang, "local-response");
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.match(mail.at(-1).subject, lang === "zh" ? /感谢/ : /Thank you/);
    assert.equal(leads.at(-1).fields.Lang, lang);
  }
  await submit("en", "invalid");
  await submit("en", "invalid");
  assert.equal((await submit("en", "local-response")).status, 429);
  assert.equal(verifications, 5);
  assert.equal(mail.length, 4);
  assert.equal(leads.length, 2);
  console.log("Built Worker verified Turnstile rejection and both localized delivery flows with local providers.");
} finally {
  await mf.dispose();
}
