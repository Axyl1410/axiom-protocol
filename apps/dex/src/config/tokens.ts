import { LiquidityPool, Token } from "@/types";

// Deployed tokens for DEX
export const tokens: Token[] = [
  {
    address: "0x5fbdb2315678afecb367f032d93f642f64180aa3",
    symbol: "TokenA",
    name: "Token A",
    decimals: 18,
    icon: "🔷",
  },
  {
    address: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512",
    symbol: "TokenB",
    name: "Token B",
    decimals: 18,
    icon: "💵",
  },
];

// Deployed liquidity pools - only real pools from deployment
export const liquidityPools: LiquidityPool[] = [
  {
    tokenA: tokens[0], // TokenA
    tokenB: tokens[1], // TokenB
    reserveA: 1042.831907882448327952, // From finalState.reserve0
    reserveB: 9593.389106119850868419, // From finalState.reserve1
    totalLiquidity: 10000, // Initial liquidity amount
    fee: 0.3, // 0.3% fee
  },
];

// Default slippage tolerance (5% - matching deployment config)
export const DEFAULT_SLIPPAGE = 5;

// Minimum amount for swap
export const MIN_SWAP_AMOUNT = 0.001;
