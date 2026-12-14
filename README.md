# Texas Institute of Artificial Intelligence

The bilingual institutional website at [texasaiinstitute.org](https://texasaiinstitute.org) uses the App Router, next-intl and vinext on Cloudflare Workers Free. The production Worker is `tiai-website`.

## Run locally

Use Node.js 24 and npm. From the repository root, run `npm ci` and `npm run dev`. Open the address printed by Vite. Copy `.env.example` to `.env.local` for public build settings and `.dev.vars.example` to `.dev.vars` for private local Worker settings.

## Verify the production build

```sh
npm test
npm run lint
npm run typecheck
npm run smoke:dev
npm run build
npm run smoke
npm run check:limits
npm run deploy -- --dry-run
npm audit
```

`npm run start` serves the built site locally. The smoke suite exercises both languages, canonical URLs, crawler endpoints, localized errors, client assets and the contact API. Delivery tests intercept provider requests inside a local Workers runtime.

## Deploy

Connect the repository root and production branch `main` to Workers Builds. Enter `npm run build` for **Build command** and `npm run deploy` for **Deploy command**. The latter uploads the existing build. See the [deployment guide](docs/deployment.md) for the required settings, secrets, Free limits and production verification.
