import { addToast } from "@heroui/toast";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatUnits, isAddress } from "viem";
import {
  useAccount,
  useBalance,
  usePublicClient,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { useBridgeApproval } from "./use-bridge-approval";

import { bridgeAbi, contractAddresses } from "@/config/abi";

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
    symbol: "ETH",
    name: "Ethereum",
    decimals: 18, // Fixed to 18 decimals
    icon: "💵",
  },
];

// Wrapped tokens for burn operations
export const wrappedTokens: Token[] = [
  {
    address: "0x75537828f2ce51be7289709686a69cbfdbb714f1", // Wrapped ETH address
    symbol: "wETH",
    name: "Wrapped Ethereum",
    decimals: 18,
    icon: "🔷",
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
  const [isTransactionInProgress, setIsTransactionInProgress] = useState(false);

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
  const publicClient = usePublicClient({
    chainId: fromChain.id,
    // Force fresh client to avoid caching issues
  });
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash: currentHash as `0x${string}` | undefined,
      query: {
        gcTime: 0,
        staleTime: 0,
      },
    });

  // Check if selected token is native ETH
  const isNativeEth = useMemo(
    () => selectedToken?.address === NATIVE_ETH_ADDRESS,
    [selectedToken?.address],
  );

  // Check if selected token is a wrapped token (has real address, not native ETH)
  const isWrappedToken = useMemo(
    () => !!selectedToken && selectedToken.address !== NATIVE_ETH_ADDRESS,
    [selectedToken],
  );

  // Get token balance for ERC20 tokens (including wrapped tokens)
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: address,
    token: isWrappedToken
      ? (selectedToken?.address as `0x${string}`)
      : undefined,
    chainId: fromChain.id,
    blockTag: "latest", // Use latest block to avoid BlockOutOfRangeError
    query: {
      enabled: !!address && !!selectedToken && isWrappedToken,
      retry: 3, // Retry on errors
      retryDelay: 1000, // 1 second delay between retries
      gcTime: 0, // Don't cache to avoid stale block numbers
      staleTime: 0, // Always refetch, don't use stale data
      refetchOnMount: true, // Always refetch when component mounts
      refetchOnWindowFocus: true, // Refetch when window gains focus
    },
  });

  // Get ETH balance for native ETH
  const { refetch: refetchEthBalance } = useBalance({
    address: address,
    chainId: fromChain.id,
    blockTag: "latest", // Use latest block to avoid BlockOutOfRangeError
    query: {
      enabled: !!address,
      retry: 3, // Retry on errors
      retryDelay: 1000, // 1 second delay between retries
      gcTime: 0, // Don't cache to avoid stale block numbers
      staleTime: 0, // Always refetch, don't use stale data
      refetchOnMount: true, // Always refetch when component mounts
      refetchOnWindowFocus: true, // Refetch when window gains focus
    },
  });

  // Get current balance based on selected token
  const currentBalance = useMemo(() => {
    if (isNativeEth) {
      // For native ETH, we don't support it yet, return 0 balance
      return {
        value: BigInt(0),
        decimals: selectedToken?.decimals ?? DECIMAL_PRECISION,
        symbol: selectedToken?.symbol ?? "ETH",
        name: selectedToken?.name ?? "Ethereum",
        formatted: "0",
      } as typeof tokenBalance;
    }

    if (isWrappedToken) {
      // For wrapped tokens (ERC20), return the actual token balance
      return tokenBalance;
    }

    // Default case
    return null;
  }, [isNativeEth, isWrappedToken, selectedToken, tokenBalance]);

  // Get current bridge address based on operation
  const currentBridgeAddress = useMemo(
    () =>
      operation === "lock"
        ? contractAddresses.lockBridge
        : contractAddresses.burnBridge,
    [operation],
  );

  // Use separate approval hook (after currentBridgeAddress is defined)
  const {
    needsApproval: needsTokenApproval,
    isApproving,
    isConfirmed: isApprovalConfirmed,
    hash: approvalHash,
    approve,
    refreshAllowance,
  } = useBridgeApproval({
    token: selectedToken || undefined,
    amount,
    spenderAddress: currentBridgeAddress,
    chainId: fromChain.id,
  });

  // Refresh allowance is now handled by the approval hook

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

  // Check if lock bridge is paused
  const { data: isLockBridgePaused } = useReadContract({
    address: contractAddresses.lockBridge as `0x${string}`,
    abi: bridgeAbi,
    functionName: "paused",
    blockTag: "latest",
    query: {
      gcTime: 0,
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
    },
  });

  // Check if burn bridge is paused
  const { data: isBurnBridgePaused } = useReadContract({
    address: contractAddresses.burnBridge as `0x${string}`,
    abi: bridgeAbi,
    functionName: "paused",
    blockTag: "latest",
    query: {
      gcTime: 0,
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
    },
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

  // Handle page visibility changes to prevent duplicate transactions
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && (isPending || isConfirming || isLoading)) {
        // Page is hidden and transaction is in progress
        if (typeof window !== "undefined") {
          // eslint-disable-next-line no-console
          console.log("Page hidden during transaction - preventing duplicate");
        }
      } else if (!document.hidden && isTransactionInProgress) {
        // Page is visible again and transaction was in progress
        if (typeof window !== "undefined") {
          // eslint-disable-next-line no-console
          console.log("Page visible again - checking transaction status");
        }
      } else if (!document.hidden && selectedToken && isWrappedToken) {
        // Page is visible again - refresh allowance to get latest state
        if (typeof window !== "undefined") {
          // eslint-disable-next-line no-console
          console.log("Page visible again - refreshing allowance");
        }
        setTimeout(() => {
          refreshAllowance();
        }, 200);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [
    isPending,
    isConfirming,
    isLoading,
    isTransactionInProgress,
    selectedToken,
    isWrappedToken,
    refreshAllowance,
  ]);

  // Reset states when context changes (but preserve transaction state)
  useEffect(() => {
    if (selectedToken) {
      setAmount("");
    }
    // Only reset transaction state if no transaction is in progress and not just switching tabs
    // Don't reset hash if transaction is still pending or confirming
    if (
      !isTransactionInProgress &&
      !isPending &&
      !isConfirming &&
      !currentHash
    ) {
      setLastProcessedHash(null);
    }
  }, [
    selectedToken?.address,
    fromChain.id,
    toChain.id,
    operation,
    isTransactionInProgress,
    isPending,
    isConfirming,
    currentHash,
  ]);

  // Reset transaction states when chain changes
  useEffect(() => {
    // Reset all transaction-related states when fromChain changes
    setCurrentHash(null);
    setLastProcessedHash(null);
    setIsTransactionInProgress(false);
    setIsLoading(false);
    // Also reset selected token and form data when chain changes
    setSelectedToken(null);
    setAmount("");
    setRecipientAddress("");
  }, [fromChain.id]);

  // Sync currentHash with wagmi hash and update transaction state
  useEffect(() => {
    setCurrentHash(hash || null);
    setIsTransactionInProgress(!!hash);
  }, [hash]);

  // Reset loading state when transaction is completed, failed, or cancelled
  useEffect(() => {
    if (isConfirmed || (currentHash && !isPending && !isConfirming)) {
      setIsLoading(false);
      setIsTransactionInProgress(false);

      // Refetch balances after transaction completion
      if (isConfirmed && currentHash && currentHash !== lastProcessedHash) {
        // Always refetch ETH balance
        refetchEthBalance();

        // Refetch token balance if it's a wrapped token (ERC20)
        if (isWrappedToken) {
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

  // Clear transaction hash after a delay when transaction is completed
  useEffect(() => {
    if (isConfirmed && currentHash) {
      const timer = setTimeout(() => {
        setCurrentHash(null);
        setLastProcessedHash(null);
      }, 5000); // Clear after 5 seconds

      return () => clearTimeout(timer);
    }
  }, [isConfirmed, currentHash]);

  // Reset loading state when user cancels transaction (isPending becomes false without currentHash)
  useEffect(() => {
    if (!isPending && !currentHash && isLoading) {
      setIsLoading(false);
      setIsTransactionInProgress(false);
    }
  }, [isPending, currentHash, isLoading]);

  // Refresh allowance after approval is confirmed
  useEffect(() => {
    if (isApprovalConfirmed) {
      // Immediately refresh allowance
      refreshAllowance();
      setIsLoading(false); // Reset loading state after approval
      setIsTransactionInProgress(false); // Reset transaction state

      // Show success toast for approval
      addToast({
        title: "Approval Successful!",
        description: `Successfully approved ${selectedToken?.symbol} for bridge contract`,
        color: "success",
        shouldShowTimeoutProgress: true,
      });
    }
  }, [isApprovalConfirmed, refreshAllowance, selectedToken?.symbol]);

  // Clear approval hash after a delay when approval is completed
  useEffect(() => {
    if (isApprovalConfirmed && approvalHash) {
      const timer = setTimeout(() => {
        // Note: We can't directly clear approvalHash as it comes from the approval hook
        // The approval hook will handle clearing its own state
      }, 5000); // Clear after 5 seconds

      return () => clearTimeout(timer);
    }
  }, [isApprovalConfirmed, approvalHash]);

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
    const tokenRefresh = isWrappedToken
      ? refetchTokenBalance()
      : Promise.resolve();

    await Promise.all([ethRefresh, tokenRefresh]);

    if (typeof window !== "undefined") {
      // eslint-disable-next-line no-console
      console.log("Balances refreshed manually");
    }
  }, [isWrappedToken, refetchEthBalance, refetchTokenBalance]);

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
    if (!selectedToken || !amount || isNativeEth || !isWrappedToken) {
      return false;
    }

    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      // First check if user has sufficient balance
      if (!currentBalance || amountBigInt > currentBalance.value) {
        return false; // Don't show approve if insufficient balance
      }

      // Use the approval hook's needsApproval result directly
      return needsTokenApproval;
    } catch {
      return false;
    }
  }, [
    selectedToken,
    amount,
    isNativeEth,
    isWrappedToken,
    needsTokenApproval,
    currentBalance,
    calculateTokenAmount,
  ]);

  const handleApprove = useCallback(async () => {
    if (typeof window !== "undefined") {
      // eslint-disable-next-line no-console
      console.log("handleApprove called:", {
        selectedToken: selectedToken?.symbol,
        amount,
        isTransactionInProgress,
        isPending,
        isConfirming,
        currentBalance: currentBalance?.formatted,
        canApprove: canApprove(),
        needsApproval: needsApproval(),
      });
    }

    if (!selectedToken || !amount) return;

    // Prevent duplicate transactions
    if (isTransactionInProgress || isPending || isConfirming) {
      addToast({
        title: "Transaction In Progress",
        description: "Please wait for the current transaction to complete.",
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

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
      setIsTransactionInProgress(true);

      if (typeof window !== "undefined") {
        // eslint-disable-next-line no-console
        console.log("Calling approve()...");
      }

      await approve();

      if (typeof window !== "undefined") {
        // eslint-disable-next-line no-console
        console.log("approve() completed successfully");
      }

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
      setIsTransactionInProgress(false);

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
    currentBalance,
    approve,
    isTransactionInProgress,
    isPending,
    isConfirming,
  ]);

  const handleBridge = useCallback(async () => {
    // Prevent duplicate transactions
    if (isTransactionInProgress || isPending || isConfirming) {
      addToast({
        title: "Transaction In Progress",
        description: "Please wait for the current transaction to complete.",
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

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
      setIsTransactionInProgress(true);

      const amountBigInt = calculateTokenAmount(
        amount,
        selectedToken!.decimals,
      );

      // Estimate gas first to avoid MetaMask errors
      let gasEstimate: bigint | undefined;
      const contractAddress =
        operation === "lock"
          ? (contractAddresses.lockBridge as `0x${string}`)
          : (contractAddresses.burnBridge as `0x${string}`);
      const functionName = operation === "lock" ? "lock" : "burnWrapped";
      const targetChainId =
        operation === "lock" ? BigInt(toChain.id) : BigInt(fromChain.id);

      if (publicClient) {
        try {
          gasEstimate = await publicClient.estimateContractGas({
            address: contractAddress,
            abi: bridgeAbi,
            functionName: functionName as any,
            args: [
              selectedToken!.address as `0x${string}`,
              amountBigInt,
              recipientAddress as `0x${string}`,
              targetChainId,
            ],
            account: address,
            blockTag: "latest", // Use latest block to avoid BlockOutOfRangeError
          });

          if (typeof window !== "undefined") {
            // eslint-disable-next-line no-console
            console.log(
              `Gas estimate for ${operation}:`,
              gasEstimate.toString(),
            );
          }
        } catch (gasError: any) {
          console.warn(
            `Gas estimation failed for ${operation}, proceeding without estimate:`,
            gasError,
          );

          // Handle BlockOutOfRangeError specifically
          if (gasError?.message?.includes("BlockOutOfRangeError")) {
            console.warn(
              "BlockOutOfRangeError in gas estimation, this indicates chain reset or RPC issues",
            );
          }
        }
      }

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
          chainId: fromChain.id,
          // Add gas buffer if estimate is available
          ...(gasEstimate && { gas: gasEstimate + gasEstimate / BigInt(10) }), // 10% buffer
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
          chainId: fromChain.id,
          // Add gas buffer if estimate is available
          ...(gasEstimate && { gas: gasEstimate + gasEstimate / BigInt(10) }), // 10% buffer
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
      setIsTransactionInProgress(false);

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
    publicClient,
    address,
    isTransactionInProgress,
    isPending,
    isConfirming,
  ]);

  const canApprove = useCallback(() => {
    // Basic validations
    if (!isConnected || !selectedToken || !amount) {
      return false;
    }

    // Only wrapped tokens (ERC20) need approval
    if (isNativeEth || !isWrappedToken) {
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
    isNativeEth,
    isWrappedToken,
    currentBalance,
  ]);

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

    // Only check approval if balance is sufficient
    if (selectedToken && amount && currentBalance && isWrappedToken) {
      try {
        const amountBigInt = calculateTokenAmount(
          amount,
          selectedToken.decimals,
        );

        // Only check approval if user has sufficient balance
        if (amountBigInt <= currentBalance.value && needsApproval()) {
          issues.push("Token approval required");
        }
      } catch {
        // Invalid amount format already handled above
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
    currentBalance,
    calculateTokenAmount,
    isNativeEth,
    isWrappedToken,
    needsApproval,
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

    // Validate amount format and balance first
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

      // Only check approval if balance is sufficient
      if (needsApproval()) {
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
    currentBalance,
    calculateTokenAmount,
    needsApproval,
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
    isTransactionInProgress,

    // Computed
    currentBalance,
    isPaused,
    isNativeEth,
    isWrappedToken,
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

    // Approval state
    isApproving,
    isApprovalConfirmed,
    approvalHash,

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
