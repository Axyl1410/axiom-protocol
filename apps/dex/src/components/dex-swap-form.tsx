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
import { ArrowUpDown, Info, Settings, TrendingUp } from "lucide-react";

import { useSwap } from "@/hooks/use-swap";
import { formatBalance } from "@/lib/utils";
import GasFeeInfo from "./gas-fee-info";

// Helper function to get user-friendly error messages
function getErrorMessage(error: any): string {
  if (!error) return "An unknown error occurred";

  const errorMessage = error.message || error.toString();

  // Common error patterns and their user-friendly messages
  if (errorMessage.includes("insufficient funds")) {
    return "Insufficient balance. Please check your wallet balance and ensure you have enough tokens for the swap plus gas fees.";
  }

  if (errorMessage.includes("user rejected")) {
    return "Transaction was cancelled by user. Please try again if you want to proceed with the swap.";
  }

  if (errorMessage.includes("slippage")) {
    return "Slippage tolerance exceeded. Try increasing your slippage tolerance or reducing the swap amount.";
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

// Swap confirmation modal
function SwapConfirmation({
  quote,
  fromToken,
  toToken,
  isOpen,
  onClose,
  onConfirm,
}: {
  quote: any;
  fromToken: any;
  toToken: any;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!quote || !fromToken || !toToken) return null;

  return (
    <Modal isOpen={isOpen} size="md" onClose={onClose}>
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">Confirm Swap</ModalHeader>
        <ModalBody>
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
              <div className="flex items-center gap-3">
                <TokenIcon token={fromToken} />
                <div>
                  <p className="font-medium">{quote.fromAmount}</p>
                  <p className="text-sm text-gray-600">{fromToken.symbol}</p>
                </div>
              </div>
              <ArrowUpDown className="h-4 w-4 text-gray-400" />
              <div className="flex items-center gap-3">
                <TokenIcon token={toToken} />
                <div>
                  <p className="font-medium">{quote.toAmount}</p>
                  <p className="text-sm text-gray-600">{toToken.symbol}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Rate</span>
                <span>
                  1 {fromToken.symbol} = {quote.rate.toFixed(6)}{" "}
                  {toToken.symbol}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Price Impact</span>
                <span
                  className={
                    quote.priceImpact > 5 ? "text-red-500" : "text-green-500"
                  }
                >
                  {quote.priceImpact.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Trading Fee</span>
                <span>{quote.fee}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Minimum Received</span>
                <span>
                  {quote.minimumReceived} {toToken.symbol}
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
            Confirm Swap
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

export default function DexSwapForm() {
  const {
    fromToken,
    toToken,
    fromAmount,
    toAmount,
    slippage,
    isPending,
    isConfirming,
    quote,
    currentBalance,
    canSwap,
    availableTokens,
    error,
    isConfirmed,
    needsApproval,
    isApproving,
    isApproved,
    ethBalance,
    setFromToken,
    setToToken,
    setFromAmount,
    setToAmount,
    setSlippage,
    handleSwapTokens,
    handleMaxAmount,
    handleSwap,
    approve,
  } = useSwap();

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

  const handleSwapClick = () => {
    if (canSwap) {
      onConfirmOpen();
    }
  };

  const handleConfirmSwap = () => {
    handleSwap();
    onConfirmClose();
  };

  return (
    <motion.div
      className="w-full"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.3,
        ease: "easeOut",
      }}
    >
      <Card className="mx-auto my-6 w-full max-w-lg py-4">
        <CardHeader className="flex items-center justify-between px-6 pt-0">
          <h2 className="text-xl font-semibold">Swap</h2>
          <Button isIconOnly size="sm" variant="light" onPress={onSlippageOpen}>
            <Settings className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardBody className="space-y-4 px-6">
          {/* Container for smooth layout transitions */}
          <div className="space-y-4">
            {/* From Token */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-600">From</p>
                {currentBalance && (
                  <span className="text-sm text-gray-500">
                    Balance:{" "}
                    {formatBalance(
                      currentBalance.value,
                      currentBalance.decimals,
                      4,
                    )}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <div className="w-32">
                  <Dropdown>
                    <DropdownTrigger>
                      <Button
                        className="w-full justify-start"
                        variant="bordered"
                      >
                        {fromToken ? (
                          <div className="flex items-center gap-2">
                            <TokenIcon token={fromToken} />
                            {fromToken.symbol}
                          </div>
                        ) : (
                          "Select Token"
                        )}
                      </Button>
                    </DropdownTrigger>
                    <DropdownMenu
                      aria-label="From token selection"
                      onAction={(key) =>
                        setFromToken(
                          availableTokens.find((t) => t.address === key) ||
                            null,
                        )
                      }
                    >
                      {availableTokens.map((token) => (
                        <DropdownItem key={token.address}>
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
                        onPress={handleMaxAmount}
                      >
                        Max
                      </Button>
                    }
                    min={0}
                    placeholder="0.00"
                    type="number"
                    value={fromAmount}
                    variant="bordered"
                    onValueChange={setFromAmount}
                  />
                </div>
              </div>
            </div>

            {/* Swap Button */}
            <div className="-mb-2 flex justify-center">
              <Button
                isIconOnly
                size="sm"
                variant="light"
                onPress={handleSwapTokens}
              >
                <ArrowUpDown className="h-4 w-4" />
              </Button>
            </div>

            {/* To Token */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-600">To</p>
              <div className="flex gap-2">
                <div className="w-32">
                  <Dropdown>
                    <DropdownTrigger>
                      <Button
                        className="w-full justify-start"
                        variant="bordered"
                      >
                        {toToken ? (
                          <div className="flex items-center gap-2">
                            <TokenIcon token={toToken} />
                            {toToken.symbol}
                          </div>
                        ) : (
                          "Select Token"
                        )}
                      </Button>
                    </DropdownTrigger>
                    <DropdownMenu
                      aria-label="To token selection"
                      onAction={(key) =>
                        setToToken(
                          availableTokens.find((t) => t.address === key) ||
                            null,
                        )
                      }
                    >
                      {availableTokens.map((token) => (
                        <DropdownItem key={token.address}>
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
                    isReadOnly
                    className="w-full"
                    placeholder="0.00"
                    type="number"
                    value={toAmount}
                    variant="bordered"
                    onValueChange={setToAmount}
                  />
                </div>
              </div>
            </div>

            {/* Quote Information */}
            <AnimatePresence mode="wait">
              {quote && (
                <motion.div
                  key="quote-info"
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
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
                  exit={{
                    opacity: 0,
                    y: -10,
                    scale: 0.95,
                    transition: { duration: 0.2 },
                  }}
                  className="space-y-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800"
                >
                  <div className="flex items-center gap-2 text-sm">
                    <TrendingUp className="h-4 w-4 text-blue-500" />
                    <span className="font-medium">Quote Details</span>
                  </div>
                  <motion.div
                    className="grid grid-cols-2 gap-2 text-xs"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1, duration: 0.2 }}
                  >
                    <motion.div
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                    >
                      <span className="text-gray-600">Rate</span>
                      <span>
                        1 {fromToken?.symbol} = {quote.rate.toFixed(6)}{" "}
                        {toToken?.symbol}
                      </span>
                    </motion.div>
                    <motion.div
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 }}
                    >
                      <span className="text-gray-600">Price Impact</span>
                      <span
                        className={
                          quote.priceImpact > 5
                            ? "text-red-500"
                            : "text-green-500"
                        }
                      >
                        {quote.priceImpact.toFixed(2)}%
                      </span>
                    </motion.div>
                    <motion.div
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <span className="text-gray-600">Trading Fee</span>
                      <span>{quote.fee}%</span>
                    </motion.div>
                    <motion.div
                      className="flex justify-between"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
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
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="rounded-lg bg-red-50 p-4 dark:bg-red-950"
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
                      <li>Ensure sufficient balance for gas fees</li>
                      <li>Try increasing slippage tolerance</li>
                      <li>Verify token addresses are correct</li>
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}

            {isConfirmed && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-lg bg-green-50 p-4 dark:bg-green-950"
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
                    Swap Successful!
                  </span>
                </div>
                <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                  Your tokens have been swapped successfully. Transaction
                  confirmed on blockchain.
                </p>
              </motion.div>
            )}

            {/* Approval and Swap Buttons */}
            <div className="space-y-2">
              {needsApproval && !isApproved && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Button
                    className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 py-3 font-semibold text-white"
                    color="warning"
                    isLoading={isApproving}
                    size="lg"
                    onPress={approve}
                  >
                    {isApproving ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Approving {fromToken?.symbol}...
                      </div>
                    ) : (
                      `Approve ${fromToken?.symbol}`
                    )}
                  </Button>
                  <p className="mt-1 text-center text-xs text-gray-500 dark:text-gray-400">
                    You need to approve {fromToken?.symbol} before swapping
                  </p>
                </motion.div>
              )}

              <Button
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 py-3 font-semibold text-white"
                color="primary"
                isDisabled={!canSwap || isApproving}
                isLoading={(isPending && !isApproving) || isConfirming}
                size="lg"
                onPress={handleSwapClick}
              >
                {isPending && !isApproving ? (
                  <div className="flex items-center gap-2">
                    Processing Swap...
                  </div>
                ) : isConfirming ? (
                  <div className="flex items-center gap-2">
                    Confirming Transaction...
                  </div>
                ) : canSwap && !needsApproval ? (
                  "Swap Tokens"
                ) : needsApproval && !isApproved ? (
                  `Approve ${fromToken?.symbol} first`
                ) : !fromToken || !toToken ? (
                  "Select tokens to swap"
                ) : !fromAmount || parseFloat(fromAmount) <= 0 ? (
                  "Enter amount to swap"
                ) : !currentBalance ? (
                  "Loading balance..."
                ) : parseFloat(fromAmount) >
                  parseFloat(
                    formatBalance(
                      currentBalance.value,
                      currentBalance.decimals,
                      6,
                    ),
                  ) ? (
                  `Insufficient ${fromToken?.symbol} balance`
                ) : ethBalance &&
                  parseFloat(
                    formatBalance(ethBalance.value, ethBalance.decimals, 6),
                  ) < 0.01 ? (
                  "Insufficient ETH for gas fees"
                ) : (
                  "Swap Tokens"
                )}
              </Button>

              {/* Gas Fee Information */}
              <GasFeeInfo className="mt-2" />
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

      <SwapConfirmation
        fromToken={fromToken}
        isOpen={isConfirmOpen}
        quote={quote}
        toToken={toToken}
        onClose={onConfirmClose}
        onConfirm={handleConfirmSwap}
      />
    </motion.div>
  );
}
