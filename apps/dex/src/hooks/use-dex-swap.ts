"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatUnits } from "viem";
import { useAccount, useBalance } from "wagmi";

import {
  DEFAULT_SLIPPAGE,
  liquidityPools,
  MIN_SWAP_AMOUNT,
  tokens,
} from "@/config/tokens";
import { SwapQuote, Token } from "@/types";

export function useDexSwap() {
  const { address, isConnected } = useAccount();
  const [fromToken, setFromToken] = useState<Token | null>(null);
  const [toToken, setToToken] = useState<Token | null>(null);
  const [fromAmount, setFromAmount] = useState("");
  const [toAmount, setToAmount] = useState("");
  const [slippage, setSlippage] = useState(DEFAULT_SLIPPAGE);
  const [isLoading, setIsLoading] = useState(false);
  const [quote, setQuote] = useState<SwapQuote | null>(null);

  // Get token balance for selected token
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: address,
    token:
      fromToken?.address !== "0x0000000000000000000000000000000000000000"
        ? (fromToken?.address as `0x${string}`)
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

  // Find liquidity pool for the token pair
  const currentPool = useMemo(() => {
    if (!fromToken || !toToken) return null;

    return (
      liquidityPools.find(
        (pool) =>
          (pool.tokenA.address === fromToken.address &&
            pool.tokenB.address === toToken.address) ||
          (pool.tokenA.address === toToken.address &&
            pool.tokenB.address === fromToken.address),
      ) || null
    );
  }, [fromToken, toToken]);

  // Calculate swap quote
  const calculateQuote = useCallback(
    (amount: string, from: Token, to: Token): SwapQuote | null => {
      if (!amount || parseFloat(amount) <= 0) return null;

      const pool = liquidityPools.find(
        (p) =>
          (p.tokenA.address === from.address &&
            p.tokenB.address === to.address) ||
          (p.tokenA.address === to.address &&
            p.tokenB.address === from.address),
      );

      if (!pool) return null;

      const isReversed = pool.tokenA.address === to.address;
      const reserveIn = isReversed ? pool.reserveB : pool.reserveA;
      const reserveOut = isReversed ? pool.reserveA : pool.reserveB;

      const amountIn = parseFloat(amount);
      const amountInWithFee = amountIn * (1 - pool.fee / 100);

      // Simple constant product formula: x * y = k
      const amountOut =
        (amountInWithFee * reserveOut) / (reserveIn + amountInWithFee);

      const rate = amountOut / amountIn;
      const priceImpact =
        Math.abs((rate - to.price! / from.price!) / (to.price! / from.price!)) *
        100;
      const minimumReceived = amountOut * (1 - slippage / 100);

      return {
        fromAmount: amount,
        toAmount: amountOut.toFixed(6),
        rate,
        priceImpact,
        fee: pool.fee,
        minimumReceived: minimumReceived.toFixed(6),
        slippage,
      };
    },
    [slippage],
  );

  // Update quote when inputs change
  useEffect(() => {
    if (fromToken && toToken && fromAmount) {
      const newQuote = calculateQuote(fromAmount, fromToken, toToken);

      setQuote(newQuote);

      if (newQuote) {
        setToAmount(newQuote.toAmount);
      }
    } else {
      setQuote(null);
      setToAmount("");
    }
  }, [fromToken, toToken, fromAmount, calculateQuote]);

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
  const handleMaxAmount = useCallback(async () => {
    if (!fromToken || !currentBalance) return;

    const balanceInUnits = parseFloat(
      formatUnits(currentBalance.value, currentBalance.decimals),
    );
    const maxAmount = Math.max(0, balanceInUnits - 0.001); // Reserve some for gas

    setFromAmount(maxAmount.toFixed(6));
  }, [fromToken, currentBalance]);

  // Validate swap
  const canSwap = useMemo(() => {
    if (!isConnected || !fromToken || !toToken || !fromAmount || !quote)
      return false;

    const amount = parseFloat(fromAmount);

    if (amount < MIN_SWAP_AMOUNT) return false;

    if (!currentBalance) return false;

    const balanceInUnits = parseFloat(
      formatUnits(currentBalance.value, currentBalance.decimals),
    );

    if (amount > balanceInUnits) return false;

    return true;
  }, [isConnected, fromToken, toToken, fromAmount, quote, currentBalance]);

  // Execute swap (mock)
  const handleSwap = useCallback(async () => {
    if (!canSwap || !quote) return;

    setIsLoading(true);

    // Mock swap execution
    setTimeout(() => {
      setIsLoading(false);
      // Reset amounts after successful swap
      setFromAmount("");
      setToAmount("");
      setQuote(null);

      // Refresh balances
      if (fromToken?.address === "0x0000000000000000000000000000000000000000") {
        refetchEthBalance();
      } else {
        refetchTokenBalance();
      }
    }, 2000);
  }, [canSwap, quote, fromToken, refetchEthBalance, refetchTokenBalance]);

  return {
    // State
    fromToken,
    toToken,
    fromAmount,
    toAmount,
    slippage,
    isLoading,
    quote,
    currentBalance,
    currentPool,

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
  };
}
