import { useEffect, useState } from "react";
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
    address: "0x0000000000000000000000000000000000000000", // Native ETH address
    symbol: "ETH",
    name: "Ethereum",
    decimals: 18,
    icon: "🔷",
  },
  {
    address: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // ERC20 token address
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    icon: "�",
  },
];

// Wrapped tokens for burn operations
export const wrappedTokens: Token[] = [
  {
    address: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // Wrapped ETH address
    symbol: "wETH",
    name: "Wrapped Ethereum",
    decimals: 18,
    icon: "🔷",
  },
  {
    address: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0", // Wrapped USDC address
    symbol: "wUSDC",
    name: "Wrapped USD Coin",
    decimals: 6,
    icon: "💵",
  },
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

  // Get token balance for ERC20 tokens
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: address,
    token:
      selectedToken?.address !== "0x0000000000000000000000000000000000000000"
        ? (selectedToken?.address as `0x${string}`)
        : undefined,
    query: {
      enabled:
        !!address &&
        !!selectedToken &&
        selectedToken.address !== "0x0000000000000000000000000000000000000000",
    },
  });

  // Get ETH balance for native ETH
  const { data: ethBalance, refetch: refetchEthBalance } = useBalance({
    address: address,
    query: {
      enabled: !!address,
    },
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

  // Get available tokens based on operation
  const availableTokens = operation === "lock" ? tokens : wrappedTokens;

  // Reset amount when token changes to avoid stale values
  useEffect(() => {
    if (selectedToken) {
      setAmount("");
    }
  }, [selectedToken?.address]);

  // Reset loading state when transaction is completed or failed
  useEffect(() => {
    if (isConfirmed || (hash && !isPending && !isConfirming)) {
      setIsLoading(false);
    }
  }, [isConfirmed, hash, isPending, isConfirming]);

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

  const handleMaxAmount = async () => {
    if (!selectedToken) {
      return;
    }

    const isNativeEth =
      selectedToken.address === "0x0000000000000000000000000000000000000000";

    // Refetch balance to ensure we have the latest data
    const refreshedBalance = isNativeEth
      ? await refetchEthBalance()
      : await refetchTokenBalance();

    const relevantBalance = refreshedBalance.data;

    if (relevantBalance && relevantBalance.value > BigInt(0)) {
      const balanceInUnits = Number(
        formatUnits(relevantBalance.value, relevantBalance.decimals),
      );

      const maxAmount = isNativeEth
        ? Math.max(0, balanceInUnits - 0.01) // Reserve 0.01 ETH for gas
        : balanceInUnits;

      // Format to avoid scientific notation for small numbers
      const formattedAmount =
        maxAmount < 0.000001
          ? maxAmount.toFixed(18).replace(/\.?0+$/, "")
          : maxAmount.toString();

      setAmount(formattedAmount);
    } else {
      setAmount("0");
    }
  };

  const handleSetSelfAddress = () => {
    if (address) {
      setRecipientAddress(address);
    }
  };

  const handleSetOperation = (newOperation: "lock" | "burn") => {
    setOperation(newOperation);

    // Reset selected token if it's not available in the new operation
    const newAvailableTokens = newOperation === "lock" ? tokens : wrappedTokens;

    if (
      selectedToken &&
      !newAvailableTokens.find((t) => t.address === selectedToken.address)
    ) {
      setSelectedToken(null);
      setAmount("");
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

      const result = writeContract({
        address: selectedToken.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "approve",
        args: [currentBridgeAddress as `0x${string}`, amountBigInt],
      });

      // If writeContract returns undefined (user cancelled), reset loading
      if (!result) {
        setIsLoading(false);
      }
    } catch {
      // Handle error appropriately
      setIsLoading(false);
    }
  };

  const handleBridge = async () => {
    // Validation before proceeding
    if (!canBridge()) {
      return;
    }

    try {
      setIsLoading(true);
      const amountBigInt = parseUnits(amount, selectedToken!.decimals);

      let result;

      if (operation === "lock") {
        // Lock tokens on lock bridge
        const isNativeToken =
          selectedToken!.address ===
          "0x0000000000000000000000000000000000000000";

        result = writeContract({
          address: contractAddresses.lockBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "lock",
          args: [
            selectedToken!.address as `0x${string}`,
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(toChain.id),
          ],
          value: isNativeToken ? amountBigInt : undefined,
        });
      } else {
        // Burn wrapped tokens on burn bridge
        result = writeContract({
          address: contractAddresses.burnBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "burnWrapped",
          args: [
            selectedToken!.address as `0x${string}`,
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(fromChain.id),
          ],
        });
      }

      // If writeContract returns undefined (user cancelled), reset loading
      if (!result) {
        setIsLoading(false);
      }
    } catch {
      // Handle error appropriately
      setIsLoading(false);
    }
  };

  const canApprove = () => {
    // Basic validations
    if (!isConnected || !selectedToken || !amount) {
      return false;
    }

    // Only ERC20 tokens need approval
    if (
      selectedToken.address === "0x0000000000000000000000000000000000000000"
    ) {
      return false;
    }

    // Validate amount format
    try {
      const amountBigInt = parseUnits(amount, selectedToken.decimals);

      // Check if amount is greater than 0
      if (amountBigInt <= BigInt(0)) {
        return false;
      }

      return true;
    } catch {
      // Invalid amount format
      return false;
    }
  };

  const canBridge = () => {
    // Basic validations
    if (!isConnected || !selectedToken || !amount || !recipientAddress) {
      return false;
    }

    // Validate recipient address (check for empty string and whitespace)
    const trimmedRecipientAddress = recipientAddress.trim();

    if (!trimmedRecipientAddress || !isAddress(trimmedRecipientAddress)) {
      return false;
    }

    // Check if bridge is paused
    if (isPaused) {
      return false;
    }

    // Check if needs approval first
    if (needsApproval()) {
      return false;
    }

    // Validate amount format and balance
    try {
      const amountBigInt = parseUnits(amount, selectedToken.decimals);

      // Check if amount is greater than 0
      if (amountBigInt <= BigInt(0)) {
        return false;
      }

      // Check if user has sufficient balance
      if (!currentBalance || amountBigInt > currentBalance.value) {
        return false;
      }

      return true;
    } catch {
      // Invalid amount format
      return false;
    }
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
    canApprove: canApprove(),
    canBridge: canBridge(),
    currentBridgeAddress,
    availableTokens,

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
    handleSetOperation,
    handleSwapChains,
    handleMaxAmount,
    handleSetSelfAddress,
    handleApprove,
    handleBridge,
  };
}
