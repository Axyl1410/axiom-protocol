import ERC20 from "./abi/ERC20";
import PioneDreamFactory from "./abi/PioneDreamFactory";
import PioneDreamPair from "./abi/PioneDreamPair";
import PioneDreamRouter from "./abi/PioneDreamRouter";

// Contract addresses - Updated with deployed contract addresses
export const CONTRACT_ADDRESSES = {
  FACTORY: "0x9fe46736679d2d9a65f0992f2272de9f3c7fa6e0", // Factory contract
  ROUTER: "0xcf7ed3acca5a467e9e704c703e8d87f634fb0fc9", // Router contract
  WETH: "0x5fbdb2315678afecb367f032d93f642f64180aa3", // TokenA (WETH)
  TOKEN_A: "0x5fbdb2315678afecb367f032d93f642f64180aa3", // TokenA
  TOKEN_B: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // TokenB
  PAIR: "0x2b4505C5bDCF77992B289c0CC6b8583b29a82A7a", // Pair contract
} as const;

// Contract configurations
export const CONTRACTS = {
  FACTORY: {
    address: CONTRACT_ADDRESSES.FACTORY as `0x${string}`,
    abi: PioneDreamFactory,
  },
  ROUTER: {
    address: CONTRACT_ADDRESSES.ROUTER as `0x${string}`,
    abi: PioneDreamRouter,
  },
  PAIR: {
    abi: PioneDreamPair,
  },
  ERC20: {
    abi: ERC20,
  },
} as const;

// Chain configuration
export const CHAIN_CONFIG = {
  chainId: 5002, // Pione Zero local network
  name: "Pione Zero",
  rpcUrl: "http://127.0.0.1:9545",
} as const;

// Trading configuration
export const TRADING_CONFIG = {
  DEFAULT_SLIPPAGE: 5, // 5% (matching deployment config)
  MAX_SLIPPAGE: 50, // 50%
  MIN_SLIPPAGE: 0.1, // 0.1%
  DEADLINE_MINUTES: 20, // 20 minutes
} as const;

// Swap paths configuration
export const SWAP_PATHS = {
  TOKEN_A_TO_TOKEN_B: [
    "0x5fbdb2315678afecb367f032d93f642f64180aa3", // TokenA
    "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // TokenB
  ],
  TOKEN_B_TO_TOKEN_A: [
    "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // TokenB
    "0x5fbdb2315678afecb367f032d93f642f64180aa3", // TokenA
  ],
} as const;

// Initial liquidity configuration
export const INITIAL_LIQUIDITY = {
  TOKEN_A_AMOUNT: "1000000000000000000000", // 1000 TokenA
  TOKEN_B_AMOUNT: "10000000000000000000000", // 10000 TokenB
  RATIO: "1:10", // 1 TokenA : 10 TokenB
} as const;
