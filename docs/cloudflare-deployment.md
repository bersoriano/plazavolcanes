# Cloudflare Workers deployment

The application runs on Cloudflare Workers through OpenNext. Supabase keeps
Auth, Postgres, Storage and the existing notification function. The production
origin stays `https://plazavolcanes.com`, so production Auth callbacks and email
links keep their existing destination.

## Build and deploy

Use Node.js 22.18 or newer and `npm ci`. In Workers Builds, connect
`bersoriano/plazavolcanes` with production branch `main`:

- Build command: `npm run build:cloudflare`
- Deploy command: `npx opennextjs-cloudflare deploy`
- Preview command: `npx opennextjs-cloudflare upload`
- Root directory: `/`

`npm run build:cloudflare` invokes the existing production build, including
the legal publication gate and `posts:compile`. Do not bypass these checks.
`npm run preview` builds and starts the local Workers runtime.

Set these **build variables** in Cloudflare, using the existing production
values from Vercel. Do not commit credentials to the repository:

```text
NODE_VERSION=24
NEXT_PUBLIC_SITE_URL=https://plazavolcanes.com
NEXT_PUBLIC_SUPABASE_URL=<existing public project origin>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<existing public publishable key>
NEXT_PUBLIC_GA_ID=<existing measurement ID>
NEXT_PUBLIC_POSTHOG_KEY=<existing public phc_ token>
NEXT_PUBLIC_POSTHOG_HOST=/ingest
NEXT_PUBLIC_POSTHOG_REGION=us
ASSISTED_ONBOARDING_CONTACT_READY=true
```

Public settings are embedded at build time. Also configure
`ASSISTED_ONBOARDING_CONTACT_READY` as a Worker runtime variable; it is read
on requests. If media origins or legal identity variables are introduced,
carry their intended production values into the corresponding build/runtime
environment. Keep analytics debug flags off in production.

`RESEND_API_KEY`, `NOTIFICATIONS_DISPATCH_TOKEN` and `SITE_URL` are used by
the Supabase notification function, not by this Next.js application. Keep
that function's existing secrets and scheduled dispatch unchanged.

## Runtime behavior

- `nodejs_compat` enables the adapter's Node.js runtime support.
- Cloudflare Images binding `IMAGES` serves Next image optimization. Monitor
  usage in Cloudflare; image transformations are metered.
- Static build assets receive immutable cache headers.
- Catalog, account and sitemap routes use request-time Supabase reads.
  Immutable prerendered routes use the static-assets incremental cache.
  Adding ISR or cached mutable data later requires a writable cache and tag
  invalidation setup; do not use this read-only cache for those features.
- Published MDX is compiled before the build. Drafts stay out of production.
  Development retains disk reads and live MDX compilation.
- `proxy.ts` owns the permanent `www` → apex redirect, preserving path and
  query parameters, including Auth callback tokens.

## Cutover and rollback

Cutover completed on 2026-12-31 UTC. Worker `plazavolcanes` serves both
`plazavolcanes.com` and `www.plazavolcanes.com`; `wrangler.jsonc` declares
both custom domains so future deployments preserve this configuration.
The preview origin is `https://plazavolcanes.bersoriano.workers.dev`.
Namecheap remains the registrar. Cloudflare continues to manage DNS and now
hosts the application. Existing mail, SPF and DKIM records were retained.

Vercel's Git connection was removed after production verification. Its project
and last deployment remain available for rollback; new commits deploy through
Cloudflare Workers Builds.

Browser checks verified the deployed home, store, published blog, optimized
images, robots and sign-in redirect. The live `www` blog URL redirected to the
apex while preserving its path and query. The local production Worker also
passed sitemap, draft 404, legal, Open Graph and analytics proxy checks.
Authenticated account mutations and email delivery were not exercised.
Python HTTP probes received Cloudflare edge error 1010, so live application
verification used the browser without changing security settings.

Rollback targets, recorded before replacement:

```text
plazavolcanes.com      A      76.76.21.21          DNS only, TTL Auto
www.plazavolcanes.com  CNAME  cname.vercel-dns.com DNS only, TTL Auto
```

To roll back, first remove the custom-domain declarations from the deployment
configuration and stop Cloudflare deployments from reattaching them. Detach the
two Worker custom domains, restore the records above, and reconnect Vercel Git
if further builds are required. Existing Supabase data needs no migration.

Sources: [OpenNext setup](https://opennext.js.org/cloudflare/get-started),
[cache behavior](https://opennext.js.org/cloudflare/caching),
[image optimization](https://opennext.js.org/cloudflare/howtos/image),
[custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
