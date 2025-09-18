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

import { useDexSwap } from "@/hooks/use-dex-swap";
import { formatBalance } from "@/lib/utils";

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
    isLoading,
    quote,
    currentBalance,
    currentPool,
    canSwap,
    availableTokens,
    setFromToken,
    setToToken,
    setFromAmount,
    setToAmount,
    setSlippage,
    handleSwapTokens,
    handleMaxAmount,
    handleSwap,
  } = useDexSwap();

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
      layout
      animate={{ height: "auto", opacity: 1, y: 0 }}
      className="w-full"
      initial={{ height: "auto", opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        ease: "easeInOut",
        layout: {
          duration: 0.4,
          ease: "easeInOut",
        },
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
                    <Button className="w-full justify-start" variant="bordered">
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
                        availableTokens.find((t) => t.address === key) || null,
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
                    <Button color="primary" size="sm" onPress={handleMaxAmount}>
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
                    <Button className="w-full justify-start" variant="bordered">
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
                        availableTokens.find((t) => t.address === key) || null,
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
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800"
                exit={{ opacity: 0, height: 0 }}
                initial={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center gap-2 text-sm">
                  <TrendingUp className="h-4 w-4 text-blue-500" />
                  <span className="font-medium">Quote Details</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rate</span>
                    <span>
                      1 {fromToken?.symbol} = {quote.rate.toFixed(6)}{" "}
                      {toToken?.symbol}
                    </span>
                  </div>
                  <div className="flex justify-between">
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
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Trading Fee</span>
                    <span>{quote.fee}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Slippage</span>
                    <span>{slippage}%</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pool Information */}
          {currentPool && (
            <div className="rounded-lg bg-blue-50 p-3 dark:bg-blue-950">
              <div className="mb-2 flex items-center gap-2 text-sm">
                <Info className="h-4 w-4 text-blue-500" />
                <span className="font-medium text-blue-700 dark:text-blue-300">
                  Liquidity Pool
                </span>
              </div>
              <div className="text-xs text-blue-600 dark:text-blue-400">
                <p>
                  {currentPool.tokenA.symbol}/{currentPool.tokenB.symbol} Pool
                </p>
                <p>
                  Total Liquidity: $
                  {currentPool.totalLiquidity.toLocaleString()}
                </p>
              </div>
            </div>
          )}

          {/* Swap Button */}
          <Button
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 py-3 font-semibold text-white"
            color="primary"
            isDisabled={!canSwap}
            isLoading={isLoading}
            size="lg"
            onPress={handleSwapClick}
          >
            {isLoading
              ? "Swapping..."
              : canSwap
                ? "Swap"
                : "Select tokens to swap"}
          </Button>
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
