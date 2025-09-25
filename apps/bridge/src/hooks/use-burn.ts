import { addToast } from "@heroui/toast";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatUnits, isAddress } from "viem";
import {
  useAccount,
  useBalance,
  usePublicClient,
  useReadContract,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { useBurnApproval } from "./use-burn-approval";

import { bridgeAbi, contractAddresses } from "@/config/abi";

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

// Burn operations always happen on chain 5002 (target chain)
const BURN_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002,
);
const SOURCE_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001,
);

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

// Available tokens for burn operations (wrapped tokens on target chain)
export const burnTokens: Token[] = [
  {
    address: "0x75537828f2ce51be7289709686a69cbfdbb714f1", // Wrapped ETH address
    symbol: "wETH",
    name: "Wrapped Ethereum",
    decimals: 18,
    icon: "🔷",
  },
];

// Original token address for burn operations (needed for burnWrapped function)
const ORIGINAL_TOKEN_ADDRESS = "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512";

interface UseBurnProps {
  selectedToken: Token | null;
  amount: string;
  recipientAddress: string;
  sourceChainId?: number;
}

export function useBurn({
  selectedToken,
  amount,
  recipientAddress,
  sourceChainId = SOURCE_CHAIN_ID,
}: UseBurnProps) {
  const { address, isConnected, chainId: connectedChainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const [isLoading, setIsLoading] = useState(false);
  const [isTransactionInProgress, setIsTransactionInProgress] = useState(false);
  const [isSwitchingChain, setIsSwitchingChain] = useState(false);

  const publicClient = usePublicClient({
    chainId: BURN_CHAIN_ID,
  });

  const {
    writeContract,
    data: hash,
    isPending,
    reset: resetWrite,
  } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash: hash as `0x${string}` | undefined,
      chainId: BURN_CHAIN_ID,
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

  // Get token balance for ERC20 tokens (wrapped tokens)
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: address,
    token: isWrappedToken
      ? (selectedToken?.address as `0x${string}`)
      : undefined,
    chainId: BURN_CHAIN_ID,
    blockTag: "latest",
    query: {
      enabled: !!address && !!selectedToken && isWrappedToken,
      retry: 3,
      retryDelay: 1000,
      gcTime: 0,
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
    },
  });

  // Get ETH balance for native ETH
  const { refetch: refetchEthBalance } = useBalance({
    address: address,
    chainId: BURN_CHAIN_ID,
    blockTag: "latest",
    query: {
      enabled: !!address,
      retry: 3,
      retryDelay: 1000,
      gcTime: 0,
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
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

    return null;
  }, [isNativeEth, isWrappedToken, selectedToken, tokenBalance]);

  // Use burn approval hook
  const {
    needsApproval: needsTokenApproval,
    isApproving,
    isConfirmed: isApprovalConfirmed,
    hash: approvalHash,
    approve,
    refreshAllowance,
    isSwitchingChain: isApprovalSwitchingChain,
  } = useBurnApproval({
    token: selectedToken || undefined,
    amount,
    spenderAddress: contractAddresses.burnBridge,
  });

  // Helper function to calculate amount using the correct formula
  const calculateTokenAmount = useCallback(
    (inputAmount: string, decimals: number): bigint => {
      const baseAmount = BigInt(Math.floor(parseFloat(inputAmount)));

      let decimalMultiplier = BigInt(1);

      for (let i = 0; i < decimals; i++) {
        decimalMultiplier *= BigInt(10);
      }

      const amountRaw = baseAmount * decimalMultiplier;

      return amountRaw;
    },
    [],
  );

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

  // Sync transaction state
  useEffect(() => {
    setIsTransactionInProgress(!!hash);
  }, [hash]);

  // Reset transaction states when chain changes
  useEffect(() => {
    if (connectedChainId !== BURN_CHAIN_ID) {
      setIsLoading(false);
      setIsTransactionInProgress(false);
      setIsSwitchingChain(false);
      resetWrite(); // Reset hash and isConfirmed
      if (typeof window !== "undefined") {
        console.log("Burn: Resetting transaction states due to chain change");
      }
    }
  }, [connectedChainId, BURN_CHAIN_ID, resetWrite]);

  // Reset transaction states when token changes
  useEffect(() => {
    setIsLoading(false);
    setIsTransactionInProgress(false);
    resetWrite(); // Reset hash and isConfirmed
    if (typeof window !== "undefined") {
      console.log("Burn: Resetting transaction states due to token change");
    }
  }, [selectedToken?.address, resetWrite]);

  // Reset transaction states on mount to avoid stale toasts
  useEffect(() => {
    setIsLoading(false);
    setIsTransactionInProgress(false);
    setIsSwitchingChain(false);
    resetWrite(); // Reset hash and isConfirmed
    if (typeof window !== "undefined") {
      console.log("Burn: Resetting transaction states on mount");
    }
  }, [resetWrite]);

  // Reset transaction states when window regains focus to avoid stale toasts
  useEffect(() => {
    const handleFocus = () => {
      setIsLoading(false);
      setIsTransactionInProgress(false);
      setIsSwitchingChain(false);
      resetWrite(); // Reset hash and isConfirmed
      if (typeof window !== "undefined") {
        console.log("Burn: Resetting transaction states on window focus");
      }
    };

    window.addEventListener("focus", handleFocus);

    return () => window.removeEventListener("focus", handleFocus);
  }, [resetWrite]);

  // Reset loading state when transaction is completed, failed, or cancelled
  useEffect(() => {
    if (isConfirmed || (hash && !isPending && !isConfirming)) {
      setIsLoading(false);
      setIsTransactionInProgress(false);

      // Refetch balances after transaction completion
      if (isConfirmed && hash) {
        refetchEthBalance();

        if (isWrappedToken) {
          refetchTokenBalance();
        }

        if (typeof window !== "undefined") {
          console.log("Burn transaction confirmed - refreshing balances");
        }

        if (!selectedToken?.symbol || !amount) {
          return;
        }

        // Show success toast
        addToast({
          title: "Burn Successful!",
          description: `Successfully burned ${amount} ${selectedToken.symbol} on target chain`,
          color: "success",
          shouldShowTimeoutProgress: true,
        });
      }
    }
  }, [
    isConfirmed,
    hash,
    isPending,
    isConfirming,
    refetchEthBalance,
    refetchTokenBalance,
    selectedToken?.symbol,
    amount,
    isWrappedToken,
  ]);

  // Refresh allowance after approval is confirmed
  useEffect(() => {
    if (isApprovalConfirmed) {
      refreshAllowance();
      setIsLoading(false);
      setIsTransactionInProgress(false);

      if (!selectedToken?.symbol) {
        return;
      }

      addToast({
        title: "Approval Successful!",
        description: `Successfully approved ${selectedToken.symbol} for burn bridge contract`,
        color: "success",
        shouldShowTimeoutProgress: true,
      });
    }
  }, [isApprovalConfirmed, refreshAllowance, selectedToken?.symbol]);

  const needsApproval = useCallback(() => {
    if (!selectedToken || !amount || isNativeEth || !isWrappedToken) {
      return false;
    }

    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      if (!currentBalance || amountBigInt > currentBalance.value) {
        return false;
      }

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
      console.log("handleBurnApprove called:", {
        selectedToken: selectedToken?.symbol,
        amount,
        isTransactionInProgress,
        isPending,
        isConfirming,
        currentBalance: currentBalance?.formatted,
        needsApproval: needsApproval(),
      });
    }

    if (!selectedToken || !amount) return;

    if (isTransactionInProgress || isPending || isConfirming) {
      addToast({
        title: "Transaction In Progress",
        description: "Please wait for the current transaction to complete.",
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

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
        console.log("Calling burn approve()...");
      }

      await approve();

      if (typeof window !== "undefined") {
        console.log("Burn approve() completed successfully");
      }

      addToast({
        title: "Approval Transaction Submitted",
        description: `Approving ${selectedToken.symbol} for burn bridge contract...`,
        color: "primary",
        shouldShowTimeoutProgress: true,
      });
    } catch (error: any) {
      setIsLoading(false);
      setIsTransactionInProgress(false);
      setIsSwitchingChain(false);

      const isUserRejection = isUserRejectionError(error);

      if (isUserRejection) {
        console.log("Burn approval cancelled by user");

        addToast({
          title: "Approval Cancelled",
          description: "You cancelled the token approval.",
          color: "default",
          shouldShowTimeoutProgress: true,
        });
      } else {
        console.error("Burn approval transaction error:", error);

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
    calculateTokenAmount,
  ]);

  const handleBurn = useCallback(async () => {
    if (isTransactionInProgress || isPending || isConfirming) {
      addToast({
        title: "Transaction In Progress",
        description: "Please wait for the current transaction to complete.",
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

    // Validation
    const issues: string[] = [];

    if (!isConnected) issues.push("Wallet not connected");
    if (!selectedToken) issues.push("No token selected");
    if (!amount || parseFloat(amount) <= 0) issues.push("Invalid amount");
    if (!recipientAddress || !isAddress(recipientAddress.trim())) {
      issues.push("Invalid recipient address");
    }
    if (isBurnBridgePaused) issues.push("Burn bridge is paused");

    // Balance check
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

    // Approval check
    if (selectedToken && amount && currentBalance && isWrappedToken) {
      try {
        const amountBigInt = calculateTokenAmount(
          amount,
          selectedToken.decimals,
        );

        if (amountBigInt <= currentBalance.value && needsApproval()) {
          issues.push("Token approval required");
        }
      } catch {
        // Invalid amount format already handled above
      }
    }

    if (issues.length > 0) {
      console.error("Burn validation failed:", issues);
      addToast({
        title: "Validation Error",
        description: issues.join(", "),
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

    try {
      // Check if we need to switch to burn chain (5002)
      if (connectedChainId !== BURN_CHAIN_ID) {
        if (typeof window !== "undefined") {
          console.log(
            "Burn chain mismatch detected, switching from",
            connectedChainId,
            "to",
            BURN_CHAIN_ID,
          );
        }

        if (!switchChain) {
          throw new Error("Chain switching not available");
        }

        setIsSwitchingChain(true);
        if (typeof window !== "undefined") {
          console.log("Burn: Setting isSwitchingChain to true");
        }

        try {
          await switchChain({ chainId: BURN_CHAIN_ID });

          if (typeof window !== "undefined") {
            console.log(
              "Chain switched successfully to burn chain",
              BURN_CHAIN_ID,
            );
          }
        } finally {
          setIsSwitchingChain(false);
          if (typeof window !== "undefined") {
            console.log("Burn: Setting isSwitchingChain to false");
          }
        }
      }

      setIsLoading(true);
      setIsTransactionInProgress(true);

      const amountBigInt = calculateTokenAmount(
        amount,
        selectedToken!.decimals,
      );

      // Estimate gas first
      let gasEstimate: bigint | undefined;

      try {
        if (!publicClient) {
          throw new Error("Public client not available");
        }
        gasEstimate = await publicClient.estimateContractGas({
          address: contractAddresses.burnBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "burnWrapped",
          args: [
            ORIGINAL_TOKEN_ADDRESS as `0x${string}`, // Original token address
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(sourceChainId), // Source chain ID where tokens will be released
          ],
          account: address,
          blockTag: "latest",
        });

        if (typeof window !== "undefined") {
          console.log("Burn gas estimate:", gasEstimate.toString());
        }
      } catch (gasError: any) {
        console.warn(
          "Burn gas estimation failed, proceeding without estimate:",
          gasError,
        );

        if (gasError?.message?.includes("BlockOutOfRangeError")) {
          console.warn("BlockOutOfRangeError in burn gas estimation");
        }
      }

      // Burn wrapped tokens on burn bridge
      await writeContract({
        address: contractAddresses.burnBridge as `0x${string}`,
        abi: bridgeAbi,
        functionName: "burnWrapped",
        args: [
          ORIGINAL_TOKEN_ADDRESS as `0x${string}`, // Original token address
          amountBigInt,
          recipientAddress as `0x${string}`,
          BigInt(sourceChainId), // Source chain ID where tokens will be released
        ],
        chainId: BURN_CHAIN_ID,
        ...(gasEstimate && { gas: gasEstimate + gasEstimate / BigInt(10) }),
      });

      addToast({
        title: "Burn Transaction Submitted",
        description: "Your burn transaction is being processed...",
        color: "primary",
        shouldShowTimeoutProgress: true,
      });
    } catch (error: any) {
      setIsLoading(false);
      setIsTransactionInProgress(false);
      setIsSwitchingChain(false);

      const isUserRejection = isUserRejectionError(error);

      if (isUserRejection) {
        console.log("Burn transaction cancelled by user");
        if (typeof window !== "undefined") {
          console.log(
            "Burn: Setting isSwitchingChain to false (user cancelled)",
          );
        }

        addToast({
          title: "Transaction Cancelled",
          description: "You cancelled the transaction.",
          color: "default",
          shouldShowTimeoutProgress: true,
        });
      } else {
        console.error("Burn transaction error:", error);

        addToast({
          title: "Burn Failed",
          description: `Failed to burn ${selectedToken?.symbol}. Please try again.`,
          color: "danger",
          shouldShowTimeoutProgress: true,
        });
      }
    }
  }, [
    amount,
    selectedToken,
    recipientAddress,
    sourceChainId,
    connectedChainId,
    switchChain,
    writeContract,
    publicClient,
    address,
    isTransactionInProgress,
    isPending,
    isConfirming,
    calculateTokenAmount,
    isConnected,
    isBurnBridgePaused,
    currentBalance,
    isWrappedToken,
    needsApproval,
  ]);

  const canApprove = useCallback(() => {
    if (!isConnected || !selectedToken || !amount) {
      return false;
    }

    if (isNativeEth || !isWrappedToken) {
      return false;
    }

    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      if (amountBigInt <= BigInt(0)) {
        return false;
      }

      if (!currentBalance || amountBigInt > currentBalance.value) {
        return false;
      }

      return true;
    } catch {
      return false;
    }
  }, [
    isConnected,
    selectedToken,
    amount,
    isNativeEth,
    isWrappedToken,
    currentBalance,
    calculateTokenAmount,
  ]);

  const canBurn = useCallback(() => {
    if (!isConnected || !selectedToken || !amount || !recipientAddress) {
      return false;
    }

    const trimmedRecipientAddress = recipientAddress.trim();

    if (!trimmedRecipientAddress || !isAddress(trimmedRecipientAddress)) {
      return false;
    }

    if (isBurnBridgePaused) {
      return false;
    }

    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      if (amountBigInt <= BigInt(0)) {
        return false;
      }

      if (!currentBalance || amountBigInt > currentBalance.value) {
        return false;
      }

      if (needsApproval()) {
        return false;
      }

      return true;
    } catch {
      return false;
    }
  }, [
    isConnected,
    selectedToken,
    amount,
    recipientAddress,
    isBurnBridgePaused,
    currentBalance,
    calculateTokenAmount,
    needsApproval,
  ]);

  return {
    // State
    isLoading,
    isTransactionInProgress,

    // Computed
    currentBalance,
    isPaused: isBurnBridgePaused,
    isNativeEth,
    isWrappedToken,
    needsApproval: needsApproval(),
    canApprove: canApprove(),
    canBurn: canBurn(),

    // Transaction state
    hash,
    isPending,
    isConfirming,
    isConfirmed,

    // Approval state
    isApproving,
    isApprovalConfirmed,
    approvalHash,

    // Chain switching state
    isSwitchingChain: isSwitchingChain || isApprovalSwitchingChain,

    // Actions
    handleApprove,
    handleBurn,

    // Chain info
    chainId: BURN_CHAIN_ID,
  };
}
