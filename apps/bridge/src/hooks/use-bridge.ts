import { useCallback, useEffect, useMemo, useState } from "react";
import { formatUnits } from "viem";
import { useAccount, useSwitchChain } from "wagmi";

import { useBurn } from "./use-burn";
import { useLock } from "./use-lock";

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
const GAS_RESERVE_ETH = 1;
const SCIENTIFIC_NOTATION_THRESHOLD = 0.000001;
const DECIMAL_PRECISION = 18;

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

// Import tokens from the specific hooks
import { burnTokens } from "./use-burn";
import { lockTokens } from "./use-lock";

export const tokens = lockTokens;
export const wrappedTokens = burnTokens;

export function useBridge() {
  const { address, chainId: connectedChainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const [fromChain, setFromChain] = useState<Chain>(chains[0]);
  const [toChain, setToChain] = useState<Chain>(chains[1]);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [amount, setAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [isSwappingChains, setIsSwappingChains] = useState(false);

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

  // Use the appropriate hook based on operation
  const lockHook = useLock({
    selectedToken: operation === "lock" ? selectedToken : null,
    amount: operation === "lock" ? amount : "",
    recipientAddress: operation === "lock" ? recipientAddress : "",
    targetChainId,
  });

  const burnHook = useBurn({
    selectedToken: operation === "burn" ? selectedToken : null,
    amount: operation === "burn" ? amount : "",
    recipientAddress: operation === "burn" ? recipientAddress : "",
    sourceChainId,
  });

  // Get the active hook based on operation
  const activeHook = operation === "lock" ? lockHook : burnHook;

  // Get available tokens based on operation
  const availableTokens = useMemo(
    () => (operation === "lock" ? tokens : wrappedTokens),
    [operation],
  );

  // Reset selected token when operation changes
  useEffect(() => {
    if (
      selectedToken &&
      !availableTokens.find((t) => t.address === selectedToken.address)
    ) {
      setSelectedToken(null);
      setAmount("");
    }
  }, [operation, selectedToken, availableTokens]);

  const handleSwapChains = useCallback(async () => {
    try {
      setIsSwappingChains(true);
      if (typeof window !== "undefined") {
        console.log("Starting chain swap...");
      }

      // Swap the chain states
      const newFromChain = toChain;
      const newToChain = fromChain;

      setFromChain(newFromChain);
      setToChain(newToChain);

      // If wallet is connected, switch to the new fromChain
      if (
        connectedChainId &&
        switchChain &&
        connectedChainId !== newFromChain.id
      ) {
        if (typeof window !== "undefined") {
          console.log(
            "Swapping chains: switching from",
            connectedChainId,
            "to",
            newFromChain.id,
          );
        }

        try {
          await switchChain({ chainId: newFromChain.id });
          if (typeof window !== "undefined") {
            console.log("Chain swap successful:", newFromChain.id);
          }
        } catch (error) {
          console.error("Chain swap failed:", error);
          // Revert the swap if chain switching fails
          setFromChain(fromChain);
          setToChain(toChain);
        }
      }
    } finally {
      setIsSwappingChains(false);
      if (typeof window !== "undefined") {
        console.log("Chain swap completed");
      }
    }
  }, [fromChain, toChain, connectedChainId, switchChain]);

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
    if (!selectedToken || !activeHook.currentBalance) {
      return;
    }

    const balance = activeHook.currentBalance;
    const balanceInUnits = Number(formatUnits(balance.value, balance.decimals));

    const maxAmount = Math.max(0, balanceInUnits - GAS_RESERVE_ETH);

    // Format to avoid scientific notation for small numbers
    const formattedAmount =
      maxAmount < SCIENTIFIC_NOTATION_THRESHOLD
        ? maxAmount.toFixed(DECIMAL_PRECISION).replace(/\.?0+$/, "")
        : maxAmount.toString();

    setAmount(formattedAmount);
  }, [selectedToken, activeHook.currentBalance]);

  const handleSetSelfAddress = useCallback(() => {
    if (address) {
      setRecipientAddress(address);
    }
  }, [address]);

  return {
    // State
    fromChain,
    toChain,
    selectedToken,
    amount,
    recipientAddress,
    operation,

    // Computed from active hook
    currentBalance: activeHook.currentBalance,
    isPaused: activeHook.isPaused,
    isNativeEth: activeHook.isNativeEth,
    isWrappedToken: activeHook.isWrappedToken,
    needsApproval: activeHook.needsApproval,
    canApprove: activeHook.canApprove,
    canBridge:
      operation === "lock"
        ? (activeHook as any).canLock
        : (activeHook as any).canBurn,
    availableTokens,

    // Bridge status
    isLockBridgePaused: operation === "lock" ? activeHook.isPaused : false,
    isBurnBridgePaused: operation === "burn" ? activeHook.isPaused : false,

    // Transaction state
    hash: activeHook.hash,
    isPending: activeHook.isPending,
    isConfirming: activeHook.isConfirming,
    isConfirmed: activeHook.isConfirmed,

    // Approval state
    isApproving: activeHook.isApproving,
    isApprovalConfirmed: activeHook.isApprovalConfirmed,
    approvalHash: activeHook.approvalHash,

    // Chain switching state
    isSwitchingChain: activeHook.isSwitchingChain || isSwappingChains,

    // Loading state
    isLoading: activeHook.isLoading,
    isTransactionInProgress: activeHook.isTransactionInProgress,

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
    handleApprove: activeHook.handleApprove,
    handleBridge:
      operation === "lock"
        ? (activeHook as any).handleLock
        : (activeHook as any).handleBurn,
  };
}
