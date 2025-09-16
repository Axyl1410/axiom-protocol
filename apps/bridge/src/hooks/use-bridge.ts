import { addToast } from "@heroui/toast";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatUnits, isAddress } from "viem";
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
  iconUrl: string;
  iconBackground: string;
}

export interface Token {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
}

// Constants
const NATIVE_ETH_ADDRESS = "0x0000000000000000000000000000000000000000";
const GAS_RESERVE_ETH = 1;
const SCIENTIFIC_NOTATION_THRESHOLD = 0.000001;
const DECIMAL_PRECISION = 18;

// Error codes
const USER_REJECTION_ERROR_CODE = 4001;

// Helper function to check if error is user rejection
const isUserRejectionError = (error: any): boolean => {
  const errorMessage = error?.message || error?.toString() || "";

  return (
    errorMessage.includes("User rejected") ||
    errorMessage.includes("user rejected") ||
    errorMessage.includes("User denied") ||
    errorMessage.includes("user denied") ||
    errorMessage.includes("Transaction rejected") ||
    error?.code === USER_REJECTION_ERROR_CODE
  );
};

export const chains: Chain[] = [
  {
    id: Number(process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001),
    name: "Ethereum",
    icon: "🟩",
    iconUrl: "/eth.png",
    iconBackground: "#fff",
  },
  {
    id: Number(process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002),
    name: "Pione Zero",
    icon: "🟦",
    iconUrl: "/pzo.png",
    iconBackground: "#fff",
  },
];

