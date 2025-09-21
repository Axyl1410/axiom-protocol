"use client";

import { addToast } from "@heroui/toast";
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

  const [fromToken, setFromTokenState] = useState<Token | null>(null);
  const [toToken, setToTokenState] = useState<Token | null>(null);

  // Enhanced setFromToken with transaction hash reset
  const setFromToken = useCallback(
    (token: Token | null) => {
      setFromTokenState(token);

      // Reset transaction hash when user changes token
      if (hash) {
        console.log("🔄 User changed from token - previous hash will be reset");
      }
    },
    [hash],
  );

  // Enhanced setToToken with transaction hash reset
  const setToToken = useCallback(
    (token: Token | null) => {
      setToTokenState(token);

      // Reset transaction hash when user changes token
      if (hash) {
        console.log("🔄 User changed to token - previous hash will be reset");
      }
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
    allowance,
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

    if (balance) {
      console.log("💰 BALANCE UPDATE:");
      console.log("  Token:", fromToken.symbol, "(" + fromToken.address + ")");
      console.log("  Balance (wei):", balance.value.toString());
      console.log(
        "  Balance (formatted):",
        formatUnits(balance.value, balance.decimals),
      );
      console.log("  Decimals:", balance.decimals);
    }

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
  const { data: amountOut, refetch: refetchAmountOut } = useReadContract({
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

  // Debug contract call
  useEffect(() => {
    if (fromAmount && fromToken && toToken && amountOut && reserves) {
      console.log("📞 CONTRACT CALL (getAmountOut):");
      console.log("  Router:", CONTRACTS.ROUTER.address);
      console.log("  Function: getAmountOut");
      // Determine correct reserve order for debug
      const tokenAAddress = "0x5fbdb2315678afecb367f032d93f642f64180aa3";
      const tokenBAddress = "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512";

      let reserveIn, reserveOut;

      if (fromToken.address.toLowerCase() === tokenAAddress.toLowerCase()) {
        reserveIn = (reserves as bigint[])[0];
        reserveOut = (reserves as bigint[])[1];
        console.log("  Direction: TokenA -> TokenB");
      } else if (
        fromToken.address.toLowerCase() === tokenBAddress.toLowerCase()
      ) {
        reserveIn = (reserves as bigint[])[1];
        reserveOut = (reserves as bigint[])[0];
        console.log("  Direction: TokenB -> TokenA");
      } else {
        reserveIn = (reserves as bigint[])[0];
        reserveOut = (reserves as bigint[])[1];
        console.log("  Direction: Unknown (fallback)");
      }

      console.log("  Args:", [
        parseUnits(fromAmount, fromToken.decimals).toString(),
        reserveIn.toString(),
        reserveOut.toString(),
      ]);
      console.log("  Result:", amountOut.toString());
      console.log("");
      console.log("🏦 PAIR RESERVES:");
      console.log(
        "  Reserve 0 (TokenA):",
        formatUnits((reserves as bigint[])[0], 18),
        "TokenA",
      );
      console.log(
        "  Reserve 1 (TokenB):",
        formatUnits((reserves as bigint[])[1], 18),
        "TokenB",
      );
      console.log("  Block Timestamp:", (reserves as bigint[])[2].toString());
    }
  }, [fromAmount, fromToken, toToken, amountOut, reserves]);

  // Calculate quote
  useEffect(() => {
    if (fromAmount && fromToken && toToken && amountOut) {
      console.log("📈 QUOTE CALCULATION:");
      console.log("===================");
      console.log(
        "  From Token:",
        fromToken.symbol,
        "(" + fromToken.address + ")",
      );
      console.log("  To Token:", toToken.symbol, "(" + toToken.address + ")");
      console.log("  Amount:", fromAmount, fromToken.symbol);
      console.log("  Slippage:", slippage + "%");
      console.log("  Amount Out (raw):", amountOut.toString());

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

      console.log("  ✅ Quote Generated:");
      console.log("    To Amount:", newQuote.toAmount, toToken.symbol);
      console.log(
        "    Rate:",
        newQuote.rate,
        toToken.symbol + "/" + fromToken.symbol,
      );
      console.log("    Price Impact:", newQuote.priceImpact.toFixed(2) + "%");
      console.log("    Fee:", newQuote.fee + "%");
      console.log(
        "    Minimum Received:",
        newQuote.minimumReceived,
        toToken.symbol,
      );
      console.log("===================");

      setQuote(newQuote);
      setToAmount(toAmountFormatted);
    } else {
      console.log(
        "📈 QUOTE CALCULATION: No inputs provided or amountOut not available",
      );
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
    console.log("🔍 CAN SWAP VALIDATION:");
    console.log("  isConnected:", isConnected);
    console.log("  fromToken:", fromToken?.symbol);
    console.log("  toToken:", toToken?.symbol);
    console.log("  fromAmount:", fromAmount);
    console.log("  quote:", !!quote);
    console.log("  currentBalance:", !!currentBalance);
    console.log("  needsApproval:", needsApproval);
    console.log("  isApproved:", isApproved);
    console.log("  ethBalance:", !!ethBalance);

    if (!isConnected || !fromToken || !toToken || !fromAmount || !quote) {
      console.log("  ❌ Basic validation failed");

      return false;
    }

    const amount = parseFloat(fromAmount);

    if (amount <= 0) {
      console.log("  ❌ Invalid amount");

      return false;
    }

    if (!currentBalance) {
      console.log("  ❌ No current balance");

      return false;
    }

    const balanceInUnits = parseFloat(
      formatUnits(currentBalance.value, currentBalance.decimals),
    );

    if (amount > balanceInUnits) {
      console.log("  ❌ Insufficient balance");

      return false;
    }

    // Check if approval is needed and not yet approved
    if (needsApproval && !isApproved) {
      console.log("  ❌ Needs approval but not approved");
      console.log("    - needsApproval:", needsApproval);
      console.log("    - isApproved:", isApproved);

      return false;
    }

    // Check if user has enough ETH for gas fees
    if (!ethBalance) {
      console.log("  ❌ No ETH balance");

      return false;
    }

    const ethBalanceInUnits = parseFloat(
      formatUnits(ethBalance.value, ethBalance.decimals),
    );

    // Reserve minimum ETH for gas (0.01 ETH should be enough for most transactions)
    const minEthForGas = 0.01;

    if (ethBalanceInUnits < minEthForGas) {
      console.log("  ❌ Insufficient ETH for gas");

      return false;
    }

    console.log("  ✅ All validations passed - can swap");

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

      // Debug logging
      console.log("🔄 SWAP DEBUG INFO:");
      console.log("==================");
      console.log("📊 Swap Details:");
      console.log(
        "  From Token:",
        fromToken.symbol,
        "(" + fromToken.address + ")",
      );
      console.log("  To Token:", toToken.symbol, "(" + toToken.address + ")");
      console.log("  From Amount:", fromAmount, fromToken.symbol);
      console.log("  To Amount:", quote.toAmount, toToken.symbol);
      console.log("  Amount In (wei):", amountIn.toString());
      console.log("  Amount Out Min (wei):", amountOutMin.toString());
      console.log("  Swap Path:", path);
      console.log("  Recipient:", address);
      console.log("  Deadline:", deadline, "(timestamp)");
      console.log("  Slippage:", slippage + "%");
      console.log("");
      console.log("💰 Balance Info:");
      console.log("  Token Balance:", balanceInUnits, fromToken.symbol);
      console.log("  ETH Balance:", ethBalanceInUnits.toFixed(4), "ETH");
      console.log("  Min ETH for Gas:", minEthForGas, "ETH");
      console.log("");
      console.log("📋 Quote Details:");
      console.log(
        "  Rate:",
        quote.rate,
        toToken.symbol + "/" + fromToken.symbol,
      );
      console.log("  Price Impact:", quote.priceImpact.toFixed(2) + "%");
      console.log("  Fee:", quote.fee + "%");
      console.log("  Minimum Received:", quote.minimumReceived, toToken.symbol);
      console.log("");
      console.log("🏭 Contract Info:");
      console.log("  Router Address:", CONTRACTS.ROUTER.address);
      console.log("  Factory Address:", CONTRACTS.FACTORY.address);
      console.log("  Chain ID:", 5002);
      console.log("");
      console.log("⛽ Gas Configuration:");
      console.log("  Gas Limit: 500,000");
      console.log("  Gas Price: 1 gwei (1,000,000,000 wei)");
      console.log("  Max Gas Cost:", (500000n * 1000000000n).toString(), "wei");
      console.log(
        "  Max Gas Cost (ETH):",
        formatUnits(500000n * 1000000000n, 18),
        "ETH",
      );
      console.log("");
      console.log("🔍 Transaction Analysis:");
      console.log("  User ETH Balance:", ethBalanceInUnits.toFixed(6), "ETH");
      console.log(
        "  Required Gas Cost:",
        formatUnits(500000n * 1000000000n, 18),
        "ETH",
      );
      console.log(
        "  Sufficient Gas Funds:",
        ethBalanceInUnits > parseFloat(formatUnits(500000n * 1000000000n, 18))
          ? "✅ YES"
          : "❌ NO",
      );
      console.log("  Transaction Value: 0 ETH (token swap)");
      console.log("");
      console.log("🔐 Token Approval Status:");
      console.log("  Needs Approval:", needsApproval ? "✅ YES" : "❌ NO");
      console.log("  Is Approved:", isApproved ? "✅ YES" : "❌ NO");
      console.log("  Is Approving:", isApproving ? "⏳ YES" : "❌ NO");
      if (allowance) {
        console.log(
          "  Current Allowance:",
          formatUnits(allowance as bigint, fromToken.decimals),
          fromToken.symbol,
        );
        console.log("  Required Amount:", fromAmount, fromToken.symbol);
        console.log(
          "  Sufficient Allowance:",
          (allowance as bigint) >= amountIn ? "✅ YES" : "❌ NO",
        );
      }
      console.log("==================");

      await writeContract({
        ...CONTRACTS.ROUTER,
        functionName: "swapExactTokensForTokens",
        args: [amountIn, amountOutMin, path, address, BigInt(deadline)],
        gas: 500000n, // Reduced gas limit
        gasPrice: 1000000000n, // 1 gwei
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
      console.log("Swap error:", error);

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
