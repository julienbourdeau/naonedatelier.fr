# NAONED ATELIER

Faithful Astro migration of https://naonedatelier.fr/, captured on 22 October 2026. Includes the homepage and all 11 linked project pages at their existing URLs. French content, original imagery, navy/cream branding, and responsive layouts are preserved.

## Development

Use Node.js 22.12+ (Node 24 LTS recommended).

```sh
npm ci
npm run dev
```

Astro serves the site at http://127.0.0.1:4321. The quote endpoint runs in the Cloudflare preview, rather than the Astro development server:

```sh
npm run build
npm run preview
```

## Checks

```sh
npm run cf:types
npm run check
npm test
npm run build
npx wrangler deploy --dry-run
```

`worker-configuration.d.ts` is generated from Wrangler configuration. Regenerate after changing bindings. Tests mock delivery and never send real email.

## Cloudflare Workers deployment

The site uses Astro static output and Workers Static Assets. Only `/api/*` invokes Worker code; there is no PHP, database, Node server, SSR adapter, or external font/image runtime dependency.

1. Authenticate Wrangler to the intended Cloudflare account (`npx wrangler login`).
2. Enable Cloudflare Email Sending for `naonedatelier.fr` using the Cloudflare dashboard or `npx wrangler email sending enable naonedatelier.fr`. Complete the required DNS/domain verification and verify the recipient if requested by Cloudflare. The restricted `EMAIL` binding sends from `devis@naonedatelier.fr` to `naoned-atelier44@gmail.com`.
3. Run `npm run deploy`.
4. Attach `naonedatelier.fr` as the Worker's custom domain in Cloudflare, and redirect `www` to the canonical apex domain if used. Keep the current site active until the new deployment is checked.
5. Test an actual quote submission and receipt, including photos, after domain/email verification. This cannot be verified by the local mocked email service.

No API secrets are required for native email. No cloud resources or production deployments have been created by this repository's setup. For Workers Builds, use `npm run build` as the build command and `npx wrangler deploy` as the deploy command.

## Performance and SEO

- Pre-rendered HTML; a small vanilla script handles navigation and form submission, with no client framework.
- Images are local and converted to responsive WebP at build time. The hero is eager/high priority; below-fold images load lazily with explicit dimensions.
- Self-hosted Latin variable fonts, `font-display: swap`, immutable hashed assets.
- One description/canonical per page, French language, Open Graph/Twitter image, theme color, sitemap and robots.txt, local business/website/webpage JSON-LD. The existing Google verification token is retained.
- Original project URLs remain intact; utility pages are `noindex`. No fabricated review structured data or unsupported search action.
- Accessible navigation toggle, skip link, reduced-motion support, focus states, and live form feedback.

The quote API enforces same-origin submissions, per-IP rate limits, a honeypot, server-side field/consent validation, bounded body reads and upload limits (5 images, 5 MiB each, 15 MiB combined). Failed delivery gives direct phone/email contact information. Uploaded photos go directly to the email service and are not stored in a database or bucket. Native form submission also works without JavaScript.

## Editing

- `src/pages/index.astro`: homepage sections and quote form.
- `src/data/projects.json`: project titles, descriptions, categories and original asset references.
- `src/pages/realisation/[slug].astro`: project template.
- `src/layouts/Layout.astro`: SEO metadata and business structured data.
- `src/styles/global.css`: Tailwind v4 imports/theme/component layer, with original theme measurements retained for fidelity.
- `src/assets/`: original source images, owned by the original site; Astro generates production variants.
- `worker/index.ts`: quote endpoint.

If changing the production domain, update `astro.config.mjs`, `public/robots.txt`, structured-data IDs and the email sender restrictions in `wrangler.jsonc`/`worker/index.ts`. Review the original legal/insurance text for business accuracy before launch. No analytics or tracking cookies are added.

## Verification

Production build, Astro/TypeScript checks, Worker tests, and Wrangler deployment dry run pass. Generated pages were checked for local links/assets, image dimensions, canonical/description uniqueness and valid JSON-LD. Browser automation was unavailable, so a desktop/mobile visual review and a real email delivery check remain launch checks; no Lighthouse score is claimed.
