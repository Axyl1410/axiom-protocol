"use client";

import { Info } from "lucide-react";
import { useMemo } from "react";
import { formatUnits } from "viem";
import { useAccount, useBalance } from "wagmi";

interface GasFeeInfoProps {
  className?: string;
}

export function GasFeeInfo({ className = "" }: GasFeeInfoProps) {
  const { address } = useAccount();

  // Get ETH balance
  const { data: ethBalance } = useBalance({
    address: address,
    query: {
      enabled: !!address,
    },
  });

  const ethBalanceInfo = useMemo(() => {
    if (!ethBalance) return null;

    const balanceInEth = parseFloat(
      formatUnits(ethBalance.value, ethBalance.decimals),
    );

    const minEthForGas = 0.01;
    const isLowBalance = balanceInEth < minEthForGas;

    return {
      balance: balanceInEth,
      minRequired: minEthForGas,
      isLow: isLowBalance,
      formatted: balanceInEth.toFixed(4),
    };
  }, [ethBalance]);

  if (!ethBalanceInfo) return null;

  return (
    <div className={`flex items-center gap-2 text-xs ${className}`}>
      <Info className="h-3 w-3 text-blue-500" />
      <span className="text-gray-600">
        ETH Balance: {ethBalanceInfo.formatted} ETH
      </span>
      {ethBalanceInfo.isLow && (
        <span className="font-medium text-red-500">
          (Low - need ≥{ethBalanceInfo.minRequired} ETH for gas)
        </span>
      )}
    </div>
  );
}

export default GasFeeInfo;
