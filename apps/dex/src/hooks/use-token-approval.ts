"use client";

import { addToast } from "@heroui/toast";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Address, formatUnits, parseUnits } from "viem";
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
    console.log("🔐 APPROVAL CHECK:");
    console.log("  Token:", token?.symbol, "(" + token?.address + ")");
    console.log("  Amount:", amount);
    console.log("  Allowance:", allowance?.toString() || "undefined");
    console.log("  Router Address:", CONTRACT_ADDRESSES.ROUTER);
    console.log("  User Address:", address);

    // Native ETH doesn't need approval
    if (
      !token ||
      token.address === "0x0000000000000000000000000000000000000000"
    ) {
      console.log("  ❌ Native ETH - no approval needed");
      return false;
    }

    // If no amount specified, no approval needed
    if (!amount || parseFloat(amount) <= 0) {
      console.log("  ❌ No amount - no approval needed");
      return false;
    }

    // Check if approval is needed based on transaction status
    console.log("  🔒 APPROVAL STATUS CHECK");
    console.log(
      "  Amount (wei):",
      amount ? parseUnits(amount, token.decimals).toString() : "0",
    );
    console.log("  Allowance (wei):", allowance?.toString() || "undefined");
    if (allowance) {
      console.log(
        "  Allowance (tokens):",
        formatUnits(allowance as bigint, token.decimals),
      );
    }

    // If locally approved, no more approval needed
    if (isApprovedLocal) {
      console.log("  Needs Approval: ❌ NO (Locally approved)");
      return false;
    }

    console.log("  Needs Approval: ✅ YES (Approval required)");
    return true;
  }, [token, amount, allowance, isApprovedLocal]);

  // Approve token
  const approve = useCallback(async () => {
    if (!token || !amount || !address) return;

    try {
      const amountToApprove = parseUnits(amount, token.decimals);

      console.log("🔐 TOKEN APPROVAL:");
      console.log("=================");
      console.log("  Token:", token.symbol, "(" + token.address + ")");
      console.log("  Amount:", amount, token.symbol);
      console.log("  Amount to Approve (wei):", amountToApprove.toString());
      console.log("  Router Address:", CONTRACT_ADDRESSES.ROUTER);
      console.log("  User Address:", address);
      console.log("  Current Allowance:", allowance?.toString() || "0");
      console.log("=================");

      await writeContract({
        address: token.address as Address,
        abi: CONTRACTS.ERC20.abi,
        functionName: "approve",
        args: [CONTRACT_ADDRESSES.ROUTER as Address, amountToApprove],
        gas: 100000n, // Reduced gas limit for approval
        gasPrice: 1000000000n, // 1 gwei
      });
    } catch (err) {
      console.error("Approval failed:", err);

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
      console.log("🔄 Refetching allowance after successful approval");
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
      console.log("🔄 AMOUNT CHANGED - Reset approval status");
      setIsApprovedLocal(false);
    }
  }, [amount]);

  // Debug: Log allowance changes
  useEffect(() => {
    if (allowance !== undefined) {
      console.log("🔄 ALLOWANCE UPDATED:");
      console.log("  Token:", token?.symbol);
      console.log("  Amount:", amount);
      console.log("  New Allowance:", allowance?.toString() || "undefined");
      console.log(
        "  Amount (wei):",
        amount ? parseUnits(amount, token?.decimals || 18).toString() : "0",
      );
      console.log(
        "  Needs Approval:",
        amount && allowance && allowance !== null
          ? (allowance as bigint) < parseUnits(amount, token?.decimals || 18)
          : false,
      );
    }
  }, [allowance, token, amount]);

  // Check if actually approved (true after successful approval transaction)
  const isApproved = useMemo(() => {
    console.log("✅ IS APPROVED CHECK:");
    console.log("  Token:", token?.symbol);
    console.log("  Amount:", amount);
    console.log("  Allowance:", allowance?.toString() || "undefined");
    console.log("  Is Approved Local:", isApprovedLocal);

    // If locally approved, consider it approved
    if (isApprovedLocal) {
      console.log("  Is Approved: ✅ YES (Locally approved)");
      return true;
    }

    console.log("  Is Approved: ❌ NO (Not approved)");
    return false;
  }, [token, amount, allowance, isApprovedLocal]);

  // Function to reset approval status (called after successful swap)
  const resetApproval = useCallback(() => {
    console.log("🔄 RESET APPROVAL STATUS");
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
