"use client";

import { Button } from "@heroui/button";

interface SwapButtonProps {
  canSwap: boolean;
  isPending: boolean;
  isConfirming: boolean;
  fromToken?: { symbol: string } | null;
  toToken?: { symbol: string } | null;
  fromAmount: string;
  currentBalance?: { value: bigint; decimals: number } | null;
  ethBalance?: { value: bigint; decimals: number } | null;
  onSwap: () => void;
  className?: string;
}

export function SwapButton({
  canSwap,
  isPending,
  isConfirming,
  fromToken,
  toToken,
  fromAmount,
  currentBalance,
  ethBalance,
  onSwap,
  className = "",
}: SwapButtonProps) {
  const formatBalance = (
    value: bigint,
    decimals: number,
    precision: number,
  ) => {
    const divisor = BigInt(10 ** decimals);
    const quotient = value / divisor;
    const remainder = value % divisor;
    const remainderStr = remainder.toString().padStart(decimals, "0");
    const decimalPart = remainderStr.slice(0, precision);

    return `${quotient.toString()}.${decimalPart}`;
  };

  const getButtonText = () => {
    if (isPending) {
      return <div className="flex items-center gap-2">Processing Swap...</div>;
    }

    if (isConfirming) {
      return (
        <div className="flex items-center gap-2">Confirming Transaction...</div>
      );
    }

    if (!fromToken || !toToken) {
      return "Select tokens to swap";
    }

    if (!fromAmount || parseFloat(fromAmount) <= 0) {
      return "Enter amount to swap";
    }

    if (!currentBalance) {
      return "Loading balance...";
    }

    if (
      parseFloat(fromAmount) >
      parseFloat(
        formatBalance(currentBalance.value, currentBalance.decimals, 6),
      )
    ) {
      return `Insufficient ${fromToken.symbol} balance`;
    }

    if (
      ethBalance &&
      parseFloat(formatBalance(ethBalance.value, ethBalance.decimals, 6)) < 0.01
    ) {
      return "Insufficient ETH for gas fees";
    }

    return "Swap Tokens";
  };

  return (
    <>
      {/* Show loading screen when swapping */}
      {/* {(isPending || isConfirming) && <LoadingScreen />} */}

      <Button
        className={`w-full bg-gradient-to-r from-blue-500 to-purple-600 py-3 font-semibold text-white ${className}`}
        color="primary"
        isDisabled={!canSwap}
        isLoading={isPending || isConfirming}
        size="lg"
        onPress={onSwap}
      >
        {getButtonText()}
      </Button>
    </>
  );
}

export default SwapButton;
