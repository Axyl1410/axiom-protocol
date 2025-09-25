"use client";

import { addToast } from "@heroui/toast";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Address, formatUnits, parseUnits } from "viem";
import {
  useAccount,
  useBalance,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { useTokenApproval } from "./use-token-approval";

import { CONTRACTS, TRADING_CONFIG } from "@/config/contracts";
import { tokens } from "@/config/tokens";
import { Token } from "@/types";

export interface LiquidityQuote {
  tokenAAmount: string;
  tokenBAmount: string;
  shareOfPool: number;
  liquidityTokens: string;
  priceRatio: number;
}

export function useLiquidity() {
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, error, isPending } = useWriteContract();

  const [tokenA, setTokenA] = useState<Token | null>(null);
  const [tokenB, setTokenB] = useState<Token | null>(null);
  const [tokenAAmount, setTokenAAmount] = useState("");
  const [tokenBAmount, setTokenBAmount] = useState("");
  const [slippage, setSlippage] = useState<number>(
    TRADING_CONFIG.DEFAULT_SLIPPAGE,
  );
  const [quote, setQuote] = useState<LiquidityQuote | null>(null);

  // Wait for transaction confirmation
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash });

  // Token approval for token A
  const {
    needsApproval: needsApprovalA,
    isApproving: isApprovingA,
    isApproved: isApprovedA,
    approve: approveA,
    resetApproval: resetApprovalA,
  } = useTokenApproval(tokenA, tokenAAmount);

  // Token approval for token B
  const {
    needsApproval: needsApprovalB,
    isApproving: isApprovingB,
    isApproved: isApprovedB,
    approve: approveB,
    resetApproval: resetApprovalB,
  } = useTokenApproval(tokenB, tokenBAmount);

  // Get token A balance
  const { data: tokenABalance, refetch: refetchTokenABalance } = useBalance({
    address: address,
    token:
      tokenA?.address !== "0x0000000000000000000000000000000000000000"
        ? (tokenA?.address as Address)
        : undefined,
    query: {
      enabled: !!address && !!tokenA,
    },
  });

  // Get token B balance
  const { data: tokenBBalance, refetch: refetchTokenBBalance } = useBalance({
    address: address,
    token:
      tokenB?.address !== "0x0000000000000000000000000000000000000000"
        ? (tokenB?.address as Address)
        : undefined,
    query: {
      enabled: !!address && !!tokenB,
    },
  });

  // Get ETH balance
  const { data: ethBalance, refetch: refetchEthBalance } = useBalance({
    address: address,
    query: {
      enabled: !!address,
    },
  });

  // Get current balances
  const currentTokenABalance = useMemo(() => {
    if (!tokenA) return null;

    if (tokenA.address === "0x0000000000000000000000000000000000000000") {
      return ethBalance;
    }

    return tokenABalance;
  }, [tokenA, ethBalance, tokenABalance]);

  const currentTokenBBalance = useMemo(() => {
    if (!tokenB) return null;

    if (tokenB.address === "0x0000000000000000000000000000000000000000") {
      return ethBalance;
    }

    return tokenBBalance;
  }, [tokenB, ethBalance, tokenBBalance]);

  // Get pair address
  const { data: pairAddress } = useReadContract({
    ...CONTRACTS.FACTORY,
    functionName: "getPair",
    args:
      tokenA && tokenB
        ? [tokenA.address as Address, tokenB.address as Address]
        : undefined,
    query: {
      enabled: !!tokenA && !!tokenB,
    },
  });

  // Get reserves if pair exists
  const { data: reserves } = useReadContract({
    address: pairAddress as Address,
    abi: CONTRACTS.PAIR.abi,
    functionName: "getReserves",
    query: {
      enabled:
        !!pairAddress &&
        pairAddress !== "0x0000000000000000000000000000000000000000",
    },
  });

  // Quote for optimal amounts using router with real reserves
  const { data: quotedAmount } = useReadContract({
    ...CONTRACTS.ROUTER,
    functionName: "quote",
    args:
      tokenA && tokenB && tokenAAmount && reserves && Array.isArray(reserves)
        ? [
            parseUnits(tokenAAmount, tokenA.decimals),
            reserves[0] as bigint, // Real reserve A
            reserves[1] as bigint, // Real reserve B
          ]
        : undefined,
    query: {
      enabled:
        !!tokenA &&
        !!tokenB &&
        !!tokenAAmount &&
        parseFloat(tokenAAmount) > 0 &&
        !!reserves &&
        Array.isArray(reserves),
    },
  });

  // Calculate liquidity quote
  useEffect(() => {
    if (tokenA && tokenB && tokenAAmount && quotedAmount) {
      const tokenBAmountFormatted = formatUnits(
        quotedAmount as bigint,
        tokenB.decimals,
      );

      // Calculate real share of pool based on reserves
      let shareOfPool = 0;
      let liquidityTokens = "0";

      if (reserves && Array.isArray(reserves) && reserves.length >= 2) {
        const reserveA = parseFloat(
          formatUnits(reserves[0] as bigint, tokenA.decimals),
        );
        const reserveB = parseFloat(
          formatUnits(reserves[1] as bigint, tokenB.decimals),
        );
        const totalLiquidity = Math.sqrt(reserveA * reserveB);
        const newLiquidity = Math.sqrt(
          parseFloat(tokenAAmount) * parseFloat(tokenBAmountFormatted),
        );

        shareOfPool = (newLiquidity / (totalLiquidity + newLiquidity)) * 100;
        liquidityTokens = newLiquidity.toFixed(6);
      }

      const newQuote: LiquidityQuote = {
        tokenAAmount,
        tokenBAmount: tokenBAmountFormatted,
        shareOfPool,
        liquidityTokens,
        priceRatio:
          parseFloat(tokenBAmountFormatted) / parseFloat(tokenAAmount),
      };

      setQuote(newQuote);
      setTokenBAmount(tokenBAmountFormatted);
    } else {
      setQuote(null);
    }
  }, [tokenA, tokenB, tokenAAmount, quotedAmount]);

  // Set max amount for token A
  const handleMaxTokenA = useCallback(() => {
    if (!tokenA || !currentTokenABalance) return;

    const balanceInUnits = parseFloat(
      formatUnits(currentTokenABalance.value, currentTokenABalance.decimals),
    );

    // Reserve some for gas if it's ETH
    const maxAmount =
      tokenA.address === "0x0000000000000000000000000000000000000000"
        ? Math.max(0, balanceInUnits - 0.01)
        : balanceInUnits;

    setTokenAAmount(maxAmount.toFixed(6));
  }, [tokenA, currentTokenABalance]);

  // Set max amount for token B
  const handleMaxTokenB = useCallback(() => {
    if (!tokenB || !currentTokenBBalance) return;

    const balanceInUnits = parseFloat(
      formatUnits(currentTokenBBalance.value, currentTokenBBalance.decimals),
    );

    // Reserve some for gas if it's ETH
    const maxAmount =
      tokenB.address === "0x0000000000000000000000000000000000000000"
        ? Math.max(0, balanceInUnits - 0.01)
        : balanceInUnits;

    setTokenBAmount(maxAmount.toFixed(6));
  }, [tokenB, currentTokenBBalance]);

  // Validate add liquidity
  const canAddLiquidity = useMemo(() => {
    if (
      !isConnected ||
      !tokenA ||
      !tokenB ||
      !tokenAAmount ||
      !tokenBAmount ||
      !quote
    )
      return false;

    const amountA = parseFloat(tokenAAmount);
    const amountB = parseFloat(tokenBAmount);

    if (amountA <= 0 || amountB <= 0) return false;

    if (!currentTokenABalance || !currentTokenBBalance) return false;

    const balanceAInUnits = parseFloat(
      formatUnits(currentTokenABalance.value, currentTokenABalance.decimals),
    );
    const balanceBInUnits = parseFloat(
      formatUnits(currentTokenBBalance.value, currentTokenBBalance.decimals),
    );

    if (amountA > balanceAInUnits || amountB > balanceBInUnits) return false;

    // Check if tokens need approval and are approved
    if (needsApprovalA && !isApprovedA) return false;
    if (needsApprovalB && !isApprovedB) return false;

    // Check if user has enough ETH for gas fees
    if (!ethBalance) return false;

    const ethBalanceInUnits = parseFloat(
      formatUnits(ethBalance.value, ethBalance.decimals),
    );

    // Reserve minimum ETH for gas (0.01 ETH should be enough for most transactions)
    const minEthForGas = 0.01;

    if (ethBalanceInUnits < minEthForGas) return false;

    return true;
  }, [
    isConnected,
    tokenA,
    tokenB,
    tokenAAmount,
    tokenBAmount,
    quote,
    currentTokenABalance,
    currentTokenBBalance,
    ethBalance,
    needsApprovalA,
    isApprovedA,
    needsApprovalB,
    isApprovedB,
  ]);

  // Swap tokens positions
  const handleSwapTokens = useCallback(() => {
    if (!tokenA || !tokenB) return;

    const tempToken = tokenA;
    const tempAmount = tokenAAmount;

    setTokenA(tokenB);
    setTokenB(tempToken);
    setTokenAAmount(tokenBAmount);
    setTokenBAmount(tempAmount);
  }, [
    tokenA,
    tokenB,
    tokenAAmount,
    tokenBAmount,
    setTokenA,
    setTokenB,
    setTokenAAmount,
    setTokenBAmount,
  ]);

  // Approve all tokens at once
  const handleApproveAll = useCallback(async () => {
    if (!tokenA || !tokenB) return;

    const promises = [];

    // Add tokenA approval if needed
    if (needsApprovalA && !isApprovedA) {
      promises.push(approveA());
    }

    // Add tokenB approval if needed
    if (needsApprovalB && !isApprovedB) {
      promises.push(approveB());
    }

    // Execute all approvals in parallel
    if (promises.length > 0) {
      try {
        await Promise.all(promises);
      } catch (error) {
        // Batch approval failed - individual functions will handle errors
        // Individual approval functions will handle their own error toasts
      }
    }
  }, [
    tokenA,
    tokenB,
    needsApprovalA,
    isApprovedA,
    needsApprovalB,
    isApprovedB,
    approveA,
    approveB,
  ]);

  // Execute add liquidity
  const handleAddLiquidity = useCallback(async () => {
    if (!canAddLiquidity || !quote || !tokenA || !tokenB || !address) return;

    try {
      // Validate inputs before proceeding
      if (parseFloat(tokenAAmount) <= 0 || parseFloat(tokenBAmount) <= 0) {
        throw new Error("Invalid token amounts");
      }

      if (!currentTokenABalance || !currentTokenBBalance) {
        throw new Error("Unable to fetch token balances");
      }

      const balanceAInUnits = parseFloat(
        formatUnits(currentTokenABalance.value, currentTokenABalance.decimals),
      );
      const balanceBInUnits = parseFloat(
        formatUnits(currentTokenBBalance.value, currentTokenBBalance.decimals),
      );

      if (parseFloat(tokenAAmount) > balanceAInUnits) {
        throw new Error(`Insufficient ${tokenA.symbol} balance`);
      }

      if (parseFloat(tokenBAmount) > balanceBInUnits) {
        throw new Error(`Insufficient ${tokenB.symbol} balance`);
      }

      const deadline =
        Math.floor(Date.now() / 1000) + TRADING_CONFIG.DEADLINE_MINUTES * 60;
      const amountADesired = parseUnits(tokenAAmount, tokenA.decimals);
      const amountBDesired = parseUnits(tokenBAmount, tokenB.decimals);

      // Calculate minimum amounts with slippage protection
      const amountAMin = parseUnits(
        (parseFloat(tokenAAmount) * (1 - slippage / 100)).toFixed(
          tokenA.decimals,
        ),
        tokenA.decimals,
      );
      const amountBMin = parseUnits(
        (parseFloat(tokenBAmount) * (1 - slippage / 100)).toFixed(
          tokenB.decimals,
        ),
        tokenB.decimals,
      );

      await writeContract({
        ...CONTRACTS.ROUTER,
        functionName: "addLiquidity",
        args: [
          tokenA.address as Address,
          tokenB.address as Address,
          amountADesired,
          amountBDesired,
          amountAMin,
          amountBMin,
          address,
          BigInt(deadline),
        ],
      });
    } catch (err: any) {
      // Add liquidity failed

      // Show error toast
      addToast({
        title: "Add Liquidity Failed",
        description: err.message || "Failed to add liquidity",
        color: "danger",
        shouldShowTimeoutProgress: true,
      });
    }
  }, [
    canAddLiquidity,
    quote,
    tokenA,
    tokenB,
    address,
    tokenAAmount,
    tokenBAmount,
    slippage,
    currentTokenABalance,
    currentTokenBBalance,
    writeContract,
  ]);

  // Reset form after successful transaction
  useEffect(() => {
    if (isConfirmed) {
      // Show success toast
      addToast({
        title: "Liquidity Added Successfully!",
        description: "Liquidity added successfully!",
        color: "success",
        shouldShowTimeoutProgress: true,
      });

      // Simple form reset - no complex logic
      setTimeout(() => {
        setTokenAAmount("");
        setTokenBAmount("");
        setQuote(null);

        // Reset approval states
        resetApprovalA();
        resetApprovalB();

        // Refresh balances
        refetchEthBalance?.();
        refetchTokenABalance?.();
        refetchTokenBBalance?.();
      }, 100);
    }
  }, [isConfirmed, resetApprovalA, resetApprovalB]);

  // Reset loading states when error occurs or transaction is rejected
  useEffect(() => {
    if (error) {
      // Error occurred, loading states will be automatically reset by wagmi
      // Show error toast
      addToast({
        title: "Transaction Failed",
        description: error.message || "Failed to add liquidity",
        color: "danger",
        shouldShowTimeoutProgress: true,
      });
    }
  }, [error]);

  return {
    // State
    tokenA,
    tokenB,
    tokenAAmount,
    tokenBAmount,
    slippage,
    quote,
    currentTokenABalance,
    currentTokenBBalance,
    pairAddress,
    reserves,

    // Loading states
    isLoading: isPending || isConfirming,
    isPending,
    isConfirming,
    isConfirmed,
    error,

    // Approval states
    needsApprovalA,
    needsApprovalB,
    isApprovingA,
    isApprovingB,
    isApprovedA,
    isApprovedB,

    // Computed
    canAddLiquidity,
    availableTokens: tokens,

    // Actions
    setTokenA,
    setTokenB,
    setTokenAAmount,
    setTokenBAmount,
    setSlippage,
    handleMaxTokenA,
    handleMaxTokenB,
    handleAddLiquidity,
    handleSwapTokens,
    approveA,
    approveB,
    handleApproveAll,
  };
}
