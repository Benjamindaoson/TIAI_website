import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "tiai-website",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      ADMIN_EMAIL: bindings.secret(),
      RESEND_API_KEY: bindings.secret(),
      TURNSTILE_SECRET_KEY: bindings.secret(),
      ...(process.env.ENABLE_AIRTABLE === "true" ? {
        AIRTABLE_BASE_ID: bindings.secret(),
        AIRTABLE_API_KEY: bindings.secret(),
        AIRTABLE_TABLE_NAME: bindings.text(process.env.AIRTABLE_TABLE_NAME || "Contacts"),
      } : {}),
    },
  }),
});
