# Cloudflare Workers deployment

## Workers Builds

Select the Workers Free account and connect the Git repository in Workers & Pages. Use the following production settings.

| Setting | Value |
| --- | --- |
| Repository | `Benjamindaoson/TIAI_website` |
| Production branch | `main` |
| Root directory | Repository root (`/`) |
| Worker name | `tiai-website` |
| Node version | 24 (also recorded in `.node-version`) |
| Build command | `npm run build` |
| Deploy command | `npm run deploy` |
| Non-production branch builds | Disabled for this production-only setup |

Workers Builds installs npm dependencies from the lockfile. Vite builds the app with vinext and writes Cloudflare Build Output. The deploy script runs `cf deploy --prebuilt --no-provision`. The only Cloudflare resource binding is Workers Static Assets. The configuration declares no custom domain or DNS route. Domain cutover is a separate operator action. If the old host still has a Git integration, its owner can disconnect that integration in the old host's project settings independently of this repository.

## Build settings and runtime secrets

Configure public values under **Settings → Build → Build variables and secrets**. Rebuild after changing these values.

| Build variable | Value or purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://texasaiinstitute.org`, also the application default |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public site key for the contact widget. Authorize the actual test and production hostnames in Turnstile. |
| `NEXT_PUBLIC_CF_ANALYTICS_TOKEN` | Optional public Cloudflare Web Analytics beacon token |
| `ENABLE_AIRTABLE` | Optional. Set to `true` to include the Airtable bindings. |
| `AIRTABLE_TABLE_NAME` | Optional with Airtable. Defaults to `Contacts`. |

Set the following as **Secret** under the target Worker's **Settings → Variables and Secrets** before deploying the application. For a new Worker, create the named Worker in the Free account first so its secrets can be set before the first Git build. Keep the required secret names in sync with `cloudflare.config.ts`.

| Worker secret | Purpose |
| --- | --- |
| `ADMIN_EMAIL` | Recipient of the institutional inquiry |
| `RESEND_API_KEY` | Existing Resend sending credential authorized for `noreply@texasaiinstitute.org` |
| `TURNSTILE_SECRET_KEY` | Private counterpart of the public Turnstile site key |
| `AIRTABLE_BASE_ID`, `AIRTABLE_API_KEY` | Required only with Airtable enabled. Use a token scoped to record creation on the selected base. |

For local Airtable testing, export `ENABLE_AIRTABLE=true` and any table-name override in the shell that starts Vite. Put the base ID and access token in the ignored `.dev.vars` file.

The form enforces consent, a 32 KiB body limit, a honeypot, server-side Turnstile verification and a per-isolate rate limit of five validly shaped requests per IP per ten minutes. The administrator email must be accepted by Resend for the submission to succeed. The localized confirmation and optional Airtable capture retain best-effort delivery. Verify the sender domain and published inquiry mailboxes with the mail administrator. DNS and mailbox configuration are external to the application.

## Free plan verification

The primary content pages and MDX articles are prerendered during the build. Static Assets stores HTML and React Server Component payloads and serves client JS and CSS. The Worker handles locale negotiation, cached page responses, pagination and the contact API. Page requests served through the Worker count toward the daily request quota. Direct static asset requests are free.

| Resource | Workers Free | Verification |
| --- | --- | --- |
| Uncompressed Worker bundle | 64 MiB | `npm run check:limits` measures the prebuilt bundle with the Cloudflare CLI. |
| Static assets | 20,000 files, 25 MiB per file | The same script checks file count and the largest file before upload. |
| Worker startup | 1 second | The script reports local active startup time. Cloudflare measures startup on upload. |
| CPU / memory | 10 ms per invocation, 128 MB per isolate | Inspect Worker CPU and resource-limit errors under Metrics after deployment. Local response time includes I/O and cannot establish production CPU. |
| Dynamic requests | 100,000 per account per day | Check account usage and traffic in Workers Metrics. |
| Outbound subrequests | 50 per invocation | Fully configured contact delivery makes four provider calls, including optional Airtable. |
| Workers Builds | 3,000 minutes/month, one concurrent build, 20 minutes/build | Check actual usage in the account's build history. |

The app uses build-time MDX compilation and Static Assets caching, with no paid cache or image service. GitHub CI checks the build, tests, smoke suite, limits, deploy dry-run and npm audit. Upstream references are [Cloudflare's Next.js guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/), [prebuilt deploys](https://developers.cloudflare.com/cf/projects/), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) and [Workers Builds limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/).

## Production acceptance

Open the Worker's assigned workers.dev address. Verify English and Chinese pages, language switching, both blog articles, `/robots.txt`, `/sitemap.xml`, localized 404s and a consented test inquiry. The public canonical URLs use the formal domain even on the preview host. For the live delivery check, use an authorized test recipient and verify the administrator notification, confirmation and optional Airtable row. If needed, select the previous healthy Worker version under **Deployments** to roll back.
