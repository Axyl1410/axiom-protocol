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
import { SwapQuote, Token } from "@/types";

export function useSwap() {
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, error, isPending } = useWriteContract();

  const [fromToken, setFromTokenState] = useState<Token | null>(null);
  const [toToken, setToTokenState] = useState<Token | null>(null);

  // Enhanced setFromToken with transaction hash reset
  const setFromToken = useCallback(
    (token: Token | null) => {
      setFromTokenState(token);
    },
    [hash],
  );

  // Enhanced setToToken with transaction hash reset
  const setToToken = useCallback(
    (token: Token | null) => {
      setToTokenState(token);
    },
    [hash],
  );
  const [fromAmount, setFromAmountState] = useState("");

  // Simple setFromAmount function - direct state setter
  const setFromAmount = setFromAmountState;
  const [toAmount, setToAmountState] = useState("");

  // Simple setToAmount function - direct state setter
  const setToAmount = setToAmountState;
  const [slippage, setSlippageState] = useState<number>(
    TRADING_CONFIG.DEFAULT_SLIPPAGE,
  );

  // Simple setSlippage function - direct state setter
  const setSlippage = setSlippageState;
  const [quote, setQuote] = useState<SwapQuote | null>(null);

  // Wait for transaction confirmation
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash });

  // Token approval for from token
  const {
    needsApproval,
    isApproving,
    isApproved,
    approve,
    refetchAllowance,
    resetApproval,
  } = useTokenApproval(fromToken, fromAmount);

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

    let balance = null;

    if (fromToken.address === "0x0000000000000000000000000000000000000000") {
      balance = ethBalance;
    } else {
      balance = tokenBalance;
    }

    // Balance updated

    return balance;
  }, [fromToken, ethBalance, tokenBalance]);

  // Get pair reserves first
  const { data: reserves } = useReadContract({
    address: "0x2b4505C5bDCF77992B289c0CC6b8583b29a82A7a" as Address, // Pair address
    abi: CONTRACTS.PAIR.abi,
    functionName: "getReserves",
    query: {
      enabled: !!fromToken && !!toToken,
    },
  });

  // Get amount out for exact amount in using real reserves
  const { data: amountOut } = useReadContract({
    ...CONTRACTS.ROUTER,
    functionName: "getAmountOut",
    args:
      fromAmount && fromToken && toToken && reserves
        ? (() => {
            // Determine correct reserve order based on token addresses
            // TokenA: 0x5fbdb2315678afecb367f032d93f642f64180aa3 (reserve0)
            // TokenB: 0xe7f1725e7734ce288f8367e1bb143e90bb3f0512 (reserve1)
            const tokenAAddress = "0x5fbdb2315678afecb367f032d93f642f64180aa3";
            const tokenBAddress = "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512";

            let reserveIn, reserveOut;

            if (
              fromToken.address.toLowerCase() === tokenAAddress.toLowerCase()
            ) {
              // TokenA -> TokenB: reserve0 (TokenA) -> reserve1 (TokenB)
              reserveIn = (reserves as bigint[])[0];
              reserveOut = (reserves as bigint[])[1];
            } else if (
              fromToken.address.toLowerCase() === tokenBAddress.toLowerCase()
            ) {
              // TokenB -> TokenA: reserve1 (TokenB) -> reserve0 (TokenA)
              reserveIn = (reserves as bigint[])[1];
              reserveOut = (reserves as bigint[])[0];
            } else {
              // Fallback to original order
              reserveIn = (reserves as bigint[])[0];
              reserveOut = (reserves as bigint[])[1];
            }

            return [
              parseUnits(fromAmount, fromToken.decimals),
              reserveIn,
              reserveOut,
            ];
          })()
        : undefined,
    query: {
      enabled:
        !!fromAmount &&
        !!fromToken &&
        !!toToken &&
        parseFloat(fromAmount) > 0 &&
        !!reserves,
    },
  });

  // Contract call completed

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

      // Calculate real price impact based on reserves
      let priceImpact = 0;

      if (reserves && Array.isArray(reserves) && reserves.length >= 2) {
        // Determine correct reserve order based on token addresses
        const tokenAAddress = "0x5fbdb2315678afecb367f032d93f642f64180aa3";
        const tokenBAddress = "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512";

        let reserveIn, reserveOut;

        if (fromToken.address.toLowerCase() === tokenAAddress.toLowerCase()) {
          // TokenA -> TokenB: reserve0 (TokenA) -> reserve1 (TokenB)
          reserveIn = parseFloat(
            formatUnits((reserves as bigint[])[0], fromToken.decimals),
          );
          reserveOut = parseFloat(
            formatUnits((reserves as bigint[])[1], toToken.decimals),
          );
        } else if (
          fromToken.address.toLowerCase() === tokenBAddress.toLowerCase()
        ) {
          // TokenB -> TokenA: reserve1 (TokenB) -> reserve0 (TokenA)
          reserveIn = parseFloat(
            formatUnits((reserves as bigint[])[1], fromToken.decimals),
          );
          reserveOut = parseFloat(
            formatUnits((reserves as bigint[])[0], toToken.decimals),
          );
        } else {
          // Fallback to original order
          reserveIn = parseFloat(
            formatUnits((reserves as bigint[])[0], fromToken.decimals),
          );
          reserveOut = parseFloat(
            formatUnits((reserves as bigint[])[1], toToken.decimals),
          );
        }

        const currentPrice = reserveOut / reserveIn;
        const newPrice = toAmountBN / fromAmountBN;

        priceImpact = Math.abs((newPrice - currentPrice) / currentPrice) * 100;
      }

      const minimumReceived = toAmountBN * (1 - slippage / 100);

      const newQuote: SwapQuote = {
        fromAmount,
        toAmount: toAmountFormatted,
        rate,
        priceImpact,
        fee: 0.3, // Fixed fee from contract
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
  }, [
    fromToken,
    toToken,
    fromAmount,
    toAmount,
    setFromToken,
    setToToken,
    setFromAmount,
    setToAmount,
  ]);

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
  }, [fromToken, currentBalance, setFromAmount]);

  // Validate swap
  const canSwap = useMemo(() => {
    if (!isConnected || !fromToken || !toToken || !fromAmount || !quote) {
      return false;
    }

    const amount = parseFloat(fromAmount);

    if (amount <= 0) {
      return false;
    }

    if (!currentBalance) {
      return false;
    }

    const balanceInUnits = parseFloat(
      formatUnits(currentBalance.value, currentBalance.decimals),
    );

    if (amount > balanceInUnits) {
      return false;
    }

    // Check if approval is needed and not yet approved
    if (needsApproval && !isApproved) {
      return false;
    }

    // Check if user has enough ETH for gas fees
    if (!ethBalance) {
      return false;
    }

    const ethBalanceInUnits = parseFloat(
      formatUnits(ethBalance.value, ethBalance.decimals),
    );

    // Reserve minimum ETH for gas (0.01 ETH should be enough for most transactions)
    const minEthForGas = 0.01;

    if (ethBalanceInUnits < minEthForGas) {
      return false;
    }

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
    ethBalance,
    reserves,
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
        throw new Error(`Insufficient ${fromToken.symbol} balance for swap`);
      }

      // Check ETH balance for gas fees
      if (!ethBalance) {
        throw new Error("Unable to fetch ETH balance for gas estimation");
      }

      const ethBalanceInUnits = parseFloat(
        formatUnits(ethBalance.value, ethBalance.decimals),
      );

      const minEthForGas = 0.01;

      if (ethBalanceInUnits < minEthForGas) {
        throw new Error(
          `Insufficient ETH for gas fees. You need at least ${minEthForGas} ETH but only have ${ethBalanceInUnits.toFixed(4)} ETH`,
        );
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

      // Execute swap transaction

      await writeContract({
        ...CONTRACTS.ROUTER,
        functionName: "swapExactTokensForTokens",
        args: [amountIn, amountOutMin, path, address, BigInt(deadline)],
        gas: 500000n, // Reduced gas limit
        gasPrice: 1000000000n, // 1 gwei
      });
    } catch (err: any) {
      // Swap failed

      // Parse and handle specific error types
      let userFriendlyMessage = err.message || "Transaction failed";

      if (
        err.message?.includes("insufficient funds") ||
        err.message?.includes("Insufficient funds")
      ) {
        userFriendlyMessage =
          "Insufficient funds for gas fees. Please add more ETH to your wallet.";
      } else if (err.message?.includes("user rejected") || err.code === 4001) {
        userFriendlyMessage = "Transaction was cancelled by user.";
      } else if (err.message?.includes("network")) {
        userFriendlyMessage =
          "Network error. Please check your connection and try again.";
      } else if (err.message?.includes("nonce")) {
        userFriendlyMessage = "Transaction nonce error. Please try again.";
      } else if (err.message?.includes("gas")) {
        userFriendlyMessage =
          "Gas estimation failed. Please try again with a higher gas limit.";
      }

      // Show error toast
      addToast({
        title: "Swap Failed",
        description: userFriendlyMessage,
        color: "danger",
        shouldShowTimeoutProgress: true,
      });

      // You could also emit this error to be caught by the UI
      throw new Error(userFriendlyMessage);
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
    reserves,
  ]);

  // Reset form after successful transaction
  useEffect(() => {
    if (isConfirmed) {
      // Show success toast
      addToast({
        title: "Swap Successful!",
        description: "Swap completed successfully!",
        color: "success",
        shouldShowTimeoutProgress: true,
      });

      // Simple form reset - no complex logic
      setTimeout(() => {
        setFromAmount("");
        setToAmount("");
        setQuote(null);

        // Refresh balances and reset approval
        refetchEthBalance?.();
        refetchTokenBalance?.();
        refetchAllowance?.();
        resetApproval?.();
      }, 100);
    }
  }, [isConfirmed]);

  // Reset loading states when error occurs or transaction is rejected
  useEffect(() => {
    if (error) {
      // Error occurred, loading states will be automatically reset by wagmi
      // Show error toast
      addToast({
        title: "Transaction Failed",
        description: error.message || "Transaction failed",
        color: "danger",
        shouldShowTimeoutProgress: true,
      });
    }
  }, [error]);

  return {
    // State
    fromToken,
    toToken,
    fromAmount,
    toAmount,
    slippage,
    quote,
    currentBalance,
    ethBalance,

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
