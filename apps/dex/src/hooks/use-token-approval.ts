"use client";

import { useCallback, useMemo } from "react";
import { Address, parseUnits } from "viem";
import {
  useAccount,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { CONTRACTS, CONTRACT_ADDRESSES } from "@/config/contracts";
import { Token } from "@/types";

export function useTokenApproval(token: Token | null, amount: string) {
  const { address } = useAccount();
  const { writeContract, data: hash, isPending } = useWriteContract();

  // Wait for approval transaction confirmation
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({ hash });

  // Get current allowance
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: token?.address as Address,
    abi: CONTRACTS.ERC20.abi,
    functionName: "allowance",
    args:
      address && token
        ? [address, CONTRACT_ADDRESSES.ROUTER as Address]
        : undefined,
    query: {
      enabled:
        !!address &&
        !!token &&
        token.address !== "0x0000000000000000000000000000000000000000",
    },
  });

  // Check if approval is needed
  const needsApproval = useMemo(() => {
    if (!token || !amount || !allowance) return false;

    // Native ETH doesn't need approval
    if (token.address === "0x0000000000000000000000000000000000000000")
      return false;

    const amountBN = parseUnits(amount, token.decimals);

    return (allowance as bigint) < amountBN;
  }, [token, amount, allowance]);

  // Approve token
  const approve = useCallback(async () => {
    if (!token || !amount || !address) return;

    try {
      const amountToApprove = parseUnits(amount, token.decimals);

      await writeContract({
        address: token.address as Address,
        abi: CONTRACTS.ERC20.abi,
        functionName: "approve",
        args: [CONTRACT_ADDRESSES.ROUTER as Address, amountToApprove],
      });
    } catch (err) {
      console.error("Approval failed:", err);
    }
  }, [token, amount, address, writeContract]);

  return {
    needsApproval,
    allowance,
    isApproving: isPending || isConfirming,
    isApproved: isConfirmed,
    approve,
    refetchAllowance,
  };
}
