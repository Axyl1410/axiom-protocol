"use client";

import { addToast } from "@heroui/toast";
import { useCallback, useEffect, useMemo, useState } from "react";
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

  // Local state to track approval status
  const [isApprovedLocal, setIsApprovedLocal] = useState(false);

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
    // Native ETH doesn't need approval
    if (
      !token ||
      token.address === "0x0000000000000000000000000000000000000000"
    ) {
      return false;
    }

    // If no amount specified, no approval needed
    if (!amount || parseFloat(amount) <= 0) {
      return false;
    }

    // If locally approved, no more approval needed
    if (isApprovedLocal) {
      return false;
    }

    return true;
  }, [token, amount, allowance, isApprovedLocal]);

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
        gas: 100000n, // Reduced gas limit for approval
        gasPrice: 1000000000n, // 1 gwei
      });
    } catch (err) {
      // Approval failed

      // Show error toast
      addToast({
        title: "Approval Failed",
        description:
          err instanceof Error ? err.message : "Failed to approve token",
        color: "danger",
        shouldShowTimeoutProgress: true,
      });
    }
  }, [token, amount, address, writeContract, allowance]);

  // Set approved status and refetch allowance after successful approval
  useEffect(() => {
    if (isConfirmed && refetchAllowance) {
      refetchAllowance();
      setIsApprovedLocal(true); // Mark as approved locally

      // Show success toast
      addToast({
        title: "Approval Successful!",
        description: `${token?.symbol} has been approved for swapping`,
        color: "success",
        shouldShowTimeoutProgress: true,
      });
    }
  }, [isConfirmed, refetchAllowance, token?.symbol]);

  // Reset approval status when amount changes (require new approval for new amount)
  useEffect(() => {
    if (amount && parseFloat(amount) > 0) {
      setIsApprovedLocal(false);
    }
  }, [amount]);

  // Allowance updated

  // Check if actually approved (true after successful approval transaction)
  const isApproved = useMemo(() => {
    // If locally approved, consider it approved
    if (isApprovedLocal) {
      return true;
    }

    return false;
  }, [token, amount, allowance, isApprovedLocal]);

  // Function to reset approval status (called after successful swap)
  const resetApproval = useCallback(() => {
    setIsApprovedLocal(false);
  }, []);

  return {
    needsApproval,
    allowance,
    isApproving: isPending || isConfirming,
    isApproved,
    approve,
    refetchAllowance,
    resetApproval,
  };
}
