# Pione DEX App

AMM DEX UI for token swaps and liquidity management.

## Features

- Connect wallet and select token pair
- Real-time quote: rate, price impact, minimum received
- Slippage tolerance settings
- Approval flow (for ERC20) and swap action (wire to router)
- Provide/withdraw liquidity UI (optional)

## Tech Stack

- Next.js (App Router)
- HeroUI + TailwindCSS
- RainbowKit + Wagmi

## Environment

Create `.env.local` in `apps/dex`:

```env
# WalletConnect / RainbowKit
NEXT_PUBLIC_APP_ID=YOUR_WALLETCONNECT_PROJECT_ID

# Local chains (example)
NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID=5001
NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID=5002
NEXT_PUBLIC_LOCAL_SOURCE_RPC=http://127.0.0.1:8545
NEXT_PUBLIC_LOCAL_TARGET_RPC=http://127.0.0.1:9545

# (Optional) Router/Factory/Pair addresses for on-chain pricing & swaps
# DEX_ROUTER_ADDRESS=0x...
# DEX_FACTORY_ADDRESS=0x...
```

## Scripts

From repo root (recommended via turbo):

```bash
pnpm --filter @pione/dex dev   # start dev server
pnpm --filter @pione/dex build # production build
pnpm --filter @pione/dex start # start production server
```

## Key Files

- `src/components/dex-swap-form.tsx`: Main swap UI
- `src/config/tokens.ts`: Token list and mock liquidity pools
- `src/components/wallet-connect.tsx`: Wallet connect UI

## Notes

- The current UI supports mock pools and pricing. To use real pools, wire pricing and swap logic to contracts from `axiom-swap-contract` and provide proper addresses in env.
- Ensure your wallet has native gas token on the selected chain.

## Related Repositories

- Swap (DEX) Contracts: `https://github.com/Axyl1410/axiom-swap-contract`
- Bridge Contracts: `https://github.com/Axyl1410/axiom-bridge-contract`
- Relayer Service: `https://github.com/Axyl1410/axiom-relayer`
- Validator Service: `https://github.com/Axyl1410/axiom-validator`

## License

MIT
