"use client";

import { formatUnits } from "viem";

import { chains, tokens, useBridge } from "@/hooks/use-bridge";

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
    canBridge,
    currentBridgeAddress,
    hash,
    isPending,
    isConfirming,
    isConfirmed,
    setFromChain,
    setToChain,
    setSelectedToken,
    setAmount,
    setRecipientAddress,
    setOperation,
    handleSwapChains,
    handleMaxAmount,
    handleSetSelfAddress,
    handleApprove,
    handleBridge,
  } = useBridge();

  return (
    <div className="mx-auto max-w-md space-y-6 rounded-3xl bg-white p-6 shadow-xl">
      {/* Chain Selection */}
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <label
            className="mb-2 block text-sm font-medium text-gray-700"
            htmlFor="from-chain"
          >
            From
          </label>
          <div className="relative">
            <select
              className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              id="from-chain"
              value={fromChain.id}
              onChange={(e) =>
                setFromChain(
                  chains.find((c) => c.id === Number(e.target.value))!,
                )
              }
            >
              {chains.map((chain) => (
                <option key={chain.id} value={chain.id}>
                  {chain.icon} {chain.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          className="mx-4 rounded-full bg-gray-100 p-2 transition-colors hover:bg-gray-200"
          type="button"
          onClick={handleSwapChains}
        >
          🔄
        </button>

        <div className="flex-1">
          <label
            className="mb-2 block text-sm font-medium text-gray-700"
            htmlFor="to-chain"
          >
            To
          </label>
          <div className="relative">
            <select
              className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:outline-none"
              id="to-chain"
              value={toChain.id}
              onChange={(e) =>
                setToChain(chains.find((c) => c.id === Number(e.target.value))!)
              }
            >
              {chains.map((chain) => (
                <option key={chain.id} value={chain.id}>
                  {chain.icon} {chain.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Token Selection */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label
            className="block text-sm font-medium text-gray-700"
            htmlFor="token-select"
          >
            Token
          </label>
          <span className="text-sm text-gray-500">
            My balance:{" "}
            {currentBalance
              ? formatUnits(currentBalance.value, currentBalance.decimals)
              : "0"}
          </span>
        </div>
        <div className="relative">
          <select
            className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            id="token-select"
            value={selectedToken?.address || ""}
            onChange={(e) =>
              setSelectedToken(
                tokens.find((t) => t.address === e.target.value) || null,
              )
            }
          >
            <option value="">Select Token</option>
            {tokens.map((token) => (
              <option key={token.address} value={token.address}>
                {token.icon} {token.symbol}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bridge Contract Info */}
      <div className="mt-4 rounded-lg border bg-gray-50 p-3 dark:bg-gray-800">
        <div className="mb-2 flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-blue-500" />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Bridge Contract
          </span>
        </div>
        <div className="font-mono text-xs break-all text-gray-600 dark:text-gray-400">
          {currentBridgeAddress}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div
            className={`h-2 w-2 rounded-full ${isPaused ? "bg-red-500" : "bg-green-500"}`}
          />
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {isPaused ? "Paused" : "Active"}
          </span>
        </div>
      </div>

      {/* Amount Input */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label
            className="block text-sm font-medium text-gray-700"
            htmlFor="amount-input"
          >
            Amount
          </label>
          <span className="text-sm text-gray-500">Remote balance: 0</span>
        </div>
        <div className="flex">
          <input
            className="flex-1 rounded-l-xl border border-gray-200 bg-gray-50 px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            id="amount-input"
            placeholder="0.00"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <button
            className="rounded-r-xl bg-blue-500 px-4 py-3 font-medium text-white transition-colors hover:bg-blue-600"
            type="button"
            onClick={handleMaxAmount}
          >
            Max
          </button>
        </div>
      </div>

      {/* Recipient Address */}
      <div>
        <label
          className="mb-2 block text-sm font-medium text-gray-700"
          htmlFor="recipient-input"
        >
          Recipient address
        </label>
        <div className="flex">
          <input
            className="flex-1 rounded-l-xl border border-gray-200 bg-gray-50 px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:outline-none"
            id="recipient-input"
            placeholder="0x123456..."
            type="text"
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
          />
          <button
            className="rounded-r-xl bg-gray-500 px-4 py-3 font-medium text-white transition-colors hover:bg-gray-600"
            type="button"
            onClick={handleSetSelfAddress}
          >
            Self
          </button>
        </div>
      </div>

      {/* Operation Selection */}
      <div className="flex space-x-2">
        <button
          className={`flex-1 rounded-xl py-3 font-medium transition-colors ${
            operation === "lock"
              ? "bg-blue-500 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
          type="button"
          onClick={() => setOperation("lock")}
        >
          Lock
        </button>
        <button
          className={`flex-1 rounded-xl py-3 font-medium transition-colors ${
            operation === "burn"
              ? "bg-red-500 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
          type="button"
          onClick={() => setOperation("burn")}
        >
          Burn
        </button>
      </div>

      {/* Action Buttons */}
      {needsApproval ? (
        <button
          className="w-full rounded-xl bg-yellow-500 py-4 font-semibold text-white transition-colors hover:bg-yellow-600 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isLoading || isPending || isConfirming}
          type="button"
          onClick={handleApprove}
        >
          {isLoading || isPending || isConfirming
            ? "Approving..."
            : `Approve ${selectedToken?.symbol}`}
        </button>
      ) : (
        <button
          className="w-full rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 py-4 font-semibold text-white transition-all hover:from-purple-600 hover:to-pink-600 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!canBridge || isLoading || isPending || isConfirming}
          type="button"
          onClick={handleBridge}
        >
          {isLoading || isPending || isConfirming
            ? "Processing..."
            : `${operation === "lock" ? "Lock" : "Burn"} Tokens`}
        </button>
      )}

      {/* Transaction Status */}
      {hash && (
        <div className="rounded-xl bg-blue-50 p-4">
          <p className="text-sm text-blue-700">
            Transaction hash: {hash.slice(0, 10)}...{hash.slice(-8)}
          </p>
          {isConfirming && (
            <p className="text-sm text-blue-600">Waiting for confirmation...</p>
          )}
          {isConfirmed && (
            <p className="text-sm text-green-600">Transaction confirmed!</p>
          )}
        </div>
      )}
    </div>
  );
}
