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
import { useEffect } from "react";
import { isAddress } from "viem";

import { chains, useBridge } from "@/hooks/use-bridge";
import { formatBalance } from "@/lib/utils";

export default function BridgeForm() {
  const {
    fromChain,
    toChain,
    selectedToken,
    amount,
    recipientAddress,
    operation,
    isLoading,
    currentBalance,
    isPaused,
    needsApproval,
    canApprove,
    canBridge,
    currentBridgeAddress,
    availableTokens,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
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

  return (
    <Card className="mx-auto w-full max-w-lg">
      <div className="space-y-6 p-6">
        {/* Chain Selection */}
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              From
            </label>
            <div className="relative">
              <Dropdown>
                <DropdownTrigger>
                  <Button
                    className="w-full justify-start border-1"
                    variant="bordered"
                  >
                    {fromChain.icon} {fromChain.name}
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
                      {chain.icon} {chain.name}
                    </DropdownItem>
                  ))}
                </DropdownMenu>
              </Dropdown>
            </div>
          </div>

          <div className="mx-4 flex flex-col items-center justify-center">
            <Button
              isIconOnly
              className="mb-2"
              size="sm"
              variant="flat"
              onPress={handleSwapChains}
            >
              🔄
            </Button>
            {/* <div
              className={`rounded px-2 py-1 text-xs font-medium ${
                operation === "lock"
                  ? "bg-blue-100 text-blue-800"
                  : "bg-orange-100 text-orange-800"
              }`}
            >
              {operation.toUpperCase()}
            </div> */}
          </div>

          <div className="flex-1">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              To
            </label>
            <div className="relative">
              <Dropdown>
                <DropdownTrigger>
                  <Button className="w-full justify-start" variant="bordered">
                    {toChain.icon} {toChain.name}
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
                      {chain.icon} {chain.name}
                    </DropdownItem>
                  ))}
                </DropdownMenu>
              </Dropdown>
            </div>
          </div>
        </div>

        {/* Token Selection and Amount Input - Same Row */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700">
              {operation === "lock" ? "Original Token" : "Wrapped Token"} &
              Amount
            </label>
            <span className="text-sm text-gray-500">
              My balance:{" "}
              {currentBalance
                ? formatBalance(
                    currentBalance.value,
                    currentBalance.decimals,
                    2,
                  )
                : "0"}
              {/* {selectedToken && (
                <span className="ml-1 text-xs text-gray-400">
                  ({operation === "lock" ? "Original" : "Wrapped"}{" "}
                  {selectedToken.symbol})
                </span>
              )} */}
            </span>
          </div>
          <div className="flex gap-3">
            {/* Token Selection */}
            <div className="flex-1">
              <Dropdown>
                <DropdownTrigger>
                  <Button className="w-full justify-start" variant="bordered">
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
                      availableTokens.find((t) => t.address === key) || null,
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
            <div className="flex-1">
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
                placeholder="0.00"
                type="number"
                value={amount}
                variant="bordered"
                onValueChange={setAmount}
              />
            </div>
          </div>
        </div>

        {/* Bridge Contract Info */}
        {/* <Card className="mt-4">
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
        </Card> */}

        {/* Recipient Address */}
        <div>
          <label
            className="mb-2 block text-sm font-medium text-gray-700"
            htmlFor="recipient-input"
          >
            Recipient address
            {recipientAddress &&
              recipientAddress.trim() &&
              !isAddress(recipientAddress) && (
                <span className="ml-2 text-xs text-red-500">
                  Invalid address format
                </span>
              )}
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
          {recipientAddress &&
            recipientAddress.trim() &&
            !isAddress(recipientAddress) && (
              <p className="mt-1 text-xs text-red-500">
                Please enter a valid Ethereum address (0x followed by 40 hex
                characters)
              </p>
            )}
        </div>

        {/* Operation Selection - Temporarily hidden, now determined by chain selection */}
        {/*
        <div className="flex space-x-2">
          <Button
            className="flex-1"
            color={operation === "lock" ? "primary" : "default"}
            variant={operation === "lock" ? "solid" : "flat"}
            onPress={() => handleSetOperation("lock")}
          >
            Lock
          </Button>
          <Button
            className="flex-1"
            color={operation === "burn" ? "danger" : "default"}
            variant={operation === "burn" ? "solid" : "flat"}
            onPress={() => handleSetOperation("burn")}
          >
            Burn
          </Button>
        </div>
        */}

        {/* Action Buttons */}
        {needsApproval ? (
          <Button
            className="w-full"
            color="warning"
            isDisabled={!canApprove || isLoading || isPending || isConfirming}
            isLoading={isLoading || isPending || isConfirming}
            variant="solid"
            onPress={handleApprove}
          >
            {isLoading || isPending || isConfirming
              ? "Approving..."
              : `Approve ${selectedToken?.symbol}`}
          </Button>
        ) : (
          <Button
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500"
            isDisabled={!canBridge || isLoading || isPending || isConfirming}
            isLoading={isLoading || isPending || isConfirming}
            variant="solid"
            onPress={handleBridge}
          >
            {isLoading || isPending || isConfirming
              ? "Processing..."
              : !recipientAddress || !recipientAddress.trim()
                ? "Enter Recipient Address"
                : recipientAddress.trim() && !isAddress(recipientAddress)
                  ? "Invalid Recipient Address"
                  : `${operation === "lock" ? "Lock" : "Burn"} Tokens`}
          </Button>
        )}

        {/* Transaction Status */}
        {hash && (
          <Card className="border-blue-200 bg-blue-50">
            <CardBody>
              <p className="text-sm text-blue-700">
                Transaction hash: {hash.slice(0, 10)}...{hash.slice(-8)}
              </p>
              {isConfirming && (
                <p className="text-sm text-blue-600">
                  Waiting for confirmation...
                </p>
              )}
              {isConfirmed && (
                <p className="text-sm text-green-600">Transaction confirmed!</p>
              )}
            </CardBody>
          </Card>
        )}
      </div>
    </Card>
  );
}