export const tokens: Token[] = [
  {
    address: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // ERC20 token address
    symbol: "USDC",
    name: "USD Coin",
    decimals: 18, // Fixed to 18 decimals
    icon: "💵",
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
    decimals: 18,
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
  const [isLoading, setIsLoading] = useState(false);
  const [lastProcessedHash, setLastProcessedHash] = useState<string | null>(
    null,
  );
  const [currentHash, setCurrentHash] = useState<string | null>(null);

  // Memoized values
  const sourceChainId = useMemo(
    () => Number(process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001),
    [],
  );
  const targetChainId = useMemo(
    () => Number(process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002),
    [],
  );

  // Automatically determine operation based on fromChain
  // Source chain (5001) = lock, Target chain (5002) = burn
  const operation: "lock" | "burn" = useMemo(
    () => (fromChain.id === sourceChainId ? "lock" : "burn"),
    [fromChain.id, sourceChainId],
  );

  // Automatically update toChain when fromChain changes
  useEffect(() => {
    if (fromChain.id === sourceChainId) {
      // If from is source, to should be target
      const targetChain = chains.find((c) => c.id === targetChainId);

      if (targetChain && toChain.id !== targetChainId) {
        setToChain(targetChain);
      }
    } else if (fromChain.id === targetChainId) {
      // If from is target, to should be source
      const sourceChain = chains.find((c) => c.id === sourceChainId);

      if (sourceChain && toChain.id !== sourceChainId) {
        setToChain(sourceChain);
      }
    }
  }, [fromChain, toChain, sourceChainId, targetChainId]);

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash: currentHash as `0x${string}` | undefined,
    });

  // Check if selected token is native ETH
  const isNativeEth = useMemo(
    () => selectedToken?.address === NATIVE_ETH_ADDRESS,
    [selectedToken?.address],
  );

  // Get token balance for ERC20 tokens
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: address,
    token: !isNativeEth ? (selectedToken?.address as `0x${string}`) : undefined,
    query: {
      enabled: !!address && !!selectedToken && !isNativeEth,
    },
  });

  // Get ETH balance for native ETH
  const { refetch: refetchEthBalance } = useBalance({
    address: address,
    query: {
      enabled: !!address,
    },
  });

  // Get current balance based on selected token
  const currentBalance = useMemo(() => {
    if (isNativeEth) {
      return {
        value: BigInt(0),
        decimals: selectedToken?.decimals ?? DECIMAL_PRECISION,
        symbol: selectedToken?.symbol ?? "ETH",
        name: selectedToken?.name ?? "Ethereum",
        formatted: "0",
      } as typeof tokenBalance;
    }

    return tokenBalance;
  }, [isNativeEth, selectedToken, tokenBalance]);

  // Get current bridge address based on operation
  const currentBridgeAddress = useMemo(
    () =>
      operation === "lock"
        ? contractAddresses.lockBridge
        : contractAddresses.burnBridge,
    [operation],
  );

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
  const isPaused = useMemo(
    () => (operation === "lock" ? isLockBridgePaused : isBurnBridgePaused),
    [operation, isLockBridgePaused, isBurnBridgePaused],
  );

  // Get available tokens based on operation
  const availableTokens = useMemo(
    () => (operation === "lock" ? tokens : wrappedTokens),
    [operation],
  );

  // Reset states when context changes
  useEffect(() => {
    if (selectedToken) {
      setAmount("");
    }
    setLastProcessedHash(null);
    setCurrentHash(null);
  }, [selectedToken?.address, fromChain.id, toChain.id, operation]);

  // Sync currentHash with wagmi hash
  useEffect(() => {
    setCurrentHash(hash || null);
  }, [hash]);

  // Reset loading state when transaction is completed, failed, or cancelled
  useEffect(() => {
    if (isConfirmed || (currentHash && !isPending && !isConfirming)) {
      setIsLoading(false);

      // Refetch balances after transaction completion
      if (isConfirmed && currentHash && currentHash !== lastProcessedHash) {
        // Always refetch ETH balance
        refetchEthBalance();

        // Refetch token balance if it's an ERC20 token
        if (
          selectedToken?.address !==
          "0x0000000000000000000000000000000000000000"
        ) {
          refetchTokenBalance();
        }

        if (typeof window !== "undefined") {
          // eslint-disable-next-line no-console
          console.log("Transaction confirmed - refreshing balances");
        }

        // Show success toast only for NEW transactions
        addToast({
          title: `${operation === "lock" ? "Lock" : "Burn"} Successful!`,
          description: `Successfully ${operation === "lock" ? "locked" : "burned"} ${amount} ${selectedToken?.symbol} on ${operation === "lock" ? fromChain.name : fromChain.name}`,
          color: "success",
          shouldShowTimeoutProgress: true,
        });

        // Mark this hash as processed
        setLastProcessedHash(currentHash);
      }
    }
  }, [
    isConfirmed,
    currentHash,
    isPending,
    isConfirming,
    lastProcessedHash,
    refetchEthBalance,
    refetchTokenBalance,
    selectedToken?.address,
    operation,
    amount,
    fromChain.name,
    setLastProcessedHash,
  ]);

  // Reset loading state when user cancels transaction (isPending becomes false without currentHash)
  useEffect(() => {
    if (!isPending && !currentHash && isLoading) {
      setIsLoading(false);
    }
  }, [isPending, currentHash, isLoading]);

  // Get token allowance for current bridge if ERC20
  const { data: allowance } = useReadContract({
    address: selectedToken?.address as `0x${string}`,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address!, currentBridgeAddress as `0x${string}`],
    query: {
      enabled: !isNativeEth && !!address && !!selectedToken,
    },
  });

  const handleSwapChains = useCallback(() => {
    setFromChain(toChain);
    setToChain(fromChain);
  }, [fromChain, toChain]);

  // Custom setter for fromChain that auto-updates toChain
  const handleFromChainChange = useCallback((chain: Chain) => {
    setFromChain(chain);
    // The useEffect will handle updating toChain automatically
  }, []);

  // Custom setter for toChain that auto-updates fromChain
  const handleToChainChange = useCallback(
    (chain: Chain) => {
      setToChain(chain);

      // Update fromChain to be the opposite of toChain
      if (chain.id === sourceChainId) {
        // If to is source, from should be target
        const targetChain = chains.find((c) => c.id === targetChainId);

        if (targetChain && fromChain.id !== targetChainId) {
          setFromChain(targetChain);
        }
      } else if (chain.id === targetChainId) {
        // If to is target, from should be source
        const sourceChain = chains.find((c) => c.id === sourceChainId);

        if (sourceChain && fromChain.id !== sourceChainId) {
          setFromChain(sourceChain);
        }
      }
    },
    [fromChain, sourceChainId, targetChainId],
  );

  const handleMaxAmount = useCallback(async () => {
    if (!selectedToken) {
      return;
    }

    // Refetch balance to ensure we have the latest data
    const refreshedBalance = isNativeEth
      ? await refetchEthBalance()
      : await refetchTokenBalance();

    const relevantBalance = refreshedBalance.data;

    if (relevantBalance && relevantBalance.value > BigInt(0)) {
      const balanceInUnits = Number(
        formatUnits(relevantBalance.value, relevantBalance.decimals),
      );

      const maxAmount = Math.max(0, balanceInUnits - GAS_RESERVE_ETH);

      // Format to avoid scientific notation for small numbers
      const formattedAmount =
        maxAmount < SCIENTIFIC_NOTATION_THRESHOLD
          ? maxAmount.toFixed(DECIMAL_PRECISION).replace(/\.?0+$/, "")
          : maxAmount.toString();

      setAmount(formattedAmount);
    } else {
      setAmount("0");
    }
  }, [selectedToken, isNativeEth, refetchEthBalance, refetchTokenBalance]);

  const handleSetSelfAddress = useCallback(() => {
    if (address) {
      setRecipientAddress(address);
    }
  }, [address]);

  const refreshBalances = useCallback(async () => {
    // Refresh both ETH and token balances
    const ethRefresh = refetchEthBalance();
    const tokenRefresh = !isNativeEth
      ? refetchTokenBalance()
      : Promise.resolve();

    await Promise.all([ethRefresh, tokenRefresh]);

    if (typeof window !== "undefined") {
      // eslint-disable-next-line no-console
      console.log("Balances refreshed manually");
    }
  }, [isNativeEth, refetchEthBalance, refetchTokenBalance]);

  // Handle token reset when operation changes (determined by chain selection)
  useEffect(() => {
    if (
      selectedToken &&
      !availableTokens.find((t) => t.address === selectedToken.address)
    ) {
      setSelectedToken(null);
      setAmount("");
    }
  }, [operation, selectedToken, availableTokens]);

  const needsApproval = useCallback(() => {
    if (!selectedToken || !amount || isNativeEth) {
      return false;
    }

    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      // First check if user has sufficient balance
      if (!currentBalance || amountBigInt > currentBalance.value) {
        return false; // Don't show approve if insufficient balance
      }

      // Then check if approval is needed
      return !allowance || allowance < amountBigInt;
    } catch {
      return false;
    }
  }, [selectedToken, amount, isNativeEth, allowance, currentBalance]);

  const handleApprove = useCallback(async () => {
    if (!selectedToken || !amount) return;

    // Check balance before approving
    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      if (!currentBalance || amountBigInt > currentBalance.value) {
        addToast({
          title: "Insufficient Balance",
          description: `You don't have enough ${selectedToken.symbol} tokens.`,
          color: "warning",
          shouldShowTimeoutProgress: true,
        });

        return;
      }
    } catch {
      addToast({
        title: "Invalid Amount",
        description: "Please enter a valid amount.",
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

    try {
      setIsLoading(true);
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      await writeContract({
        address: selectedToken.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "approve",
        args: [currentBridgeAddress as `0x${string}`, amountBigInt],
      });

      // Show pending toast when approval is submitted
      addToast({
        title: "Approval Transaction Submitted",
        description: `Approving ${selectedToken.symbol} for bridge contract...`,
        color: "primary",
        shouldShowTimeoutProgress: true,
      });
    } catch (error: any) {
      // Handle error appropriately
      setIsLoading(false);

      const isUserRejection = isUserRejectionError(error);

      if (isUserRejection) {
        // eslint-disable-next-line no-console
        console.log("Approval cancelled by user");

        addToast({
          title: "Approval Cancelled",
          description: "You cancelled the token approval.",
          color: "default",
          shouldShowTimeoutProgress: true,
        });
      } else {
        // eslint-disable-next-line no-console
        console.error("Approval transaction error:", error);

        addToast({
          title: "Approval Failed",
          description: `Failed to approve ${selectedToken?.symbol}. Please try again.`,
          color: "danger",
          shouldShowTimeoutProgress: true,
        });
      }
    }
  }, [
    selectedToken,
    amount,
    currentBridgeAddress,
    currentBalance,
    writeContract,
  ]);

  const handleBridge = useCallback(async () => {
    // Validation before proceeding
    const validationIssues = validateTransaction();

    if (validationIssues.length > 0) {
      // eslint-disable-next-line no-console
      console.error("Bridge validation failed:", validationIssues);

      addToast({
        title: "Validation Error",
        description: validationIssues.join(", "),
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

    try {
      setIsLoading(true);

      const amountBigInt = calculateTokenAmount(
        amount,
        selectedToken!.decimals,
      );

      if (operation === "lock") {
        // Lock tokens on lock bridge
        await writeContract({
          address: contractAddresses.lockBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "lock",
          args: [
            selectedToken!.address as `0x${string}`,
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(toChain.id),
          ],
        });
      } else {
        // Burn wrapped tokens on burn bridge
        await writeContract({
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

      // Show pending toast when transaction is submitted
      addToast({
        title: `${operation === "lock" ? "Lock" : "Burn"} Transaction Submitted`,
        description: `Your ${operation === "lock" ? "lock" : "burn"} transaction is being processed...`,
        color: "primary",
        shouldShowTimeoutProgress: true,
      });
    } catch (error: any) {
      // Handle error appropriately
      setIsLoading(false);

      const isUserRejection = isUserRejectionError(error);

      if (isUserRejection) {
        // eslint-disable-next-line no-console
        console.log("Transaction cancelled by user");

        addToast({
          title: "Transaction Cancelled",
          description: "You cancelled the transaction.",
          color: "default",
          shouldShowTimeoutProgress: true,
        });
      } else {
        // eslint-disable-next-line no-console
        console.error("Bridge transaction error:", error);

        addToast({
          title: `${operation === "lock" ? "Lock" : "Burn"} Failed`,
          description: `Failed to ${operation === "lock" ? "lock" : "burn"} ${selectedToken?.symbol}. Please try again.`,
          color: "danger",
          shouldShowTimeoutProgress: true,
        });
      }
    }
  }, [
    amount,
    selectedToken,
    recipientAddress,
    operation,
    toChain.id,
    fromChain.id,
    writeContract,
  ]);

  const canApprove = useCallback(() => {
    // Basic validations
    if (!isConnected || !selectedToken || !amount) {
      return false;
    }

    // Only ERC20 tokens need approval
    if (isNativeEth) {
      return false;
    }

    // Validate amount format and balance
    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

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
  }, [isConnected, selectedToken, amount, isNativeEth, currentBalance]);

  // Helper function to calculate amount using the correct formula
  const calculateTokenAmount = useCallback(
    (inputAmount: string, decimals: number): bigint => {
      // For your system: const amountRaw = 10n * 10n ** BigInt(decimals)
      // This means if user inputs "10", it becomes 10 * 10^18 for 18 decimals
      const baseAmount = BigInt(Math.floor(parseFloat(inputAmount)));

      // Calculate 10^decimals using string multiplication since BigInt exponentiation requires ES2016+
      let decimalMultiplier = BigInt(1);

      for (let i = 0; i < decimals; i++) {
        decimalMultiplier *= BigInt(10);
      }

      const amountRaw = baseAmount * decimalMultiplier;

      return amountRaw;
    },
    [],
  );

  const validateTransaction = useCallback(() => {
    const issues: string[] = [];

    const validationRules = [
      // General checks
      { condition: !isConnected, message: "Wallet not connected" },
      { condition: !selectedToken, message: "No token selected" },
      {
        condition: !amount || parseFloat(amount) <= 0,
        message: "Invalid amount",
      },
      {
        condition: !recipientAddress || !isAddress(recipientAddress.trim()),
        message: "Invalid recipient address",
      },

      // Chain validation
      {
        condition: operation === "lock" && fromChain.id !== sourceChainId,
        message: `Lock operations must be performed on source chain (${sourceChainId}), but current fromChain is ${fromChain.id}`,
      },
      {
        condition: operation === "burn" && fromChain.id !== targetChainId,
        message: `Burn operations must be performed on target chain (${targetChainId}), but current fromChain is ${fromChain.id}`,
      },

      // Bridge status
      {
        condition: isPaused,
        message: `${operation === "lock" ? "Lock" : "Burn"} bridge is paused`,
      },

      // Balance and Allowance checks
      { condition: needsApproval(), message: "Token approval required" },
    ];

    validationRules.forEach((rule) => {
      if (rule.condition) {
        issues.push(rule.message);
      }
    });

    // Handle balance check separately due to try/catch
    if (selectedToken && amount && currentBalance) {
      try {
        const amountBigInt = calculateTokenAmount(
          amount,
          selectedToken.decimals,
        );

        if (amountBigInt > currentBalance.value) {
          issues.push(
            `Insufficient balance. Required: ${amount} ${selectedToken.symbol}, Available: ${formatUnits(currentBalance.value, currentBalance.decimals)}`,
          );
        }
      } catch {
        issues.push("Invalid amount format");
      }
    }

    return issues;
  }, [
    isConnected,
    selectedToken,
    amount,
    recipientAddress,
    operation,
    fromChain.id,
    sourceChainId,
    targetChainId,
    isPaused,
    needsApproval,
    currentBalance,
    calculateTokenAmount,
  ]);

  const canBridge = useCallback(() => {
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
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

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
  }, [
    isConnected,
    selectedToken,
    amount,
    recipientAddress,
    isPaused,
    needsApproval,
    currentBalance,
    calculateTokenAmount,
  ]);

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
    validateTransaction,
    calculateTokenAmount,

    // Bridge status
    isLockBridgePaused,
    isBurnBridgePaused,

    // Transaction state
    hash: currentHash,
    isPending,
    isConfirming,
    isConfirmed,

    // Actions
    setFromChain,
    setToChain,
    handleFromChainChange,
    handleToChainChange,
    setSelectedToken,
    setAmount,
    setRecipientAddress,
    handleSwapChains,
    handleMaxAmount,
    handleSetSelfAddress,
    handleApprove,
    handleBridge,
    refreshBalances,
  };
}
