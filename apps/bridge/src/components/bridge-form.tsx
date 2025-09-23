"use client";

import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import {
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/dropdown";
import { Input } from "@heroui/input";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRightLeft } from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import { isAddress } from "viem";

import { LoadingScreen } from "./loading";

import { chains, useBridge } from "@/hooks/use-bridge";
import { formatBalance } from "@/lib/utils";

// Helper component for chain icon display
function ChainIcon({
  chain,
}: {
  chain: { iconUrl: string; iconBackground: string; name: string };
}) {
  return (
    <div
      className="flex h-8 w-8 items-center justify-center rounded-full"
      style={{ backgroundColor: chain.iconBackground }}
    >
      <Image
        alt={chain.name}
        className="h-8 w-8 rounded-full object-cover"
        height={24}
        src={chain.iconUrl}
        width={24}
      />
    </div>
  );
}

export default function BridgeForm() {
  const {
    fromChain,
    toChain,
    selectedToken,
    amount,
    recipientAddress,
    operation,
    isLoading,
    isTransactionInProgress,
    currentBalance,
    needsApproval,
    canApprove,
    canBridge,
    availableTokens,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    isApproving,
    isApprovalConfirmed,
    approvalHash,
    isSwitchingChain,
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
  } = useBridge();

  // Reset selected token when operation changes
  useEffect(() => {
    if (
      selectedToken &&
      !availableTokens.find((t) => t.address === selectedToken.address)
    ) {
      setSelectedToken(null);
    }
  }, [operation, selectedToken, availableTokens, setSelectedToken]);

  // Debug log for isSwitchingChain
  useEffect(() => {
    if (typeof window !== "undefined") {
      console.log("Bridge form isSwitchingChain:", isSwitchingChain);
    }
  }, [isSwitchingChain]);

  return (
    <>
      {/* Loading screen for chain switching */}
      {isSwitchingChain && <LoadingScreen />}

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
        <motion.div layout>
          <Card className="mx-auto w-full max-w-lg">
            <motion.div
              layout
              className="space-y-2 p-6"
              transition={{
                layout: {
                  duration: 0.4,
                  ease: "easeInOut",
                },
              }}
            >
              {/* Chain Selection */}
              <motion.div
                layout
                className="mb-8 flex flex-col items-stretch sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex-1">
                  <div className="relative">
                    <Dropdown>
                      <DropdownTrigger>
                        <Button
                          className="h-14 w-full justify-start border-1"
                          variant="bordered"
                        >
                          <div className="flex items-center gap-3">
                            <ChainIcon chain={fromChain} />
                            <div className="flex flex-col items-start">
                              <p className="block text-sm text-gray-500">
                                From
                              </p>
                              {fromChain.name}
                            </div>
                          </div>
                        </Button>
                      </DropdownTrigger>
                      <DropdownMenu
                        aria-label="Chain selection"
                        onAction={(key) =>
                          handleFromChainChange(
                            chains.find((c) => c.id === Number(key))!,
                          )
                        }
                      >
                        {chains.map((chain) => (
                          <DropdownItem key={chain.id}>
                            <div className="flex items-center gap-2">
                              <ChainIcon chain={chain} />
                              {chain.name}
                            </div>
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </Dropdown>
                  </div>
                </div>

                <div className="m-2 flex items-center justify-center sm:m-0 sm:mx-4">
                  <Button
                    isIconOnly
                    isDisabled={isSwitchingChain}
                    isLoading={isSwitchingChain}
                    size="sm"
                    variant="light"
                    onPress={handleSwapChains}
                  >
                    <ArrowRightLeft size={16} />
                  </Button>
                </div>

                <div className="flex-1">
                  <div className="relative">
                    <Dropdown>
                      <DropdownTrigger>
                        <Button
                          className="h-14 w-full justify-start"
                          variant="bordered"
                        >
                          <div className="flex items-center gap-3">
                            <ChainIcon chain={toChain} />
                            <div className="flex flex-col items-start">
                              <p className="block text-sm text-gray-500">To</p>
                              {toChain.name}
                            </div>
                          </div>
                        </Button>
                      </DropdownTrigger>
                      <DropdownMenu
                        aria-label="Target chain selection"
                        onAction={(key) =>
                          handleToChainChange(
                            chains.find((c) => c.id === Number(key))!,
                          )
                        }
                      >
                        {chains.map((chain) => (
                          <DropdownItem key={chain.id}>
                            <div className="flex items-center gap-2">
                              <ChainIcon chain={chain} />
                              {chain.name}
                            </div>
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </Dropdown>
                  </div>
                </div>
              </motion.div>

              {/* Token Selection and Amount Input - Same Row */}
              <motion.div layout>
                <div className="mb-2 grid grid-cols-2 gap-4">
                  <p className="block text-sm">Token</p>
                  <div className="flex items-center justify-between">
                    <p className="hidden text-sm sm:block">Amount</p>
                    <span className="text-xs text-gray-500">
                      My balance:{" "}
                      {currentBalance
                        ? formatBalance(
                            currentBalance.value,
                            currentBalance.decimals,
                            2,
                          )
                        : "0"}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  {/* Token Selection */}
                  <div className="min-w-[140px] flex-1">
                    <Dropdown>
                      <DropdownTrigger>
                        <Button
                          className="w-full justify-start"
                          variant="bordered"
                        >
                          {selectedToken ? (
                            <>
                              {selectedToken.icon} {selectedToken.symbol}
                            </>
                          ) : (
                            "Select Token"
                          )}
                        </Button>
                      </DropdownTrigger>
                      <DropdownMenu
                        aria-label="Token selection"
                        onAction={(key) =>
                          setSelectedToken(
                            availableTokens.find((t) => t.address === key) ||
                              null,
                          )
                        }
                      >
                        {availableTokens.map((token) => (
                          <DropdownItem key={token.address}>
                            {token.icon} {token.symbol}
                          </DropdownItem>
                        ))}
                      </DropdownMenu>
                    </Dropdown>
                  </div>

                  {/* Amount Input */}
                  <div className="min-w-[140px] flex-1">
                    <Input
                      className="w-full"
                      endContent={
                        <Button
                          className="min-w-12"
                          color="primary"
                          size="sm"
                          variant="solid"
                          onPress={handleMaxAmount}
                        >
                          Max
                        </Button>
                      }
                      min={0}
                      placeholder="0.00"
                      type="number"
                      value={amount}
                      variant="bordered"
                      onValueChange={setAmount}
                    />
                  </div>
                </div>
              </motion.div>

              {/* Bridge Contract Info */}
              {/* <motion.div layout>
              <Card className="mt-4">
                <CardHeader className="flex items-center gap-2 pb-2">
                  <div className="h-2 w-2 rounded-full bg-blue-500" />
                  <span className="text-sm font-medium">Bridge Contract</span>
                </CardHeader>
                <CardBody className="pt-0">
                  <div className="font-mono text-xs break-all text-gray-600 dark:text-gray-400">
                    {currentBridgeAddress}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <div
                      className={`relative h-2 w-2 rounded-full ${isPaused ? "bg-red-500" : "bg-green-500"}`}
                    />
                    <div
                      className={`absolute h-2 w-2 animate-ping rounded-full ${isPaused ? "bg-red-500" : "bg-green-500"}`}
                    />
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {isPaused ? "Paused" : "Active"}
                    </span>
                  </div>
                </CardBody>
              </Card>
            </motion.div> */}

              {/* Recipient Address */}
              <motion.div layout>
                <label className="mb-2 block text-sm" htmlFor="recipient-input">
                  Recipient address
                </label>
                <div className="flex">
                  <Input
                    className="flex-1"
                    classNames={{
                      input:
                        recipientAddress &&
                        recipientAddress.trim() &&
                        !isAddress(recipientAddress)
                          ? "border-red-500"
                          : "",
                    }}
                    endContent={
                      <Button
                        className="min-w-12"
                        color="primary"
                        size="sm"
                        variant="solid"
                        onPress={handleSetSelfAddress}
                      >
                        Self
                      </Button>
                    }
                    placeholder="0x123456..."
                    type="text"
                    value={recipientAddress}
                    variant="bordered"
                    onValueChange={setRecipientAddress}
                  />
                </div>
                {/* Fixed height container for error message */}
                <div className="mt-1 h-5">
                  <AnimatePresence mode="wait">
                    {recipientAddress &&
                      recipientAddress.trim() &&
                      !isAddress(recipientAddress) && (
                        <motion.p
                          key="error-message"
                          animate={{ opacity: 1, y: 0 }}
                          className="text-xs text-red-500"
                          exit={{ opacity: 0, y: -10 }}
                          initial={{ opacity: 0, y: 10 }}
                          transition={{ duration: 0.2 }}
                        >
                          Please enter a valid Ethereum address
                        </motion.p>
                      )}
                  </AnimatePresence>
                </div>
              </motion.div>

              {/* Action Buttons */}
              <motion.div layout>
                {needsApproval ? (
                  <Button
                    className="w-full text-white"
                    color="warning"
                    isDisabled={
                      !canApprove ||
                      isLoading ||
                      isApproving ||
                      isTransactionInProgress
                    }
                    isLoading={isLoading || isApproving}
                    variant="solid"
                    onPress={handleApprove}
                  >
                    {isLoading || isApproving
                      ? "Approving..."
                      : isTransactionInProgress
                        ? "Transaction In Progress..."
                        : `Approve ${selectedToken?.symbol}`}
                  </Button>
                ) : (
                  <Button
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white"
                    isDisabled={
                      !canBridge ||
                      isLoading ||
                      isPending ||
                      isConfirming ||
                      isTransactionInProgress
                    }
                    isLoading={isLoading || isPending || isConfirming}
                    variant="solid"
                    onPress={handleBridge}
                  >
                    {isLoading || isPending || isConfirming
                      ? "Processing..."
                      : isTransactionInProgress
                        ? "Transaction In Progress..."
                        : !recipientAddress || !recipientAddress.trim()
                          ? "Enter Recipient Address"
                          : recipientAddress.trim() &&
                              !isAddress(recipientAddress)
                            ? "Invalid Recipient Address"
                            : `${operation === "lock" ? "Lock" : "Burn"} Tokens`}
                  </Button>
                )}
              </motion.div>
            </motion.div>
          </Card>
        </motion.div>

        {/* Transaction Status - Outside Card */}
        <AnimatePresence mode="wait">
          {(hash || approvalHash) &&
            (isPending ||
              isConfirming ||
              isApproving ||
              isConfirmed ||
              isApprovalConfirmed) && (
              <motion.div
                key="transaction-status"
                animate={{
                  opacity: 1,
                  y: 0,
                  scaleY: 1,
                }}
                exit={{
                  opacity: 0,
                  y: -20,
                  scaleY: 0,
                }}
                initial={{
                  opacity: 0,
                  y: 20,
                  scaleY: 0,
                }}
                style={{
                  transformOrigin: "top",
                  overflow: "hidden",
                }}
                transition={{
                  duration: 0.4,
                  ease: "easeInOut",
                  layout: {
                    duration: 0.4,
                    ease: "easeInOut",
                  },
                }}
              >
                <Card className="mx-auto mt-4 w-full max-w-lg border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
                  <CardBody>
                    <motion.div
                      animate={{ opacity: 1 }}
                      initial={{ opacity: 0 }}
                      transition={{ delay: 0.1 }}
                    >
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        {approvalHash && !isApprovalConfirmed
                          ? "Approval"
                          : "Bridge"}{" "}
                        Transaction hash: {(hash || approvalHash)?.slice(0, 10)}
                        ...
                        {(hash || approvalHash)?.slice(-8)}
                      </p>
                    </motion.div>

                    <AnimatePresence mode="wait">
                      {(isConfirming || isApproving) && (
                        <motion.div
                          key="confirming"
                          animate={{ opacity: 1, x: 0 }}
                          className="mt-2 flex items-center gap-2"
                          exit={{ opacity: 0, x: 10 }}
                          initial={{ opacity: 0, x: -10 }}
                          transition={{ duration: 0.2 }}
                        >
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            className="h-2 w-2 rounded-full bg-blue-500"
                            transition={{
                              duration: 1,
                              ease: "easeInOut",
                              repeat: Infinity,
                            }}
                          />
                          <p className="text-sm text-blue-600 dark:text-blue-400">
                            Waiting for confirmation...
                          </p>
                        </motion.div>
                      )}

                      {(isConfirmed || isApprovalConfirmed) && (
                        <motion.div
                          key="confirmed"
                          animate={{ opacity: 1 }}
                          className="relative mt-2 flex items-center gap-2"
                          initial={{ opacity: 0 }}
                          transition={{
                            duration: 0.4,
                            ease: "easeOut",
                          }}
                        >
                          <motion.div
                            animate={{ scale: 1 }}
                            className="relative h-2 w-2 rounded-full bg-green-500"
                            initial={{ scale: 0 }}
                            transition={{
                              delay: 0.1,
                              duration: 0.3,
                              ease: "backOut",
                            }}
                          >
                            {" "}
                            <span className="absolute inset-0 inline-flex animate-ping rounded-full bg-green-500 opacity-75" />
                          </motion.div>
                          <motion.p
                            animate={{ opacity: 1 }}
                            className="text-sm text-green-600 dark:text-green-400"
                            initial={{ opacity: 0 }}
                            transition={{ delay: 0.2 }}
                          >
                            {isApprovalConfirmed && !isConfirmed
                              ? "Approval"
                              : "Transaction"}{" "}
                            confirmed!
                          </motion.p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardBody>
                </Card>
              </motion.div>
            )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
