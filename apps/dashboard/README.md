# Pione Dashboard App

Monitoring dashboard for bridge transactions and monthly statistics.

## Features

- Overview cards: total transfers, volume, success/failure
- Monthly charts powered by the Stats API
- Transfer history table with filtering (if enabled)

## Tech Stack

- Next.js (App Router)
- TailwindCSS + HeroUI components

## Environment

Create `.env.local` in `apps/dashboard`:

```env
# Base URL for the Stats API
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

## Scripts

From repo root (recommended via turbo):

```bash
pnpm --filter @pione/dashboard dev   # start dev server
pnpm --filter @pione/dashboard build # production build
pnpm --filter @pione/dashboard start # start production server
```

## API Integration

This app consumes the internal Stats API from `apps/api`.

- API docs: see `apps/api/docs/monthly-stats-api.md`
- Typical endpoints (subject to change):
  - `GET /stats/monthly` – monthly aggregates per chain/token
  - `GET /transfer-history` – paginated transfer history

Start the API locally:

```bash
pnpm --filter @pione/api dev
```

Then run the dashboard with `NEXT_PUBLIC_API_BASE_URL` pointing to the API host.

## Related Repositories

- Bridge Contracts: `https://github.com/Axyl1410/axiom-bridge-contract`
- Relayer Service: `https://github.com/Axyl1410/axiom-relayer`
- Validator Service: `https://github.com/Axyl1410/axiom-validator`

## License

MIT
