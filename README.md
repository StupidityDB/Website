# ReviewDB website

The website for [ReviewDB](https://reviewdb.mantikafasi.dev): public review pages for Discord profiles, an embeddable reviews widget, a dashboard for managing your reviews, and moderation tools. Data comes from the ReviewDB API at `https://manti.vendicated.dev`.

## Development

Requires Node 20+ and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:8080
```

| Script           |                      |
| ---------------- | -------------------- |
| `pnpm build`     | Production build     |
| `pnpm lint`      | ESLint               |
| `pnpm typecheck` | TypeScript, no emit  |
| `pnpm format`    | Format with Prettier |

## Layout

- `app/(site)` – pages that use the site header and footer
- `app/(embed)/widget/[id]` – the embeddable widget, served without site chrome
- `app/api` – `/api/redirect` (login callback, sets the session cookies) and `/api/metrics`
- `components` – shared UI, grouped by area (`dashboard`, `home`, `profile`)
- `functions` – the API client (`RDBAPI.ts`), session cookies, constants and hooks

## Deployment

Deployed to Cloudflare Pages with `@cloudflare/next-on-pages`. Every dynamically rendered route must export `runtime = 'edge'`.
