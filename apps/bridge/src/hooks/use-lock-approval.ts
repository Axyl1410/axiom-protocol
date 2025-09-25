import { useCallback, useEffect, useState } from "react";
import { formatUnits, parseUnits } from "viem";
import {
  useAccount,
  usePublicClient,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { erc20Abi } from "@/config/abi";

interface Token {
  symbol: string;
  address: string;
  decimals: number;
}

interface UseLockApprovalProps {
  token?: Token;
  amount: string;
  spenderAddress?: string;
}

// Lock operations always happen on chain 5001 (source chain)
const LOCK_CHAIN_ID = Number(
  process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001,
);

export function useLockApproval({
  token,
  amount,
  spenderAddress,
}: UseLockApprovalProps) {
  const { address, chainId: connectedChainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const publicClient = usePublicClient({
    chainId: LOCK_CHAIN_ID,
  });

  // State for allowance
  const [allowance, setAllowance] = useState<bigint | undefined>(undefined);
  const [allowanceLoading, setAllowanceLoading] = useState(false);
  const [allowanceError, setAllowanceError] = useState<Error | null>(null);

  // State for chain switching
  const [isSwitchingChain, setIsSwitchingChain] = useState(false);

  // Approval transaction
  const {
    writeContract,
    data: hash,
    isPending,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract();

  // Debug log for writeContract error
  useEffect(() => {
    if (writeError && typeof window !== "undefined") {
      console.error("Lock approval writeContract error:", writeError);
    }
  }, [writeError]);

  // Wait for approval transaction confirmation
  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: confirmError,
  } = useWaitForTransactionReceipt({
    hash,
    chainId: LOCK_CHAIN_ID,
    query: {
      gcTime: 0,
      staleTime: 0,
      enabled: !!hash,
    },
  });

  // Manual allowance fetching using publicClient
  const fetchAllowance = useCallback(async () => {
    if (!token || !address || !spenderAddress || !publicClient) {
      if (typeof window !== "undefined") {
        console.log("Lock approval fetchAllowance: Missing required data:", {
          token: !!token,
          address: !!address,
          spenderAddress: !!spenderAddress,
          publicClient: !!publicClient,
          chainId: LOCK_CHAIN_ID,
        });
      }
      setAllowance(undefined);

      return;
    }

    // Skip native ETH
    if (token.address === "0x0000000000000000000000000000000000000000") {
      setAllowance(undefined);

      return;
    }

    setAllowanceLoading(true);
    setAllowanceError(null);

    try {
      if (typeof window !== "undefined") {
        console.log("Fetching lock allowance manually:", {
          token: token.symbol,
          tokenAddress: token.address,
          owner: address,
          spender: spenderAddress,
          chainId: LOCK_CHAIN_ID,
          publicClientChainId: publicClient.chain?.id,
          blockTag: "latest",
        });
      }

      const result = await publicClient.readContract({
        address: token.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "allowance",
        args: [address, spenderAddress as `0x${string}`],
        blockTag: "latest",
      });

      setAllowance(result as bigint);

      if (typeof window !== "undefined") {
        console.log("Lock allowance fetched successfully:", {
          allowance: result?.toString(),
          formatted: formatUnits(result as bigint, token.decimals),
        });
      }
    } catch (error: any) {
      console.error("Failed to fetch lock allowance:", error);

      if (error?.message?.includes("BlockOutOfRangeError")) {
        console.warn(
          "BlockOutOfRangeError in lock allowance fetch, this indicates chain reset or RPC issues",
        );
      }

      setAllowanceError(error as Error);
      setAllowance(undefined);
    } finally {
      setAllowanceLoading(false);
    }
  }, [token, address, spenderAddress, publicClient]);

  // Auto-fetch allowance when dependencies change with retry
  useEffect(() => {
    const fetchWithRetry = async (retries = 3) => {
      try {
        await fetchAllowance();
      } catch (error: any) {
        if (retries > 0 && error?.message?.includes("BlockOutOfRangeError")) {
          console.warn(
            `Retrying lock allowance fetch, ${retries} attempts remaining...`,
          );
          setTimeout(() => fetchWithRetry(retries - 1), 1000);
        }
      }
    };

    fetchWithRetry();
  }, [fetchAllowance]);

  // Reset approval states when chain changes
  useEffect(() => {
    setAllowance(undefined);
    setAllowanceError(null);
    setIsSwitchingChain(false);
    resetWrite(); // This will reset isConfirmed and isApprovalConfirmed
    if (typeof window !== "undefined") {
      console.log("Lock Approval: Resetting states due to chain change");
    }
  }, [LOCK_CHAIN_ID, resetWrite]);

  // Reset approval states when token changes
  useEffect(() => {
    setAllowance(undefined);
    setAllowanceError(null);
    setIsSwitchingChain(false);
    resetWrite(); // This will reset isConfirmed and isApprovalConfirmed
    if (typeof window !== "undefined") {
      console.log("Lock Approval: Resetting states due to token change");
    }
  }, [token?.address, resetWrite]);

  // Reset approval states on mount to avoid stale toasts
  useEffect(() => {
    setAllowance(undefined);
    setAllowanceError(null);
    setIsSwitchingChain(false);
    resetWrite(); // This will reset isConfirmed and isApprovalConfirmed
    if (typeof window !== "undefined") {
      console.log("Lock Approval: Resetting states on mount");
    }
  }, [resetWrite]);

  // Refresh allowance after approval is confirmed
  useEffect(() => {
    if (isConfirmed) {
      if (typeof window !== "undefined") {
        console.log("Lock approval confirmed, refreshing allowance...");
      }
      const timer = setTimeout(() => {
        fetchAllowance();
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [isConfirmed, fetchAllowance]);

  // Check if approval is needed
  const needsApproval = useCallback(() => {
    if (!token || !amount || !address) return false;

    // Native ETH doesn't need approval
    if (token.address === "0x0000000000000000000000000000000000000000") {
      return false;
    }

    // If we don't have allowance data yet, assume approval is needed
    if (allowance === undefined) {
      return true;
    }

    try {
      const amountBN = parseUnits(amount, token.decimals);
      const result = allowance < amountBN;

      if (typeof window !== "undefined") {
        console.log("Lock needsApproval check:", {
          token: token.symbol,
          amount,
          amountBN: amountBN.toString(),
          allowance: allowance.toString(),
          needsApproval: result,
        });
      }

      return result;
    } catch (error) {
      console.error("Error checking lock approval:", error);

      return true;
    }
  }, [token, amount, address, allowance]);

  // Approve token for lock operations
  const approve = useCallback(async () => {
    if (!token || !amount || !address || !spenderAddress || !publicClient) {
      console.error("Missing required data for lock approval:", {
        token: !!token,
        amount: !!amount,
        address: !!address,
        spenderAddress: !!spenderAddress,
        publicClient: !!publicClient,
        chainId: LOCK_CHAIN_ID,
      });

      return;
    }

    try {
      // Check if we need to switch to lock chain (5001)
      if (connectedChainId !== LOCK_CHAIN_ID) {
        if (typeof window !== "undefined") {
          console.log(
            "Lock chain mismatch detected, switching from",
            connectedChainId,
            "to",
            LOCK_CHAIN_ID,
          );
        }

        if (!switchChain) {
          throw new Error("Chain switching not available");
        }

        setIsSwitchingChain(true);
        if (typeof window !== "undefined") {
          console.log("Lock Approval: Setting isSwitchingChain to true");
        }

        try {
          await switchChain({ chainId: LOCK_CHAIN_ID });

          if (typeof window !== "undefined") {
            console.log(
              "Chain switched successfully to lock chain",
              LOCK_CHAIN_ID,
            );
          }
        } finally {
          setIsSwitchingChain(false);
          if (typeof window !== "undefined") {
            console.log("Lock Approval: Setting isSwitchingChain to false");
          }
        }
      }

      const amountBN = parseUnits(amount, token.decimals);

      if (typeof window !== "undefined") {
        console.log("Starting lock approval:", {
          token: token.symbol,
          tokenAddress: token.address,
          spender: spenderAddress,
          amount: amountBN.toString(),
          chainId: LOCK_CHAIN_ID,
          connectedChainId,
          publicClientChainId: publicClient.chain?.id,
        });
      }

      // Estimate gas first
      let gasEstimate: bigint | undefined;

      try {
        gasEstimate = await publicClient.estimateContractGas({
          address: token.address as `0x${string}`,
          abi: erc20Abi,
          functionName: "approve",
          args: [spenderAddress as `0x${string}`, amountBN],
          account: address,
          blockTag: "latest",
        });

        if (typeof window !== "undefined") {
          console.log("Lock approval gas estimate:", gasEstimate.toString());
        }
      } catch (gasError: any) {
        console.warn(
          "Lock approval gas estimation failed, proceeding without estimate:",
          gasError,
        );

        if (gasError?.message?.includes("BlockOutOfRangeError")) {
          console.warn("BlockOutOfRangeError in lock approval gas estimation");
        }
      }

      // Call writeContract with gas estimate if available
      const contractCall = {
        address: token.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "approve" as const,
        args: [spenderAddress as `0x${string}`, amountBN] as const,
        chainId: LOCK_CHAIN_ID,
        ...(gasEstimate && { gas: gasEstimate + gasEstimate / BigInt(10) }),
      };

      if (typeof window !== "undefined") {
        console.log("Calling lock writeContract with:", contractCall);
      }

      writeContract(contractCall);
    } catch (error) {
      console.error("Lock approval failed:", error);
      // Reset switching state on error (including user cancellation)
      setIsSwitchingChain(false);
      if (typeof window !== "undefined") {
        console.log(
          "Lock Approval: Setting isSwitchingChain to false (error/cancel)",
        );
      }
    }
  }, [
    token,
    amount,
    address,
    spenderAddress,
    connectedChainId,
    switchChain,
    writeContract,
    publicClient,
  ]);

  // Reset function
  const reset = useCallback(() => {
    resetWrite();
    setAllowanceError(null);
  }, [resetWrite]);

  // Refresh allowance manually
  const refreshAllowance = useCallback(() => {
    fetchAllowance();
  }, [fetchAllowance]);

  return {
    // Allowance data
    allowance,
    allowanceLoading,
    allowanceError,

    // Approval functions
    needsApproval: needsApproval(),
    approve,
    reset,
    refreshAllowance,

    // Transaction status
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    isApproving: isPending || isConfirming,

    // Chain switching status
    isSwitchingChain,

    // Errors
    error: writeError || confirmError || allowanceError,

    // Chain info
    chainId: LOCK_CHAIN_ID,
  };
}
