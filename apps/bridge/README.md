# Pione Bridge App

Cross-chain bridge UI to lock/burn and mint/release assets between networks.

## Features

- Select source/target chains
- Choose token (ERC20 or wrapped)
- Auto-detect operation: lock on source, burn on target
- Recipient address validation and Self address shortcut
- Approval flow when allowance is insufficient
- Transaction status with pending/confirming/confirmed states

## Tech Stack

- Next.js (App Router)
- HeroUI + TailwindCSS
- RainbowKit + Wagmi

## Environment

Create `.env.local` in `apps/bridge`:

```env
# WalletConnect / RainbowKit
NEXT_PUBLIC_APP_ID=YOUR_WALLETCONNECT_PROJECT_ID

# Local chains (example)
NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID=5001
NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID=5002
NEXT_PUBLIC_LOCAL_SOURCE_RPC=http://127.0.0.1:8545
NEXT_PUBLIC_LOCAL_TARGET_RPC=http://127.0.0.1:9545

# Bridge contracts (fill with your deployments)
# LOCK_BRIDGE_ADDRESS=0x...
# BURN_BRIDGE_ADDRESS=0x...
```

## Scripts

From repo root (recommended via turbo):

```bash
pnpm --filter @pione/bridge dev   # start dev server
pnpm --filter @pione/bridge build # production build
pnpm --filter @pione/bridge start # start production server
```

## Key Files

- `src/hooks/use-bridge.ts`: Core bridge logic (chains, tokens, approvals, tx)
- `src/components/bridge-form.tsx`: Main bridge UI
- `src/config/abi.ts`: ABIs and contract addresses

## Troubleshooting

- Approve button missing: select ERC20 and ensure allowance < amount for the active bridge address
- “Insufficient funds for gas * price + value”: fund the wallet on the active chain with native gas token
- Wrong network: use wallet network switch

## Related Repositories

- Bridge Contracts: `https://github.com/Axyl1410/axiom-bridge-contract`
- Relayer Service: `https://github.com/Axyl1410/axiom-relayer`
- Validator Service: `https://github.com/Axyl1410/axiom-validator`

## License

MIT
