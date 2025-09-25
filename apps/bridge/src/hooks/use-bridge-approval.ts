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

interface UseBridgeApprovalProps {
  token?: Token;
  amount: string;
  spenderAddress?: string;
  chainId?: number;
}

export function useBridgeApproval({
  token,
  amount,
  spenderAddress,
  chainId,
}: UseBridgeApprovalProps) {
  const { address, chainId: connectedChainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const publicClient = usePublicClient({
    chainId,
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
      console.error("writeContract error:", writeError);
    }
  }, [writeError]);

  // Wait for approval transaction confirmation
  const {
    isLoading: isConfirming,
    isSuccess: isConfirmed,
    error: confirmError,
  } = useWaitForTransactionReceipt({
    hash,
    chainId,
    query: {
      gcTime: 0,
      staleTime: 0,
      enabled: !!hash, // Only enable when we have a hash
    },
  });

  // Manual allowance fetching using publicClient
  const fetchAllowance = useCallback(async () => {
    if (!token || !address || !spenderAddress || !publicClient) {
      if (typeof window !== "undefined") {
        console.log("fetchAllowance: Missing required data:", {
          token: !!token,
          address: !!address,
          spenderAddress: !!spenderAddress,
          publicClient: !!publicClient,
          chainId,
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
        console.log("Fetching allowance manually:", {
          token: token.symbol,
          tokenAddress: token.address,
          owner: address,
          spender: spenderAddress,
          chainId,
          publicClientChainId: publicClient.chain?.id,
          blockTag: "latest",
        });
      }

      // Use publicClient to call allowance directly with explicit latest block
      const result = await publicClient.readContract({
        address: token.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "allowance",
        args: [address, spenderAddress as `0x${string}`],
        blockTag: "latest", // Explicitly use latest block to avoid BlockOutOfRangeError
      });

      setAllowance(result as bigint);

      if (typeof window !== "undefined") {
        console.log("Allowance fetched successfully:", {
          allowance: result?.toString(),
          formatted: formatUnits(result as bigint, token.decimals),
        });
      }
    } catch (error: any) {
      console.error("Failed to fetch allowance:", error);

      // Handle BlockOutOfRangeError specifically
      if (error?.message?.includes("BlockOutOfRangeError")) {
        console.warn(
          "BlockOutOfRangeError in allowance fetch, this indicates chain reset or RPC issues",
        );
      }

      setAllowanceError(error as Error);
      setAllowance(undefined);
    } finally {
      setAllowanceLoading(false);
    }
  }, [token, address, spenderAddress, publicClient, chainId]);

  // Auto-fetch allowance when dependencies change with retry
  useEffect(() => {
    const fetchWithRetry = async (retries = 3) => {
      try {
        await fetchAllowance();
      } catch (error: any) {
        if (retries > 0 && error?.message?.includes("BlockOutOfRangeError")) {
          console.warn(
            `Retrying allowance fetch, ${retries} attempts remaining...`,
          );
          setTimeout(() => fetchWithRetry(retries - 1), 1000);
        }
      }
    };

    fetchWithRetry();
  }, [fetchAllowance]);

  // Reset approval states when chain changes
  useEffect(() => {
    // Reset all approval-related states when chainId changes
    setAllowance(undefined);
    setAllowanceError(null);
    resetWrite();
  }, [chainId, resetWrite]);

  // Refresh allowance after approval is confirmed
  useEffect(() => {
    if (isConfirmed) {
      if (typeof window !== "undefined") {
        console.log("Approval confirmed, refreshing allowance...");
      }
      // Wait a bit for the transaction to be processed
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
        console.log("needsApproval check:", {
          token: token.symbol,
          amount,
          amountBN: amountBN.toString(),
          allowance: allowance.toString(),
          needsApproval: result,
        });
      }

      return result;
    } catch (error) {
      console.error("Error checking approval:", error);

      return true; // Assume approval needed on error
    }
  }, [token, amount, address, allowance]);

  // Approve token
  const approve = useCallback(async () => {
    if (
      !token ||
      !amount ||
      !address ||
      !spenderAddress ||
      !publicClient ||
      !chainId
    ) {
      console.error("Missing required data for approval:", {
        token: !!token,
        amount: !!amount,
        address: !!address,
        spenderAddress: !!spenderAddress,
        publicClient: !!publicClient,
        chainId,
      });

      return;
    }

    try {
      // Check if we need to switch chain
      if (connectedChainId !== chainId) {
        if (typeof window !== "undefined") {
          console.log(
            "Chain mismatch detected, switching from",
            connectedChainId,
            "to",
            chainId,
          );
        }

        if (!switchChain) {
          throw new Error("Chain switching not available");
        }

        // Set loading state for chain switching
        setIsSwitchingChain(true);

        try {
          // Switch to the required chain
          await switchChain({ chainId });

          if (typeof window !== "undefined") {
            console.log("Chain switched successfully to", chainId);
          }
        } finally {
          // Reset loading state
          setIsSwitchingChain(false);
        }
      }

      const amountBN = parseUnits(amount, token.decimals);

      if (typeof window !== "undefined") {
        console.log("Starting approval:", {
          token: token.symbol,
          tokenAddress: token.address,
          spender: spenderAddress,
          amount: amountBN.toString(),
          chainId,
          connectedChainId,
          publicClientChainId: publicClient.chain?.id,
        });
      }

      // Estimate gas first to avoid MetaMask errors
      let gasEstimate: bigint | undefined;

      try {
        gasEstimate = await publicClient.estimateContractGas({
          address: token.address as `0x${string}`,
          abi: erc20Abi,
          functionName: "approve",
          args: [spenderAddress as `0x${string}`, amountBN],
          account: address,
          blockTag: "latest", // Use latest block to avoid BlockOutOfRangeError
        });

        if (typeof window !== "undefined") {
          console.log("Gas estimate:", gasEstimate.toString());
        }
      } catch (gasError: any) {
        console.warn(
          "Gas estimation failed, proceeding without estimate:",
          gasError,
        );

        // Handle BlockOutOfRangeError specifically
        if (gasError?.message?.includes("BlockOutOfRangeError")) {
          console.warn(
            "BlockOutOfRangeError in gas estimation, this indicates chain reset or RPC issues",
          );
        }
      }

      // Call writeContract with gas estimate if available
      const contractCall = {
        address: token.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "approve" as const,
        args: [spenderAddress as `0x${string}`, amountBN] as const,
        chainId,
        // Add gas buffer if estimate is available
        ...(gasEstimate && { gas: gasEstimate + gasEstimate / BigInt(10) }), // 10% buffer
      };

      if (typeof window !== "undefined") {
        console.log("Calling writeContract with:", contractCall);
      }

      writeContract(contractCall);
    } catch (error) {
      console.error("Approval failed:", error);
    }
  }, [
    token,
    amount,
    address,
    spenderAddress,
    chainId,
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
  };
}
