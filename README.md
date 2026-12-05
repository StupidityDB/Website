# ReviewDB website

The website for [ReviewDB](https://reviewdb.mantikafasi.dev): public review pages for Discord profiles, an embeddable reviews widget, a dashboard for managing your reviews, and moderation tools. Data comes from the ReviewDB API at `https://manti.vendicated.dev`.

## Development

Requires Node 22.12+ and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:8080
```

| Script            |                                                     |
| ----------------- | --------------------------------------------------- |
| `pnpm build`      | Production build                                    |
| `pnpm lint`       | ESLint                                              |
| `pnpm typecheck`  | TypeScript, no emit                                 |
| `pnpm format`     | Format with Prettier                                |
| `pnpm preview`    | Build for Cloudflare and run it locally in Wrangler |
| `pnpm run deploy` | Build for Cloudflare and deploy the Worker          |

## Layout

- `app/(site)` – pages that use the site header and footer
- `app/(embed)/widget/[id]` – the embeddable widget, served without site chrome
- `app/api` – `/api/redirect` (login callback, sets the session cookies) and `/api/metrics`
- `components` – shared UI, grouped by area (`dashboard`, `home`, `profile`)
- `functions` – the API client (`RDBAPI.ts`), session cookies, constants and hooks

## Deployment

Deployed to Cloudflare Workers with the [OpenNext adapter](https://opennext.js.org/cloudflare). The Worker is configured in `wrangler.jsonc`. Build with `pnpm exec opennextjs-cloudflare build` and deploy with `pnpm exec opennextjs-cloudflare deploy`, or run both with `pnpm run deploy`. Routes use the default Node.js runtime, so don't add `runtime = 'edge'`.
