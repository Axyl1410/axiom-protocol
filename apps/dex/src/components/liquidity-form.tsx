"use client";

import { Button } from "@heroui/button";
import { Card, CardBody, CardHeader } from "@heroui/card";
import {
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/dropdown";
import { Input } from "@heroui/input";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/modal";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpDown, Info, Plus, Settings, TrendingUp } from "lucide-react";

import { ApprovalButton } from "./approval-button";
import { ApproveAllButton } from "./approve-all-button";

import { useLiquidity } from "@/hooks/use-liquidity";
import { formatBalance } from "@/lib/utils";

// Helper function to get user-friendly error messages
function getErrorMessage(error: any): string {
  if (!error) return "An unknown error occurred";

  const errorMessage = error.message || error.toString();

  // Common error patterns and their user-friendly messages
  if (errorMessage.includes("insufficient funds")) {
    return "Insufficient balance. Please check your wallet balance and ensure you have enough tokens for adding liquidity plus gas fees.";
  }

  if (errorMessage.includes("user rejected")) {
    return "Transaction was cancelled by user. Please try again if you want to proceed with adding liquidity.";
  }

  if (errorMessage.includes("slippage")) {
    return "Slippage tolerance exceeded. Try increasing your slippage tolerance or adjusting the token amounts.";
  }

  if (errorMessage.includes("deadline")) {
    return "Transaction deadline exceeded. Please try again with a fresh transaction.";
  }

  if (errorMessage.includes("allowance")) {
    return "Insufficient token allowance. Please approve the token spending first.";
  }

  if (errorMessage.includes("network")) {
    return "Network error. Please check your internet connection and try again.";
  }

  if (errorMessage.includes("gas")) {
    return "Gas estimation failed. Please try again or increase gas limit.";
  }

  if (errorMessage.includes("liquidity")) {
    return "Liquidity addition failed. Please check token amounts and try again.";
  }

  // Return the original error message if no pattern matches
  return errorMessage;
}

// Helper component for token icon display
function TokenIcon({ token }: { token: { icon: string; symbol: string } }) {
  return (
    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
      <span className="text-sm">{token.icon}</span>
    </div>
  );
}

// Slippage settings modal
function SlippageSettings({
  slippage,
  setSlippage,
  isOpen,
  onClose,
}: {
  slippage: number;
  setSlippage: (value: number) => void;
  isOpen: boolean;
  onClose: () => void;
}) {
  const presets = [0.1, 0.5, 1.0, 2.0];

  return (
    <Modal isOpen={isOpen} size="sm" onClose={onClose}>
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          Slippage Settings
        </ModalHeader>
        <ModalBody>
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">
                Slippage tolerance
              </p>
              <div className="grid grid-cols-4 gap-2">
                {presets.map((preset) => (
                  <Button
                    key={preset}
                    color={slippage === preset ? "primary" : "default"}
                    size="sm"
                    variant={slippage === preset ? "solid" : "bordered"}
                    onPress={() => setSlippage(preset)}
                  >
                    {preset}%
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <Input
                endContent="%"
                label="Custom slippage"
                max={50}
                min={0}
                placeholder="0.5"
                type="number"
                value={slippage.toString()}
                onValueChange={(value) => setSlippage(parseFloat(value) || 0)}
              />
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button color="primary" onPress={onClose}>
            Done
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

// Add liquidity confirmation modal
function LiquidityConfirmation({
  quote,
  tokenA,
  tokenB,
  isOpen,
  onClose,
  onConfirm,
}: {
  quote: any;
  tokenA: any;
  tokenB: any;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!quote || !tokenA || !tokenB) return null;

  return (
    <Modal isOpen={isOpen} size="md" onClose={onClose}>
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          Confirm Add Liquidity
        </ModalHeader>
        <ModalBody>
          <div className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                <div className="flex items-center gap-3">
                  <TokenIcon token={tokenA} />
                  <div>
                    <p className="font-medium">{quote.tokenAAmount}</p>
                    <p className="text-sm text-gray-600">{tokenA.symbol}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-center">
                <Plus className="h-4 w-4 text-gray-400" />
              </div>

              <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                <div className="flex items-center gap-3">
                  <TokenIcon token={tokenB} />
                  <div>
                    <p className="font-medium">{quote.tokenBAmount}</p>
                    <p className="text-sm text-gray-600">{tokenB.symbol}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Share of Pool</span>
                <span>{quote.shareOfPool.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">LP Tokens</span>
                <span>{quote.liquidityTokens}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Price Ratio</span>
                <span>
                  1 {tokenA.symbol} = {quote.priceRatio.toFixed(6)}{" "}
                  {tokenB.symbol}
                </span>
              </div>
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={onClose}>
            Cancel
          </Button>
          <Button color="primary" onPress={onConfirm}>
            Confirm Add Liquidity
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export default function LiquidityForm() {
  const {
    tokenA,
    tokenB,
    tokenAAmount,
    tokenBAmount,
    slippage,
    quote,
    currentTokenABalance,
    currentTokenBBalance,
    isPending,
    isConfirming,
    error,
    isConfirmed,
    canAddLiquidity,
    availableTokens,
    needsApprovalA,
    needsApprovalB,
    isApprovingA,
    isApprovingB,
    isApprovedA,
    isApprovedB,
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
  } = useLiquidity();

  const {
    isOpen: isSlippageOpen,
    onOpen: onSlippageOpen,
    onClose: onSlippageClose,
  } = useDisclosure();
  const {
    isOpen: isConfirmOpen,
    onOpen: onConfirmOpen,
    onClose: onConfirmClose,
  } = useDisclosure();

  const handleAddLiquidityClick = () => {
    if (canAddLiquidity) {
      onConfirmOpen();
    }
  };

  const handleConfirmAddLiquidity = () => {
    handleAddLiquidity();
    onConfirmClose();
  };

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
      initial={{ opacity: 0, y: 20 }}
      transition={{
        duration: 0.3,
        ease: "easeOut",
      }}
    >
      <Card className="mx-auto my-6 w-full max-w-lg py-4">
        <CardHeader className="flex items-center justify-between px-4 pt-0 sm:px-6">
          <h2 className="text-xl font-semibold">Add Liquidity</h2>
          <Button isIconOnly size="sm" variant="light" onPress={onSlippageOpen}>
            <Settings className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardBody className="space-y-4 px-4 sm:px-6">
          {/* Container for smooth layout transitions */}
          <div className="space-y-4">
            {/* Token A */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-600">Token A</p>
                {currentTokenABalance && (
                  <span className="text-sm text-gray-500">
                    Balance:{" "}
                    {formatBalance(
                      currentTokenABalance.value,
                      currentTokenABalance.decimals,
                      4,
                    )}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="w-full sm:w-32">
                  <Dropdown>
                    <DropdownTrigger>
                      <Button
                        className="w-full justify-start"
                        variant="bordered"
                      >
                        {tokenA ? (
                          <div className="flex items-center gap-2">
                            <TokenIcon token={tokenA} />
                            {tokenA.symbol}
                          </div>
                        ) : (
                          "Select Token"
                        )}
                      </Button>
                    </DropdownTrigger>
                    <DropdownMenu
                      aria-label="Token A selection"
                      onAction={(key) =>
                        setTokenA(
                          availableTokens.find((t) => t.address === key) ||
                            null,
                        )
                      }
                    >
                      {availableTokens.map((token) => (
                        <DropdownItem
                          key={token.address}
                          isDisabled={tokenB?.address === token.address}
                        >
                          <div className="flex items-center gap-2">
                            <TokenIcon token={token} />
                            <div>
                              <p className="font-medium">{token.symbol}</p>
                              <p className="text-xs text-gray-500">
                                {token.name}
                              </p>
                            </div>
                          </div>
                        </DropdownItem>
                      ))}
                    </DropdownMenu>
                  </Dropdown>
                </div>
                <div className="flex-1">
                  <Input
                    className="w-full"
                    endContent={
                      <Button
                        color="primary"
                        size="sm"
                        onPress={handleMaxTokenA}
                      >
                        Max
                      </Button>
                    }
                    min={0}
                    placeholder="0.00"
                    type="number"
                    value={tokenAAmount}
                    variant="bordered"
                    onValueChange={setTokenAAmount}
                  />
                </div>
              </div>
            </div>

            {/* Plus Icon with Swap Button */}
            <div className="flex items-center justify-center gap-3">
              <Button isIconOnly isDisabled size="sm" variant="light">
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                isIconOnly
                isDisabled={!tokenA || !tokenB}
                size="sm"
                variant="light"
                onPress={handleSwapTokens}
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            </div>

            {/* Token B */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-600">Token B</p>
                {currentTokenBBalance && (
                  <span className="text-sm text-gray-500">
                    Balance:{" "}
                    {formatBalance(
                      currentTokenBBalance.value,
                      currentTokenBBalance.decimals,
                      4,
                    )}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="w-full sm:w-32">
                  <Dropdown>
                    <DropdownTrigger>
                      <Button
                        className="w-full justify-start"
                        variant="bordered"
                      >
                        {tokenB ? (
                          <div className="flex items-center gap-2">
                            <TokenIcon token={tokenB} />
                            {tokenB.symbol}
                          </div>
                        ) : (
                          "Select Token"
                        )}
                      </Button>
                    </DropdownTrigger>
                    <DropdownMenu
                      aria-label="Token B selection"
                      onAction={(key) =>
                        setTokenB(
                          availableTokens.find((t) => t.address === key) ||
                            null,
                        )
                      }
                    >
                      {availableTokens.map((token) => (
                        <DropdownItem
                          key={token.address}
                          isDisabled={tokenA?.address === token.address}
                        >
                          <div className="flex items-center gap-2">
                            <TokenIcon token={token} />
                            <div>
                              <p className="font-medium">{token.symbol}</p>
                              <p className="text-xs text-gray-500">
                                {token.name}
                              </p>
                            </div>
                          </div>
                        </DropdownItem>
                      ))}
                    </DropdownMenu>
                  </Dropdown>
                </div>
                <div className="flex-1">
                  <Input
                    className="w-full"
                    endContent={
                      <Button
                        color="primary"
                        size="sm"
                        onPress={handleMaxTokenB}
                      >
                        Max
                      </Button>
                    }
                    min={0}
                    placeholder="0.00"
                    type="number"
                    value={tokenBAmount}
                    variant="bordered"
                    onValueChange={setTokenBAmount}
                  />
                </div>
              </div>
            </div>

            {/* Quote Information */}
            <AnimatePresence mode="wait">
              {quote && (
                <motion.div
                  key="quote-info"
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: {
                      duration: 0.3,
                      ease: "easeOut",
                      staggerChildren: 0.1,
                    },
                  }}
                  className="space-y-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800"
                  exit={{
                    opacity: 0,
                    y: -10,
                    scale: 0.95,
                    transition: { duration: 0.2 },
                  }}
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                >
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-blue-500" />
                    <span className="font-medium">Liquidity Details</span>
                  </div>
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2"
                    initial={{ opacity: 0 }}
                    transition={{ delay: 0.1, duration: 0.2 }}
                  >
                    <motion.div
                      animate={{ opacity: 1, x: 0 }}
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      transition={{ delay: 0.1 }}
                    >
                      <span className="text-gray-600">Share of Pool</span>
                      <span>{quote.shareOfPool.toFixed(2)}%</span>
                    </motion.div>
                    <motion.div
                      animate={{ opacity: 1, x: 0 }}
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      transition={{ delay: 0.15 }}
                    >
                      <span className="text-gray-600">LP Tokens</span>
                      <span>{quote.liquidityTokens}</span>
                    </motion.div>
                    <motion.div
                      animate={{ opacity: 1, x: 0 }}
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      transition={{ delay: 0.2 }}
                    >
                      <span className="text-gray-600">Price Ratio</span>
                      <span>
                        1 {tokenA?.symbol} = {quote.priceRatio.toFixed(6)}{" "}
                        {tokenB?.symbol}
                      </span>
                    </motion.div>
                    <motion.div
                      animate={{ opacity: 1, x: 0 }}
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      transition={{ delay: 0.25 }}
                    >
                      <span className="text-gray-600">Slippage</span>
                      <span>{slippage}%</span>
                    </motion.div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Transaction Status */}
            {error && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="rounded-lg bg-red-50 p-4 dark:bg-red-950"
                exit={{ opacity: 0, y: -10 }}
                initial={{ opacity: 0, y: -10 }}
              >
                <div className="mb-2 flex items-center gap-2 text-sm">
                  <Info className="h-4 w-4 text-red-500" />
                  <span className="font-medium text-red-700 dark:text-red-300">
                    Transaction Failed
                  </span>
                </div>
                <div className="text-sm text-red-600 dark:text-red-400">
                  <p className="mb-1 font-medium">Error Details:</p>
                  <p className="rounded border-l-2 border-red-300 bg-red-100 p-2 text-xs dark:border-red-700 dark:bg-red-900">
                    {getErrorMessage(error)}
                  </p>
                  <div className="mt-2 text-xs">
                    <p className="font-medium">Possible solutions:</p>
                    <ul className="mt-1 list-inside list-disc space-y-1">
                      <li>Check your wallet connection</li>
                      <li>Ensure sufficient balance for both tokens</li>
                      <li>Try increasing slippage tolerance</li>
                      <li>Verify token addresses are correct</li>
                      <li>Check if the liquidity pool exists</li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}

            {isConfirmed && (
              <motion.div
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-lg bg-green-50 p-4 dark:bg-green-950"
                initial={{ opacity: 0, scale: 0.95 }}
              >
                <div className="flex items-center gap-2 text-sm">
                  <div className="flex h-4 w-4 items-center justify-center rounded-full bg-green-500">
                    <svg
                      className="h-2 w-2 text-white"
                      fill="currentColor"
                      viewBox="0 0 8 8"
                    >
                      <path d="M6.564.75a.75.75 0 0 1 1.06 1.06L3.06 6.314a.75.75 0 0 1-1.06 0L.47 4.784a.75.75 0 0 1 1.06-1.06L2.53 4.784L6.564.75Z" />
                    </svg>
                  </div>
                  <span className="font-medium text-green-700 dark:text-green-300">
                    Liquidity Added Successfully!
                  </span>
                </div>
                <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                  Your liquidity has been added to the pool. You can now earn
                  trading fees from this pool.
                </p>
              </motion.div>
            )}

            {/* Conditional Button Display - Approval buttons or Add Liquidity button */}
            <div className="space-y-2">
              {/* Approve All Button - show when both tokens need approval */}
              {needsApprovalA &&
                !isApprovedA &&
                needsApprovalB &&
                !isApprovedB && (
                  <ApproveAllButton
                    isApproving={isApprovingA || isApprovingB}
                    tokenASymbol={tokenA?.symbol || ""}
                    tokenBSymbol={tokenB?.symbol || ""}
                    onApproveAll={handleApproveAll}
                  />
                )}

              {/* Individual Token Approvals - show only when one token needs approval */}
              {/* Token A Approval - only show if B doesn't need approval or B is already approved */}
              {needsApprovalA &&
                !isApprovedA &&
                (!needsApprovalB || isApprovedB) && (
                  <ApprovalButton
                    isApproving={isApprovingA}
                    tokenSymbol={tokenA?.symbol || ""}
                    onApprove={approveA}
                  />
                )}

              {/* Token B Approval - only show if A doesn't need approval or A is already approved */}
              {needsApprovalB &&
                !isApprovedB &&
                (!needsApprovalA || isApprovedA) && (
                  <ApprovalButton
                    isApproving={isApprovingB}
                    tokenSymbol={tokenB?.symbol || ""}
                    onApprove={approveB}
                  />
                )}

              {/* Add Liquidity Button - only show when no approvals needed or all approved */}
              {(!needsApprovalA || isApprovedA) &&
                (!needsApprovalB || isApprovedB) && (
                  <Button
                    className="w-full bg-gradient-to-r from-green-500 to-blue-600 py-3 font-semibold text-white"
                    color="primary"
                    isDisabled={!canAddLiquidity}
                    isLoading={isPending || isConfirming}
                    size="lg"
                    onPress={handleAddLiquidityClick}
                  >
                    {isPending ? (
                      <div className="flex items-center gap-2">
                        Processing Transaction...
                      </div>
                    ) : isConfirming ? (
                      <div className="flex items-center gap-2">
                        Confirming Transaction...
                      </div>
                    ) : canAddLiquidity ? (
                      "Add Liquidity"
                    ) : !tokenA || !tokenB ? (
                      "Select both tokens"
                    ) : !tokenAAmount || !tokenBAmount ? (
                      "Enter amounts for both tokens"
                    ) : parseFloat(tokenAAmount) <= 0 ||
                      parseFloat(tokenBAmount) <= 0 ? (
                      "Enter valid amounts"
                    ) : !currentTokenABalance || !currentTokenBBalance ? (
                      "Loading balances..."
                    ) : parseFloat(tokenAAmount) >
                        parseFloat(
                          formatBalance(
                            currentTokenABalance.value,
                            currentTokenABalance.decimals,
                            6,
                          ),
                        ) ||
                      parseFloat(tokenBAmount) >
                        parseFloat(
                          formatBalance(
                            currentTokenBBalance.value,
                            currentTokenBBalance.decimals,
                            6,
                          ),
                        ) ? (
                      "Insufficient balance"
                    ) : (
                      "Add Liquidity"
                    )}
                  </Button>
                )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Modals */}
      <SlippageSettings
        isOpen={isSlippageOpen}
        setSlippage={setSlippage}
        slippage={slippage}
        onClose={onSlippageClose}
      />

      <LiquidityConfirmation
        isOpen={isConfirmOpen}
        quote={quote}
        tokenA={tokenA}
        tokenB={tokenB}
        onClose={onConfirmClose}
        onConfirm={handleConfirmAddLiquidity}
      />
    </motion.div>
  );
}
