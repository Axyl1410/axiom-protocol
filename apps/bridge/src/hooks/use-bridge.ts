import { addToast } from "@heroui/toast";
import { useEffect, useState } from "react";
import { formatUnits, isAddress } from "viem";
import {
  useAccount,
  useBalance,
  useReadContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";

import { bridgeAbi, contractAddresses, erc20Abi } from "@/config/abi";

export interface Chain {
  id: number;
  name: string;
  icon: string;
}

export interface Token {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
}

export const chains: Chain[] = [
  {
    id: Number(process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001),
    name: "Local Source",
    icon: "🟩",
  },
  {
    id: Number(process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002),
    name: "Local Target",
    icon: "🟦",
  },
];

export const tokens: Token[] = [
  {
    address: "0xe7f1725e7734ce288f8367e1bb143e90bb3f0512", // ERC20 token address
    symbol: "USDC",
    name: "USD Coin",
    decimals: 18, // Fixed to 18 decimals
    icon: "💵",
  },
];

// Wrapped tokens for burn operations
export const wrappedTokens: Token[] = [
  {
    address: "0x5FbDB2315678afecb367f032d93F642f64180aa3", // Wrapped ETH address
    symbol: "wETH",
    name: "Wrapped Ethereum",
    decimals: 18,
    icon: "🔷",
  },
  {
    address: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0", // Wrapped USDC address
    symbol: "wUSDC",
    name: "Wrapped USD Coin",
    decimals: 18,
    icon: "💵",
  },
];

export function useBridge() {
  const { address, isConnected } = useAccount();
  const [fromChain, setFromChain] = useState<Chain>(chains[0]);
  const [toChain, setToChain] = useState<Chain>(chains[1]);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [amount, setAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [lastProcessedHash, setLastProcessedHash] = useState<string | null>(
    null,
  );
  const [currentHash, setCurrentHash] = useState<string | null>(null);

  // Automatically determine operation based on fromChain
  // Source chain (5001) = lock, Target chain (5002) = burn
  const operation: "lock" | "burn" =
    fromChain.id ===
    Number(process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001)
      ? "lock"
      : "burn";

  // Automatically update toChain when fromChain changes
  useEffect(() => {
    const sourceChainId = Number(
      process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001,
    );
    const targetChainId = Number(
      process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002,
    );

    if (fromChain.id === sourceChainId) {
      // If from is source, to should be target
      const targetChain = chains.find((c) => c.id === targetChainId);

      if (targetChain && toChain.id !== targetChainId) {
        setToChain(targetChain);
      }
    } else if (fromChain.id === targetChainId) {
      // If from is target, to should be source
      const sourceChain = chains.find((c) => c.id === sourceChainId);

      if (sourceChain && toChain.id !== sourceChainId) {
        setToChain(sourceChain);
      }
    }
  }, [fromChain, toChain]);

  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash: currentHash as `0x${string}` | undefined,
    });

  // Get token balance for ERC20 tokens
  const { data: tokenBalance, refetch: refetchTokenBalance } = useBalance({
    address: address,
    token:
      selectedToken?.address !== "0x0000000000000000000000000000000000000000"
        ? (selectedToken?.address as `0x${string}`)
        : undefined,
    query: {
      enabled:
        !!address &&
        !!selectedToken &&
        selectedToken.address !== "0x0000000000000000000000000000000000000000",
    },
  });

  // Get ETH balance for native ETH
  const { data: ethBalance, refetch: refetchEthBalance } = useBalance({
    address: address,
    query: {
      enabled: !!address,
    },
  });

  // Get current balance based on selected token
  const currentBalance =
    selectedToken?.address === "0x0000000000000000000000000000000000000000"
      ? ethBalance
      : tokenBalance;

  // Get current bridge address based on operation
  const currentBridgeAddress =
    operation === "lock"
      ? contractAddresses.lockBridge
      : contractAddresses.burnBridge;

  // Check if lock bridge is paused
  const { data: isLockBridgePaused } = useReadContract({
    address: contractAddresses.lockBridge as `0x${string}`,
    abi: bridgeAbi,
    functionName: "paused",
  });

  // Check if burn bridge is paused
  const { data: isBurnBridgePaused } = useReadContract({
    address: contractAddresses.burnBridge as `0x${string}`,
    abi: bridgeAbi,
    functionName: "paused",
  });

  // Get current bridge pause status based on operation
  const isPaused =
    operation === "lock" ? isLockBridgePaused : isBurnBridgePaused;

  // Get available tokens based on operation
  const availableTokens = operation === "lock" ? tokens : wrappedTokens;

  // Reset amount when token changes to avoid stale values
  useEffect(() => {
    if (selectedToken) {
      setAmount("");
    }
  }, [selectedToken?.address]);

  // Reset lastProcessedHash when context changes (token, chain, operation)
  useEffect(() => {
    setLastProcessedHash(null);
  }, [selectedToken?.address, fromChain.id, toChain.id, operation]);

  // Sync currentHash with wagmi hash and reset when context changes
  useEffect(() => {
    setCurrentHash(hash || null);
  }, [hash]);

  // Reset currentHash when context changes (token, chain, operation)
  useEffect(() => {
    setCurrentHash(null);
  }, [selectedToken?.address, fromChain.id, toChain.id, operation]);

  // Reset loading state when transaction is completed or failed
  useEffect(() => {
    if (isConfirmed || (currentHash && !isPending && !isConfirming)) {
      setIsLoading(false);

      // Refetch balances after transaction completion
      if (isConfirmed && currentHash && currentHash !== lastProcessedHash) {
        // Always refetch ETH balance
        refetchEthBalance();

        // Refetch token balance if it's an ERC20 token
        if (
          selectedToken?.address !==
          "0x0000000000000000000000000000000000000000"
        ) {
          refetchTokenBalance();
        }

        if (typeof window !== "undefined") {
          // eslint-disable-next-line no-console
          console.log("Transaction confirmed - refreshing balances");
        }

        // Show success toast only for NEW transactions
        addToast({
          title: `${operation === "lock" ? "Lock" : "Burn"} Successful!`,
          description: `Successfully ${operation === "lock" ? "locked" : "burned"} ${amount} ${selectedToken?.symbol} on ${operation === "lock" ? fromChain.name : fromChain.name}`,
          color: "success",
          shouldShowTimeoutProgress: true,
        });

        // Mark this hash as processed
        setLastProcessedHash(currentHash);
      }
    }
  }, [
    isConfirmed,
    currentHash,
    isPending,
    isConfirming,
    lastProcessedHash,
    refetchEthBalance,
    refetchTokenBalance,
    selectedToken?.address,
    operation,
    amount,
    fromChain.name,
    setLastProcessedHash,
  ]);

  // Get token allowance for lock bridge if ERC20
  const { data: lockAllowance } = useReadContract({
    address: selectedToken?.address as `0x${string}`,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address!, contractAddresses.lockBridge as `0x${string}`],
    query: {
      enabled:
        selectedToken?.address !==
          "0x0000000000000000000000000000000000000000" &&
        !!address &&
        operation === "lock",
    },
  });

  // Get token allowance for burn bridge if ERC20
  const { data: burnAllowance } = useReadContract({
    address: selectedToken?.address as `0x${string}`,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address!, contractAddresses.burnBridge as `0x${string}`],
    query: {
      enabled:
        selectedToken?.address !==
          "0x0000000000000000000000000000000000000000" &&
        !!address &&
        operation === "burn",
    },
  });

  // Get current allowance based on operation
  const allowance = operation === "lock" ? lockAllowance : burnAllowance;

  const handleSwapChains = () => {
    setFromChain(toChain);
    setToChain(fromChain);
  };

  // Custom setter for fromChain that auto-updates toChain
  const handleFromChainChange = (chain: Chain) => {
    setFromChain(chain);
    // The useEffect will handle updating toChain automatically
  };

  // Custom setter for toChain that auto-updates fromChain
  const handleToChainChange = (chain: Chain) => {
    const sourceChainId = Number(
      process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001,
    );
    const targetChainId = Number(
      process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002,
    );

    setToChain(chain);

    // Update fromChain to be the opposite of toChain
    if (chain.id === sourceChainId) {
      // If to is source, from should be target
      const targetChain = chains.find((c) => c.id === targetChainId);

      if (targetChain && fromChain.id !== targetChainId) {
        setFromChain(targetChain);
      }
    } else if (chain.id === targetChainId) {
      // If to is target, from should be source
      const sourceChain = chains.find((c) => c.id === sourceChainId);

      if (sourceChain && fromChain.id !== sourceChainId) {
        setFromChain(sourceChain);
      }
    }
  };

  const handleMaxAmount = async () => {
    if (!selectedToken) {
      return;
    }

    const isNativeEth =
      selectedToken.address === "0x0000000000000000000000000000000000000000";

    // Refetch balance to ensure we have the latest data
    const refreshedBalance = isNativeEth
      ? await refetchEthBalance()
      : await refetchTokenBalance();

    const relevantBalance = refreshedBalance.data;

    if (relevantBalance && relevantBalance.value > BigInt(0)) {
      const balanceInUnits = Number(
        formatUnits(relevantBalance.value, relevantBalance.decimals),
      );

      const maxAmount = isNativeEth
        ? Math.max(0, balanceInUnits - 0.01) // Reserve 0.01 ETH for gas
        : balanceInUnits;

      // Format to avoid scientific notation for small numbers
      const formattedAmount =
        maxAmount < 0.000001
          ? maxAmount.toFixed(18).replace(/\.?0+$/, "")
          : maxAmount.toString();

      setAmount(formattedAmount);
    } else {
      setAmount("0");
    }
  };

  const handleSetSelfAddress = () => {
    if (address) {
      setRecipientAddress(address);
    }
  };

  const refreshBalances = async () => {
    // Refresh both ETH and token balances
    const ethRefresh = refetchEthBalance();
    const tokenRefresh =
      selectedToken?.address !== "0x0000000000000000000000000000000000000000"
        ? refetchTokenBalance()
        : Promise.resolve();

    await Promise.all([ethRefresh, tokenRefresh]);

    if (typeof window !== "undefined") {
      // eslint-disable-next-line no-console
      console.log("Balances refreshed manually");
    }
  };

  // Handle token reset when operation changes (determined by chain selection)
  useEffect(() => {
    const newAvailableTokens = operation === "lock" ? tokens : wrappedTokens;

    if (
      selectedToken &&
      !newAvailableTokens.find((t) => t.address === selectedToken.address)
    ) {
      setSelectedToken(null);
      setAmount("");
    }
  }, [operation, selectedToken]);

  const needsApproval = () => {
    if (
      !selectedToken ||
      !amount ||
      selectedToken.address === "0x0000000000000000000000000000000000000000"
    ) {
      return false;
    }

    const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

    return !allowance || allowance < amountBigInt;
  };

  const handleApprove = async () => {
    if (!selectedToken || !amount) return;

    try {
      setIsLoading(true);
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      if (typeof window !== "undefined") {
        // eslint-disable-next-line no-console
        console.log("=== APPROVE TRANSACTION ===");
        // eslint-disable-next-line no-console
        console.log("Target contract:", selectedToken.address);
        // eslint-disable-next-line no-console
        console.log("Function: approve");
        // eslint-disable-next-line no-console
        console.log("Spender (bridge):", currentBridgeAddress);
        // eslint-disable-next-line no-console
        console.log("Amount:", amountBigInt.toString());
        // eslint-disable-next-line no-console
        console.log("=========================");
      }

      writeContract({
        address: selectedToken.address as `0x${string}`,
        abi: erc20Abi,
        functionName: "approve",
        args: [currentBridgeAddress as `0x${string}`, amountBigInt],
      });

      // Show pending toast when approval is submitted
      addToast({
        title: "Approval Transaction Submitted",
        description: `Approving ${selectedToken.symbol} for bridge contract...`,
        color: "primary",
        shouldShowTimeoutProgress: true,
      });
    } catch (error: any) {
      // Handle error appropriately
      setIsLoading(false);

      // Check if user cancelled the approval
      const errorMessage = error?.message || error?.toString() || "";
      const isUserRejection =
        errorMessage.includes("User rejected") ||
        errorMessage.includes("user rejected") ||
        errorMessage.includes("User denied") ||
        errorMessage.includes("user denied") ||
        errorMessage.includes("Transaction rejected") ||
        error?.code === 4001; // Standard error code for user rejection

      if (isUserRejection) {
        // eslint-disable-next-line no-console
        console.log("Approval cancelled by user");

        // Show cancellation toast for approval
        addToast({
          title: "Approval Cancelled",
          description: "You cancelled the token approval.",
          color: "default",
          shouldShowTimeoutProgress: true,
        });
      } else {
        // eslint-disable-next-line no-console
        console.error("Approval transaction error:", error);

        // Show error toast for approval
        addToast({
          title: "Approval Failed",
          description: `Failed to approve ${selectedToken?.symbol}. Please try again.`,
          color: "danger",
          shouldShowTimeoutProgress: true,
        });
      }
    }
  };

  const handleBridge = async () => {
    // Validation before proceeding
    const validationIssues = validateTransaction();

    if (validationIssues.length > 0) {
      // eslint-disable-next-line no-console
      console.error("Bridge validation failed:", validationIssues);

      // Show validation error toast
      addToast({
        title: "Validation Error",
        description: validationIssues.join(", "),
        color: "warning",
        shouldShowTimeoutProgress: true,
      });

      return;
    }

    try {
      setIsLoading(true);

      // Debug: Check amount and token details
      if (typeof window !== "undefined") {
        // eslint-disable-next-line no-console
        console.log("=== DEBUG BRIDGE TRANSACTION ===");
        // eslint-disable-next-line no-console
        console.log("Input amount string:", amount);
        // eslint-disable-next-line no-console
        console.log("Selected token:", selectedToken);
        // eslint-disable-next-line no-console
        console.log("Token decimals:", selectedToken?.decimals);
        // eslint-disable-next-line no-console
        console.log("Current balance:", currentBalance);
        // eslint-disable-next-line no-console
        console.log("Is bridge paused:", isPaused);
        // eslint-disable-next-line no-console
        console.log("Connected address:", address);
      }

      const amountBigInt = calculateTokenAmount(
        amount,
        selectedToken!.decimals,
      );

      if (typeof window !== "undefined") {
        // eslint-disable-next-line no-console
        console.log(
          "Parsed BigInt using custom formula:",
          amountBigInt.toString(),
        );
        // eslint-disable-next-line no-console
        console.log("Expected for 10 tokens:");
        // eslint-disable-next-line no-console
        console.log("- ETH (18 decimals):", "10000000000000000000");
        // eslint-disable-next-line no-console
        console.log("- USDC (18 decimals):", "10000000000000000000");
        // eslint-disable-next-line no-console
        console.log("Balance check - Amount:", amountBigInt.toString());
        // eslint-disable-next-line no-console
        console.log(
          "Balance check - Available:",
          currentBalance?.value.toString(),
        );
        // eslint-disable-next-line no-console
        console.log("================================");
      }

      if (operation === "lock") {
        // Lock tokens on lock bridge
        const isNativeToken =
          selectedToken!.address ===
          "0x0000000000000000000000000000000000000000";

        if (typeof window !== "undefined") {
          // eslint-disable-next-line no-console
          console.log("=== LOCK TRANSACTION ===");
          // eslint-disable-next-line no-console
          console.log("Target contract:", contractAddresses.lockBridge);
          // eslint-disable-next-line no-console
          console.log("Function: lock");
          // eslint-disable-next-line no-console
          console.log("Token address:", selectedToken!.address);
          // eslint-disable-next-line no-console
          console.log("Amount:", amountBigInt.toString());
          // eslint-disable-next-line no-console
          console.log("Recipient:", recipientAddress);
          // eslint-disable-next-line no-console
          console.log("Target chain:", toChain.id);
          // eslint-disable-next-line no-console
          console.log("Is native token:", isNativeToken);
          // eslint-disable-next-line no-console
          console.log(
            "Value field:",
            isNativeToken ? amountBigInt.toString() : "undefined",
          );
          // eslint-disable-next-line no-console
          console.log("======================");
        }

        writeContract({
          address: contractAddresses.lockBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "lock",
          args: [
            selectedToken!.address as `0x${string}`,
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(toChain.id),
          ],
          value: isNativeToken ? amountBigInt : undefined,
        });
      } else {
        // Burn wrapped tokens on burn bridge
        if (typeof window !== "undefined") {
          // eslint-disable-next-line no-console
          console.log("=== BURN TRANSACTION ===");
          // eslint-disable-next-line no-console
          console.log("Target contract:", contractAddresses.burnBridge);
          // eslint-disable-next-line no-console
          console.log("Function: burnWrapped");
          // eslint-disable-next-line no-console
          console.log("Token address:", selectedToken!.address);
          // eslint-disable-next-line no-console
          console.log("Amount:", amountBigInt.toString());
          // eslint-disable-next-line no-console
          console.log("Recipient:", recipientAddress);
          // eslint-disable-next-line no-console
          console.log("Source chain:", fromChain.id);
          // eslint-disable-next-line no-console
          console.log("======================");
        }

        writeContract({
          address: contractAddresses.burnBridge as `0x${string}`,
          abi: bridgeAbi,
          functionName: "burnWrapped",
          args: [
            selectedToken!.address as `0x${string}`,
            amountBigInt,
            recipientAddress as `0x${string}`,
            BigInt(fromChain.id),
          ],
        });
      }

      // Show pending toast when transaction is submitted
      addToast({
        title: `${operation === "lock" ? "Lock" : "Burn"} Transaction Submitted`,
        description: `Your ${operation === "lock" ? "lock" : "burn"} transaction is being processed...`,
        color: "primary",
        shouldShowTimeoutProgress: true,
      });
    } catch (error: any) {
      // Handle error appropriately
      setIsLoading(false);

      // Check if user cancelled the transaction
      const errorMessage = error?.message || error?.toString() || "";
      const isUserRejection =
        errorMessage.includes("User rejected") ||
        errorMessage.includes("user rejected") ||
        errorMessage.includes("User denied") ||
        errorMessage.includes("user denied") ||
        errorMessage.includes("Transaction rejected") ||
        error?.code === 4001; // Standard error code for user rejection

      if (isUserRejection) {
        // eslint-disable-next-line no-console
        console.log("Transaction cancelled by user");

        // Show cancellation toast
        addToast({
          title: "Transaction Cancelled",
          description: "You cancelled the transaction.",
          color: "default",
          shouldShowTimeoutProgress: true,
        });
      } else {
        // eslint-disable-next-line no-console
        console.error("Bridge transaction error:", error);

        // Show error toast
        addToast({
          title: `${operation === "lock" ? "Lock" : "Burn"} Failed`,
          description: `Failed to ${operation === "lock" ? "lock" : "burn"} ${selectedToken?.symbol}. Please try again.`,
          color: "danger",
          shouldShowTimeoutProgress: true,
        });
      }
    }
  };

  const canApprove = () => {
    // Basic validations
    if (!isConnected || !selectedToken || !amount) {
      return false;
    }

    // Only ERC20 tokens need approval
    if (
      selectedToken.address === "0x0000000000000000000000000000000000000000"
    ) {
      return false;
    }

    // Validate amount format
    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      // Check if amount is greater than 0
      if (amountBigInt <= BigInt(0)) {
        return false;
      }

      return true;
    } catch {
      // Invalid amount format
      return false;
    }
  };

  // Helper function to calculate amount using the correct formula
  const calculateTokenAmount = (
    inputAmount: string,
    decimals: number,
  ): bigint => {
    // For your system: const amountRaw = 10n * 10n ** BigInt(decimals)
    // This means if user inputs "10", it becomes 10 * 10^18 for 18 decimals
    const baseAmount = BigInt(Math.floor(parseFloat(inputAmount)));

    // Calculate 10^decimals using string multiplication since BigInt exponentiation requires ES2016+
    let decimalMultiplier = BigInt(1);

    for (let i = 0; i < decimals; i++) {
      decimalMultiplier *= BigInt(10);
    }

    const amountRaw = baseAmount * decimalMultiplier;

    return amountRaw;
  };

  const validateTransaction = () => {
    const issues: string[] = [];
    const sourceChainId = Number(
      process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001,
    );
    const targetChainId = Number(
      process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002,
    );

    // Check basic requirements
    if (!isConnected) {
      issues.push("Wallet not connected");
    }

    if (!selectedToken) {
      issues.push("No token selected");
    }

    if (!amount || parseFloat(amount) <= 0) {
      issues.push("Invalid amount");
    }

    if (!recipientAddress || !isAddress(recipientAddress.trim())) {
      issues.push("Invalid recipient address");
    }

    // Check chain validation for operations
    if (operation === "lock" && fromChain.id !== sourceChainId) {
      issues.push(
        `Lock operations must be performed on source chain (${sourceChainId}), but current fromChain is ${fromChain.id}`,
      );
    }

    if (operation === "burn" && fromChain.id !== targetChainId) {
      issues.push(
        `Burn operations must be performed on target chain (${targetChainId}), but current fromChain is ${fromChain.id}`,
      );
    }

    // Check bridge status
    if (isPaused) {
      issues.push(`${operation === "lock" ? "Lock" : "Burn"} bridge is paused`);
    }

    // Check balance
    if (selectedToken && amount && currentBalance) {
      try {
        const amountBigInt = calculateTokenAmount(
          amount,
          selectedToken.decimals,
        );

        if (amountBigInt > currentBalance.value) {
          issues.push(
            `Insufficient balance. Required: ${amount} ${selectedToken.symbol}, Available: ${formatUnits(currentBalance.value, currentBalance.decimals)}`,
          );
        }
      } catch {
        issues.push("Invalid amount format");
      }
    }

    // Check allowance for ERC20 tokens
    if (needsApproval()) {
      issues.push("Token approval required");
    }

    return issues;
  };

  const canBridge = () => {
    // Basic validations
    if (!isConnected || !selectedToken || !amount || !recipientAddress) {
      return false;
    }

    // Validate recipient address (check for empty string and whitespace)
    const trimmedRecipientAddress = recipientAddress.trim();

    if (!trimmedRecipientAddress || !isAddress(trimmedRecipientAddress)) {
      return false;
    }

    // Check if bridge is paused
    if (isPaused) {
      return false;
    }

    // Check if needs approval first
    if (needsApproval()) {
      return false;
    }

    // Validate amount format and balance
    try {
      const amountBigInt = calculateTokenAmount(amount, selectedToken.decimals);

      // Check if amount is greater than 0
      if (amountBigInt <= BigInt(0)) {
        return false;
      }

      // Check if user has sufficient balance
      if (!currentBalance || amountBigInt > currentBalance.value) {
        return false;
      }

      return true;
    } catch {
      // Invalid amount format
      return false;
    }
  };

  return {
    // State
    fromChain,
    toChain,
    selectedToken,
    amount,
    recipientAddress,
    operation,
    isLoading,

    // Computed
    currentBalance,
    isPaused,
    needsApproval: needsApproval(),
    canApprove: canApprove(),
    canBridge: canBridge(),
    currentBridgeAddress,
    availableTokens,
    validateTransaction,
    calculateTokenAmount,

    // Bridge status
    isLockBridgePaused,
    isBurnBridgePaused,

    // Transaction state
    hash: currentHash,
    isPending,
    isConfirming,
    isConfirmed,

    // Actions
    setFromChain,
    setToChain,
    handleFromChainChange,
    handleToChainChange,
    setSelectedToken,
    setAmount,
    setRecipientAddress,
    handleSwapChains,
    handleMaxAmount,
    handleSetSelfAddress,
    handleApprove,
    handleBridge,
    refreshBalances,
  };
}
