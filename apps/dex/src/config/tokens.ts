import { LiquidityPool, Token } from "@/types";

// Mock tokens for DEX
export const tokens: Token[] = [
  {
    address: "0x0000000000000000000000000000000000000000",
    symbol: "ETH",
    name: "Ethereum",
    decimals: 18,
    icon: "🟩",
    price: 2500, // Mock USD price
  },
  {
    address: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    icon: "💵",
    price: 1,
  },
  {
    address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    symbol: "wETH",
    name: "Wrapped Ethereum",
    decimals: 18,
    icon: "🔷",
    price: 2500,
  },
  {
    address: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
    symbol: "wUSDC",
    name: "Wrapped USD Coin",
    decimals: 18,
    icon: "💵",
    price: 1,
  },
  {
    address: "0x1234567890123456789012345678901234567890",
    symbol: "PZO",
    name: "Pione Zero",
    decimals: 18,
    icon: "🟦",
    price: 0.5,
  },
];

// Mock liquidity pools
export const liquidityPools: LiquidityPool[] = [
  {
    tokenA: tokens[0], // ETH
    tokenB: tokens[1], // USDC
    reserveA: 1000, // 1000 ETH
    reserveB: 2500000, // 2.5M USDC
    totalLiquidity: 5000000, // $5M total liquidity
    fee: 0.3, // 0.3% fee
  },
  {
    tokenA: tokens[2], // wETH
    tokenB: tokens[3], // wUSDC
    reserveA: 500, // 500 wETH
    reserveB: 1250000, // 1.25M wUSDC
    totalLiquidity: 2500000, // $2.5M total liquidity
    fee: 0.3,
  },
  {
    tokenA: tokens[0], // ETH
    tokenB: tokens[4], // PZO
    reserveA: 200, // 200 ETH
    reserveB: 1000000, // 1M PZO
    totalLiquidity: 1000000, // $1M total liquidity
    fee: 0.5, // 0.5% fee
  },
  {
    tokenA: tokens[1], // USDC
    tokenB: tokens[4], // PZO
    reserveA: 500000, // 500K USDC
    reserveB: 1000000, // 1M PZO
    totalLiquidity: 1000000, // $1M total liquidity
    fee: 0.3,
  },
];

// Default slippage tolerance (0.5%)
export const DEFAULT_SLIPPAGE = 0.5;

// Minimum amount for swap
export const MIN_SWAP_AMOUNT = 0.001;
