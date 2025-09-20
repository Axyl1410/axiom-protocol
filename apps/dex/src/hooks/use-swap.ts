"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Address, formatUnits, parseUnits } from "viem";
import {
  useAccount,
  useBalance,
  usePublicClient,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { useTokenApproval } from "./use-token-approval";

import { CONTRACTS, TRADING_CONFIG } from "@/config/contracts";
import { tokens } from "@/config/tokens";
import { SwapQuote, Token } from "@/types";

export function useSwap() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { writeContract, data: hash, error, isPending } = useWriteContract();

  const [fromToken, setFromToken] = useState<Token | null>(null);
  const [toToken, setToToken] = useState<Token | null>(null);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [slippage, setSlippage] = useState<number>(
    TRADING_CONFIG.DEFAULT_SLIPPAGE,
  );
  const [quote, setQuote] = useState<SwapQuote | null>(null);

  // Wait for transaction confirmation
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash });

  // Token approval for from token
  const { needsApproval, isApproving, isApproved, approve } = useTokenApproval(
    fromToken,
    fromAmount,
  );

  // Get token balance for selected from token
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: address,
    token:
      fromToken?.address !== "0x0000000000000000000000000000000000000000"
        ? (fromToken?.address as Address)
        : undefined,
    query: {
      enabled: !!address && !!fromToken,
    },
  });

  // Get ETH balance for native ETH
  const { data: ethBalance, refetch: refetchEthBalance } = useBalance({
    address: address,
    query: {
      enabled: !!address,
    },
  });

  // Current balance based on selected token
  const currentBalance = useMemo(() => {
    if (!fromToken) return null;

    if (fromToken.address === "0x0000000000000000000000000000000000000000") {
      return ethBalance;
    }

    return tokenBalance;
  }, [fromToken, ethBalance, tokenBalance]);

  // Get amount out for exact amount in
  const { data: amountOut, refetch: refetchAmountOut } = useReadContract({
    ...CONTRACTS.ROUTER,
    functionName: "getAmountOut",
    args:
      fromAmount && fromToken && toToken
        ? [
            parseUnits(fromAmount, fromToken.decimals),
            parseUnits("1000", fromToken.decimals), // Mock reserve in
            parseUnits("1000", toToken.decimals), // Mock reserve out
          ]
        : undefined,
    query: {
      enabled:
        !!fromAmount && !!fromToken && !!toToken && parseFloat(fromAmount) > 0,
    },
  });

  // Calculate quote
  useEffect(() => {
    if (fromAmount && fromToken && toToken && amountOut) {
      const fromAmountBN = parseFloat(fromAmount);
      const toAmountFormatted = formatUnits(
        amountOut as bigint,
        toToken.decimals,
      );
      const toAmountBN = parseFloat(toAmountFormatted);

      const rate = toAmountBN / fromAmountBN;
      const priceImpact = 0.1; // Mock price impact - in real implementation, calculate based on reserves
      const minimumReceived = toAmountBN * (1 - slippage / 100);

      const newQuote: SwapQuote = {
        fromAmount,
        toAmount: toAmountFormatted,
        rate,
        priceImpact,
        fee: 0.3, // Mock fee
        minimumReceived: minimumReceived.toFixed(6),
        slippage,
      };

      setQuote(newQuote);
      setToAmount(toAmountFormatted);
    } else {
      setQuote(null);
      setToAmount("");
    }
  }, [fromAmount, fromToken, toToken, amountOut, slippage]);

  // Swap tokens
  const handleSwapTokens = useCallback(() => {
    if (!fromToken || !toToken) return;

    const tempToken = fromToken;

    setFromToken(toToken);
    setToToken(tempToken);
    setFromAmount(toAmount);
    setToAmount(fromAmount);
  }, [fromToken, toToken, fromAmount, toAmount]);

  // Set max amount
  const handleMaxAmount = useCallback(() => {
    if (!fromToken || !currentBalance) return;

    const balanceInUnits = parseFloat(
      formatUnits(currentBalance.value, currentBalance.decimals),
    );

    // Reserve some for gas if it's ETH
    const maxAmount =
      fromToken.address === "0x0000000000000000000000000000000000000000"
        ? Math.max(0, balanceInUnits - 0.01)
        : balanceInUnits;

    setFromAmount(maxAmount.toFixed(6));
  }, [fromToken, currentBalance]);

  // Validate swap
  const canSwap = useMemo(() => {
    if (!isConnected || !fromToken || !toToken || !fromAmount || !quote)
      return false;

    const amount = parseFloat(fromAmount);

    if (amount <= 0) return false;

    if (!currentBalance) return false;

    const balanceInUnits = parseFloat(
      formatUnits(currentBalance.value, currentBalance.decimals),
    );

    if (amount > balanceInUnits) return false;

    // Check if approval is needed and not yet approved
    if (needsApproval && !isApproved) return false;

    return true;
  }, [
    isConnected,
    fromToken,
    toToken,
    fromAmount,
    quote,
    currentBalance,
    needsApproval,
    isApproved,
  ]);

  // Execute swap
  const handleSwap = useCallback(async () => {
    if (!canSwap || !quote || !fromToken || !toToken || !address) return;

    try {
      // Validate inputs before proceeding
      if (parseFloat(fromAmount) <= 0) {
        throw new Error("Invalid swap amount");
      }

      if (!currentBalance) {
        throw new Error("Unable to fetch token balance");
      }

      const balanceInUnits = parseFloat(
        formatUnits(currentBalance.value, currentBalance.decimals),
      );

      if (parseFloat(fromAmount) > balanceInUnits) {
        throw new Error("Insufficient balance for swap");
      }

      const deadline =
        Math.floor(Date.now() / 1000) + TRADING_CONFIG.DEADLINE_MINUTES * 60;
      const amountIn = parseUnits(fromAmount, fromToken.decimals);
      const amountOutMin = parseUnits(
        parseFloat(quote.minimumReceived).toFixed(toToken.decimals),
        toToken.decimals,
      );

      // Create path for swap
      const path = [fromToken.address as Address, toToken.address as Address];

      await writeContract({
        ...CONTRACTS.ROUTER,
        functionName: "swapExactTokensForTokens",
        args: [amountIn, amountOutMin, path, address, BigInt(deadline)],
      });
    } catch (err: any) {
      console.error("Swap failed:", err);

      // Enhanced error logging for debugging
      if (err.message) {
        console.error("Error message:", err.message);
      }
      if (err.code) {
        console.error("Error code:", err.code);
      }
      if (err.details) {
        console.error("Error details:", err.details);
      }
    }
  }, [
    canSwap,
    quote,
    fromToken,
    toToken,
    address,
    fromAmount,
    currentBalance,
    writeContract,
  ]);

  // Reset form after successful transaction
  useEffect(() => {
    if (isConfirmed) {
      setFromAmount("");
      setToAmount("");
      setQuote(null);

      // Refresh balances
      if (fromToken?.address === "0x0000000000000000000000000000000000000000") {
        refetchEthBalance();
      } else {
        refetchTokenBalance();
      }
    }
  }, [isConfirmed, fromToken, refetchEthBalance, refetchTokenBalance]);

  return {
    // State
    fromToken,
    toToken,
    fromAmount,
    toAmount,
    slippage,
    quote,
    currentBalance,

    // Loading states
    isLoading: isPending || isConfirming || isApproving,
    isPending,
    isConfirming,
    isConfirmed,
    isApproving,
    isApproved,
    needsApproval,
    error,

    // Computed
    canSwap,
    availableTokens: tokens,

    // Actions
    setFromToken,
    setToToken,
    setFromAmount,
    setToAmount,
    setSlippage,
    handleSwapTokens,
    handleMaxAmount,
    handleSwap,
    approve,
  };
}
