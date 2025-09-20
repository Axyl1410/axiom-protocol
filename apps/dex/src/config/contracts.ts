import ERC20 from "./abi/ERC20";
import PioneDreamFactory from "./abi/PioneDreamFactory";
import PioneDreamPair from "./abi/PioneDreamPair";
import PioneDreamRouter from "./abi/PioneDreamRouter";

// Contract addresses - Update these with your deployed contract addresses
export const CONTRACT_ADDRESSES = {
  FACTORY: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // Replace with actual factory address
  ROUTER: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // Replace with actual router address
  WETH: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0", // Replace with actual WETH address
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
  chainId: 31337, // Hardhat local network - update for your target chain
  name: "Hardhat Local",
  rpcUrl: "http://127.0.0.1:8545",
} as const;

// Trading configuration
export const TRADING_CONFIG = {
  DEFAULT_SLIPPAGE: 0.5, // 0.5%
  MAX_SLIPPAGE: 50, // 50%
  MIN_SLIPPAGE: 0.1, // 0.1%
  DEADLINE_MINUTES: 20, // 20 minutes
} as const;
