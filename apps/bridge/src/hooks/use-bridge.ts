import { useState } from "react";
import { formatUnits, isAddress, parseUnits } from "viem";
import {
  useAccount,
  useBalance,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { bridgeAbi, contractAddresses, erc20Abi } from "@/config/abi";

export interface Chain {
  id: number;
  name: string;
  icon: string;
}

export interface Token {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
}

export const chains: Chain[] = [
  { id: 1, name: "Ethereum", icon: "🔷" },
  { id: 56, name: "Binance", icon: "🟡" },
  {
    id: Number(process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001),
    name: "Local Source",
    icon: "🟩",
  },
  {
    id: Number(process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002),
    name: "Local Target",
    icon: "🟦",
  },
];

export const tokens: Token[] = [
  {
    address: "0x0000000000000000000000000000000000000000",
    symbol: "ETH",
    name: "Ethereum",
    decimals: 18,
    icon: "🔷",
  },
  // Add more tokens as needed
];

export function useBridge() {
  const { address, isConnected } = useAccount();
  const [fromChain, setFromChain] = useState<Chain>(chains[0]);
  const [toChain, setToChain] = useState<Chain>(chains[1]);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [amount, setAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [operation, setOperation] = useState<"lock" | "burn">("lock");
  const [isLoading, setIsLoading] = useState(false);

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash,
    });

  // Get token balance
  const { data: tokenBalance } = useBalance({
    address: address,
    token:
      selectedToken?.address !== "0x0000000000000000000000000000000000000000"
        ? (selectedToken?.address as `0x${string}`)
        : undefined,
  });

  // Get ETH balance
  const { data: ethBalance } = useBalance({
    address: address,
  });

  // Get current balance based on selected token
  const currentBalance =
    selectedToken?.address === "0x0000000000000000000000000000000000000000"
      ? ethBalance
      : tokenBalance;

  // Get current bridge address based on operation
  const currentBridgeAddress =
    operation === "lock"
      ? contractAddresses.lockBridge
      : contractAddresses.burnBridge;

  // Check if lock bridge is paused
  const { data: isLockBridgePaused } = useReadContract({
    address: contractAddresses.lockBridge as `0x${string}`,
    abi: bridgeAbi,
    functionName: "paused",
  });

  // Check if burn bridge is paused
  const { data: isBurnBridgePaused } = useReadContract({
    address: contractAddresses.burnBridge as `0x${string}`,
    abi: bridgeAbi,
    functionName: "paused",
  });

  // Get current bridge pause status based on operation
  const isPaused =
    operation === "lock" ? isLockBridgePaused : isBurnBridgePaused;

  // Get token allowance for lock bridge if ERC20
  const { data: lockAllowance } = useReadContract({
    address: selectedToken?.address as `0x${string}`,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address!, contractAddresses.lockBridge as `0x${string}`],
    query: {
      enabled:
        selectedToken?.address !==
          "0x0000000000000000000000000000000000000000" &&
        !!address &&
        operation === "lock",
    },
  });

  // Get token allowance for burn bridge if ERC20
  const { data: burnAllowance } = useReadContract({
    address: selectedToken?.address as `0x${string}`,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address!, contractAddresses.burnBridge as `0x${string}`],
    query: {
      enabled:
        selectedToken?.address !==
          "0x0000000000000000000000000000000000000000" &&
        !!address &&
        operation === "burn",
    },
  });

  // Get current allowance based on operation
  const allowance = operation === "lock" ? lockAllowance : burnAllowance;

  const handleSwapChains = () => {
    setFromChain(toChain);
    setToChain(fromChain);
  };

  const handleMaxAmount = () => {
    if (currentBalance) {
      // Leave some ETH for gas fees if ETH is selected
      const isEth =
        selectedToken?.address === "0x0000000000000000000000000000000000000000";
      const maxAmount = isEth
        ? Math.max(
            0,
            Number(formatUnits(currentBalance.value, currentBalance.decimals)) -
              0.01,
          )
        : Number(formatUnits(currentBalance.value, currentBalance.decimals));

      setAmount(maxAmount.toString());
    }
  };

  const handleSetSelfAddress = () => {
    if (address) {
      setRecipientAddress(address);
    }
  };

  const needsApproval = () => {
    if (
      !selectedToken ||
      !amount ||
      selectedToken.address === "0x0000000000000000000000000000000000000000"
    ) {
      return false;
    }

    const amountBigInt = parseUnits(amount, selectedToken.decimals);

    return !allowance || allowance < amountBigInt;
  };

  const handleApprove = async () => {
    if (!selectedToken || !amount) return;

    try {
      setIsLoading(true);
      const amountBigInt = parseUnits(amount, selectedToken.decimals);

      writeContract({
        address: selectedToken.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "approve",
        args: [currentBridgeAddress as `0x${string}`, amountBigInt],
      });
    } catch {
      // Handle error appropriately
      setIsLoading(false);
    }
  };

  const handleBridge = async () => {
    if (
      !selectedToken ||
      !amount ||
      !recipientAddress ||
      !isAddress(recipientAddress)
    ) {
      return;
    }

    try {
      setIsLoading(true);
      const amountBigInt = parseUnits(amount, selectedToken.decimals);

      if (operation === "lock") {
        // Lock tokens on lock bridge
        const isNativeToken =
          selectedToken.address ===
          "0x0000000000000000000000000000000000000000";

        writeContract({
          address: contractAddresses.lockBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "lock",
          args: [
            selectedToken.address as `0x${string}`,
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(toChain.id),
          ],
          value: isNativeToken ? amountBigInt : undefined,
        });
      } else {
        // Burn wrapped tokens on burn bridge
        writeContract({
          address: contractAddresses.burnBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "burnWrapped",
          args: [
            selectedToken.address as `0x${string}`,
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(fromChain.id),
          ],
        });
      }
    } catch {
      // Handle error appropriately
      setIsLoading(false);
    }
  };

  const canBridge = () => {
    return (
      isConnected &&
      selectedToken &&
      amount &&
      recipientAddress &&
      isAddress(recipientAddress) &&
      !isPaused &&
      !needsApproval() &&
      currentBalance &&
      parseUnits(amount, selectedToken.decimals) <= currentBalance.value
    );
  };

  return {
    // State
    fromChain,
    toChain,
    selectedToken,
    amount,
    recipientAddress,
    operation,
    isLoading,

    // Computed
    currentBalance,
    isPaused,
    needsApproval: needsApproval(),
    canBridge: canBridge(),
    currentBridgeAddress,

    // Bridge status
    isLockBridgePaused,
    isBurnBridgePaused,

    // Transaction state
    hash,
    isPending,
    isConfirming,
    isConfirmed,

    // Actions
    setFromChain,
    setToChain,
    setSelectedToken,
    setAmount,
    setRecipientAddress,
    setOperation,
    handleSwapChains,
    handleMaxAmount,
    handleSetSelfAddress,
    handleApprove,
    handleBridge,
  };
}
