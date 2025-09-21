// Deployment configuration for local network
export const DEPLOYMENT_CONFIG = {
  network: "local",
  timestamp: "2025-09-21T06:06:38.015Z",
  deployer: "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266",
  contracts: {
    factory: "0x9fe46736679d2d9a65f0992f2272de9f3c7fa6e0",
    router: "0xcf7ed3acca5a467e9e704c703e8d87f634fb0fc9",
    tokenA: "0x5fbdb2315678afecb367f032d93f642f64180aa3",
    tokenB: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512",
    pair: "0x2b4505C5bDCF77992B289c0CC6b8583b29a82A7a",
  },
  initialLiquidity: {
    tokenAAmount: "1000000000000000000000", // 1000 TokenA
    tokenBAmount: "10000000000000000000000", // 10000 TokenB
    ratio: "1:10", // 1 TokenA : 10 TokenB
  },
  testSwaps: {
    swap1: {
      direction: "TokenA -> TokenB",
      amount: "100 TokenA",
      expectedOutput: "906610893880149131581", // TokenB
    },
    swap2: {
      direction: "TokenB -> TokenA",
      amount: "500 TokenB",
      expectedOutput: "57168092117551672048", // TokenA
    },
  },
  finalState: {
    reserve0: "1042831907882448327952", // TokenA reserves
    reserve1: "9593389106119850868419", // TokenB reserves
    finalPrice: "9 TokenB per TokenA",
  },
  usage: {
    swapPath: [
      "0x5fbdb2315678afecb367f032d93f642f64180aa3", // TokenA
      "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // TokenB
    ],
    reverseSwapPath: [
      "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // TokenB
      "0x5fbdb2315678afecb367f032d93f642f64180aa3", // TokenA
    ],
    deadline: "1758435997",
    slippage: "5%",
  },
} as const;

// Helper functions for deployment data
export const getContractAddress = (
  contract: keyof typeof DEPLOYMENT_CONFIG.contracts,
) => {
  return DEPLOYMENT_CONFIG.contracts[contract];
};

export const getSwapPath = (direction: "AtoB" | "BtoA") => {
  return direction === "AtoB"
    ? DEPLOYMENT_CONFIG.usage.swapPath
    : DEPLOYMENT_CONFIG.usage.reverseSwapPath;
};

export const getInitialLiquidity = () => {
  return DEPLOYMENT_CONFIG.initialLiquidity;
};

export const getTestSwaps = () => {
  return DEPLOYMENT_CONFIG.testSwaps;
};
