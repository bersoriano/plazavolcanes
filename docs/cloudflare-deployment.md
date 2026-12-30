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

First verify the Worker on its `workers.dev` URL: home, catalog, a product,
blog articles, images, login redirects, legal pages, sitemap and analytics
proxy. Then attach `plazavolcanes.com` and `www.plazavolcanes.com` as custom
domains and replace the old Vercel DNS targets. Preserve mail and verification
records. Verify both hosts over HTTPS before disconnecting Vercel's Git deploys.

Keep the previous Vercel deployment available during cutover. Rollback means
restoring the recorded previous DNS targets and reconnecting Vercel if needed.
Do not delete the Vercel project until the new deployment has been accepted.

Sources: [OpenNext setup](https://opennext.js.org/cloudflare/get-started),
[cache behavior](https://opennext.js.org/cloudflare/caching),
[image optimization](https://opennext.js.org/cloudflare/howtos/image).
