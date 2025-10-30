# Pione Protocol – Bridge and DEX Monorepo

This repository contains the frontend apps and shared configuration for the Pione Protocol ecosystem:

- `apps/bridge`: Cross-chain bridge UI to lock/burn and mint/release assets between networks
- `apps/dex`: AMM DEX UI for token swaps and liquidity management
- `apps/dashboard`: Monitoring dashboard for bridge transactions and system health
- `apps/api`: Stats API that powers the dashboard (aggregate counts, monthly stats, transfer history)
- `packages/*`: Shared config and UI libraries

Both apps are built with Next.js, HeroUI, RainbowKit, and Wagmi, using a Turborepo workspace.

## Architecture

- Next.js App Router for both `bridge` and `dex`
- RainbowKit + Wagmi for wallet connectivity and chain management
- HeroUI (NextUI v2) for UI components
- TailwindCSS for styling
- Turborepo for task orchestration and caching

## Related Repositories

- Bridge Contracts: `https://github.com/Axyl1410/axiom-bridge-contract`
- Swap (DEX) Contracts: `https://github.com/Axyl1410/axiom-swap-contract`
- Relayer Service: `https://github.com/Axyl1410/axiom-relayer`
- Validator Service: `https://github.com/Axyl1410/axiom-validator`

## Apps

### Bridge (`apps/bridge`)

User flows:

- Select source/target chains
- Choose token (ERC20 or wrapped)
- Lock on source or burn wrapped on target
- Enter recipient address
- Approve (when needed) and submit transaction

Key files:

- `src/hooks/use-bridge.ts`: Core bridge logic (chains, tokens, approvals, transactions)
- `src/components/bridge-form.tsx`: Main bridge UI
- `src/config/abi.ts`: ABIs and contract addresses

### DEX (`apps/dex`)

User flows:

- Connect wallet and select token pair
- Enter amount, see quote (rate, price impact, min received)
- Configure slippage tolerance
- Approve (when needed) and swap (AMM)
- Provide/withdraw liquidity (UI components provided if enabled)

Key files:

- `src/components/dex-swap-form.tsx`: Main swap UI
- `src/config/tokens.ts`: Token list and mock liquidity pools
- `src/components/wallet-connect.tsx`: Wallet connect UI

Note: On local/dev, parts of the DEX may run in mock mode unless contracts and addresses are configured. For production, wire to `axiom-swap-contract` deployments.

### Dashboard (`apps/dashboard`)

Purpose:

- Visualize bridge transactions, volumes, and monthly stats
- Consume the internal Stats API (`apps/api`)

Run:

```bash
pnpm --filter @pione/dashboard dev
```

Configure the API base via env:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

### Stats API (`apps/api`)

Purpose:

- Provide bridge statistics and transfer history for the dashboard
- Exposes endpoints for monthly stats and transfers

Docs:

- See `apps/api/docs/monthly-stats-api.md` for request/response examples

Run:

```bash
pnpm --filter @pione/api dev
```

## Getting Started

Prerequisites:

- Node.js 18+
- pnpm (recommended)

Install dependencies:

```bash
pnpm install
```

Environment variables (examples):

Create `.env.local` in `apps/bridge` and `apps/dex` as needed:

```env
# WalletConnect / RainbowKit
NEXT_PUBLIC_APP_ID=YOUR_WALLETCONNECT_PROJECT_ID

# Local chains
NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID=5001
NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID=5002
NEXT_PUBLIC_LOCAL_SOURCE_RPC=http://127.0.0.1:8545
NEXT_PUBLIC_LOCAL_TARGET_RPC=http://127.0.0.1:9545

# (Bridge only) Contract addresses – adjust to your deployments
# LOCK_BRIDGE_ADDRESS=0x...
# BURN_BRIDGE_ADDRESS=0x...
```

## Running

Root dev (run all):

```bash
pnpm turbo dev
```

Bridge app:

```bash
pnpm --filter @pione/bridge dev
```

DEX app:

```bash
pnpm --filter @pione/dex dev
```

Build:

```bash
pnpm turbo build
```

## Development Notes

- Use the provided `WalletProvider` and `Providers` in each app for consistent theming and wallet context
- For approvals and on-chain actions, ensure you have test funds on the selected network and correct RPC URLs
- The bridge UI mirrors production flow (approve → lock/burn → confirm). If you see errors like “Insufficient funds for gas \* price + value”, fund the wallet on the chain you’re transacting on
- The DEX UI supports mock pools; wire to real pools/routers by replacing pricing/quote calls with on-chain reads

## Troubleshooting

- Approve button not showing: ensure ERC20 token is selected and allowance < amount for the active router/bridge address
- “Insufficient funds for gas \* price + value”: fund the wallet with native gas token (e.g., ETH) on the current chain
- Wrong network: use the network switch in the wallet connect UI

## License

MIT
