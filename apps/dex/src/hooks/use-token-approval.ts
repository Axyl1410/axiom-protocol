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
    console.log("🔐 APPROVAL CHECK:");
    console.log("  Token:", token?.symbol, "(" + token?.address + ")");
    console.log("  Amount:", amount);
    console.log("  Allowance:", allowance?.toString() || "undefined");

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

    // If allowance is not loaded yet, assume approval is needed
    if (allowance === undefined) {
      console.log("  ⏳ Allowance not loaded - assume approval needed");
      return true;
    }

    const amountBN = parseUnits(amount, token.decimals);
    const needsApprovalResult = (allowance as bigint) < amountBN;

    console.log("  Amount (wei):", amountBN.toString());
    console.log("  Allowance (wei):", (allowance as bigint).toString());
    console.log("  Needs Approval:", needsApprovalResult ? "✅ YES" : "❌ NO");

    return needsApprovalResult;
  }, [token, amount, allowance]);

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
    }
  }, [token, amount, address, writeContract, allowance]);

  // Check if actually approved (allowance >= amount)
  const isApproved = useMemo(() => {
    console.log("✅ IS APPROVED CHECK:");
    console.log("  Token:", token?.symbol);
    console.log("  Amount:", amount);
    console.log("  Allowance:", allowance?.toString() || "undefined");

    if (!token || !amount || allowance === undefined) {
      console.log("  ❌ Missing data - not approved");
      return false;
    }

    const amountBN = parseUnits(amount, token.decimals);
    const isApprovedResult = (allowance as bigint) >= amountBN;

    console.log("  Amount (wei):", amountBN.toString());
    console.log("  Allowance (wei):", (allowance as bigint).toString());
    console.log("  Is Approved:", isApprovedResult ? "✅ YES" : "❌ NO");

    return isApprovedResult;
  }, [token, amount, allowance]);

  return {
    needsApproval,
    allowance,
    isApproving: isPending || isConfirming,
    isApproved,
    approve,
    refetchAllowance,
  };
}
