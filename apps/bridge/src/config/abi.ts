import { parseAbi } from "viem";

export const bridgeAbi = parseAbi([
  // Lock function for depositing tokens to bridge
  "function lock(address token, uint256 amount, address recipient, uint256 targetChainId)",

  // Burn function for burning wrapped tokens
  "function burnWrapped(address originalToken, uint256 amount, address recipientOnSource, uint256 sourceChainId)",

  // View functions to check state
  "function isSourceChain() view returns (bool)",
  "function thisChainId() view returns (uint64)",
  "function paused() view returns (bool)",
  "function wrappedFor(address) view returns (address)",
  "function originalFor(address) view returns (address)",

  // Events for tracking
  "event Locked(bytes32 indexed depositId, address indexed token, address indexed from, address to, uint256 amount, uint256 sourceChainId, uint256 targetChainId)",
  "event BurnInitiated(bytes32 indexed burnId, address indexed wrappedToken, address indexed from, address to, uint256 amount, uint256 sourceChainId, uint256 targetChainId)",
]);

// ERC20 ABI for token interactions
export const erc20Abi = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)",

  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)",
]);

// Contract addresses (update these with actual deployed addresses)
export const contractAddresses = {
  lockBridge: "0x5fbdb2315678afecb367f032d93f642f64180aa3", // Bridge contract for lock operations
  burnBridge: "0x9fe46736679d2d9a65f0992f2272de9f3c7fa6e0", // Bridge contract for burn operations
  // Add token addresses as needed
} as const;
