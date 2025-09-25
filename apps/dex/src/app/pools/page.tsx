"use client";

import { Button } from "@heroui/button";
import { Card, CardBody, CardHeader } from "@heroui/card";
import {
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/dropdown";
import { Tooltip } from "@heroui/tooltip";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Info, Link as LinkIcon, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Address, formatUnits } from "viem";
import { useReadContract } from "wagmi";

import { CONTRACTS } from "@/config/contracts";
import { tokens as availableTokens } from "@/config/tokens";

type Token = (typeof availableTokens)[number];

function TokenSelect({
  label,
  token,
  otherToken,
  onChange,
}: {
  label: string;
  token: Token | null;
  otherToken: Token | null;
  onChange: (t: Token | null) => void;
}) {
  return (
    <div className="w-full space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-600">{label}</p>
      </div>
      <Dropdown>
        <DropdownTrigger>
          <Button className="w-full justify-start" variant="bordered">
            {token ? (
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                  <span className="text-sm">{token.icon}</span>
                </div>
                <span className="font-medium">{token.symbol}</span>
                <span className="text-xs text-gray-500">{token.name}</span>
              </div>
            ) : (
              "Select Token"
            )}
          </Button>
        </DropdownTrigger>
        <DropdownMenu
          aria-label={`${label} selection`}
          onAction={(key) =>
            onChange(availableTokens.find((t) => t.address === key) || null)
          }
        >
          {availableTokens.map((t) => (
            <DropdownItem
              key={t.address}
              isDisabled={otherToken?.address === t.address}
            >
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                  <span className="text-sm">{t.icon}</span>
                </div>
                <div>
                  <p className="font-medium">{t.symbol}</p>
                  <p className="text-xs text-gray-500">{t.name}</p>
                </div>
              </div>
            </DropdownItem>
          ))}
        </DropdownMenu>
      </Dropdown>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-base tracking-tight">{value ?? "-"}</p>
    </div>
  );
}

export default function PoolPage() {
  const [tokenA, setTokenA] = useState<Token | null>(null);
  const [tokenB, setTokenB] = useState<Token | null>(null);

  const { data: pairAddress } = useReadContract({
    ...CONTRACTS.FACTORY,
    functionName: "getPair",
    args:
      tokenA && tokenB
        ? [tokenA.address as Address, tokenB.address as Address]
        : undefined,
    query: { enabled: !!tokenA && !!tokenB },
  });

  const validPairAddress = useMemo(() => {
    const zero = "0x0000000000000000000000000000000000000000" as Address;

    return pairAddress && pairAddress !== zero
      ? (pairAddress as Address)
      : null;
  }, [pairAddress]);

  const { data: reserves, isLoading } = useReadContract({
    address: validPairAddress as Address,
    abi: CONTRACTS.PAIR.abi,
    functionName: "getReserves",
    query: { enabled: !!validPairAddress },
  });

  const { reserveA, reserveB, priceAinB, priceBinA } = useMemo(() => {
    if (!reserves || !tokenA || !tokenB) {
      return {
        reserveA: null,
        reserveB: null,
        priceAinB: null,
        priceBinA: null,
      };
    }
    const [r0, r1] = reserves as readonly [bigint, bigint, bigint];
    const a = parseFloat(formatUnits(r0, tokenA.decimals));
    const b = parseFloat(formatUnits(r1, tokenB.decimals));
    const priceAB = a > 0 ? b / a : null;
    const priceBA = b > 0 ? a / b : null;

    return { reserveA: a, reserveB: b, priceAinB: priceAB, priceBinA: priceBA };
  }, [reserves, tokenA, tokenB]);

  const handleCopy = async () => {
    if (!validPairAddress) return;
    try {
      await navigator.clipboard.writeText(validPairAddress);
    } catch {}
  };

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
      initial={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <Card className="mx-auto my-6 w-full max-w-2xl py-4">
        <CardHeader className="flex items-center justify-between px-4 pt-0 sm:px-6">
          <div>
            <h2 className="text-xl font-semibold">Pool Value</h2>
            <p className="mt-1 text-xs text-gray-500">
              Select two tokens to view pool reserves and price.
            </p>
          </div>
          <div className="hidden rounded-md bg-gradient-to-r from-blue-500/20 to-indigo-500/20 p-2 sm:block">
            <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
        </CardHeader>
        <CardBody className="space-y-5 px-4 sm:px-6">
          {/* Selectors - same row */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <TokenSelect
                label="Token A"
                otherToken={tokenB}
                token={tokenA}
                onChange={setTokenA}
              />
            </div>
            <div className="flex-1">
              <TokenSelect
                label="Token B"
                otherToken={tokenA}
                token={tokenB}
                onChange={setTokenB}
              />
            </div>
          </div>

          {/* Pool details */}
          <motion.div
            layout
            className="space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/60"
          >
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              <span className="text-sm font-medium">Pool Details</span>
            </div>

            <AnimatePresence mode="wait">
              {validPairAddress ? (
                <motion.div
                  key="pool-details"
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-3 overflow-hidden"
                  exit={{ opacity: 0, height: 0 }}
                  initial={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      <div className="font-medium text-gray-700 dark:text-gray-300">
                        Pair Address
                      </div>
                      <div className="hidden truncate text-gray-500 md:block">
                        {validPairAddress}
                      </div>
                      <div className="truncate text-gray-500 md:hidden">
                        {validPairAddress.slice(0, 6) +
                          "..." +
                          validPairAddress.slice(-4)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Tooltip content="Copy pair address">
                        <Button
                          isIconOnly
                          size="sm"
                          variant="light"
                          onPress={handleCopy}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </Tooltip>
                      <Tooltip content="View on explorer">
                        <Button isDisabled isIconOnly size="sm" variant="light">
                          <LinkIcon className="h-4 w-4" />
                        </Button>
                      </Tooltip>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <StatCard
                      label={`Reserve ${tokenA?.symbol ?? "TokenA"}`}
                      value={
                        reserveA !== null && !Number.isNaN(reserveA)
                          ? reserveA.toFixed(6)
                          : null
                      }
                    />
                    <StatCard
                      label={`Reserve ${tokenB?.symbol ?? "TokenB"}`}
                      value={
                        reserveB !== null && !Number.isNaN(reserveB)
                          ? reserveB.toFixed(6)
                          : null
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <StatCard
                      label="Price"
                      value={
                        priceAinB !== null && tokenA && tokenB
                          ? `1 ${tokenA.symbol} = ${priceAinB.toFixed(6)} ${tokenB.symbol}`
                          : null
                      }
                    />
                    <StatCard
                      label="Inverse Price"
                      value={
                        priceBinA !== null && tokenA && tokenB
                          ? `1 ${tokenB.symbol} = ${priceBinA.toFixed(6)} ${tokenA.symbol}`
                          : null
                      }
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="pool-empty"
                  animate={{ opacity: 1, height: "auto" }}
                  className="overflow-hidden"
                  exit={{ opacity: 0, height: 0 }}
                  initial={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                >
                  <div className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <Info className="mt-0.5 h-4 w-4" />
                    <span>
                      {tokenA && tokenB
                        ? "Pool does not exist for this pair."
                        : "Select two tokens to view pool details."}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {isLoading && (
                <motion.div
                  key="pool-loading"
                  animate={{ opacity: 1, height: "auto" }}
                  className="grid grid-cols-1 gap-3 overflow-hidden sm:grid-cols-2"
                  exit={{ opacity: 0, height: 0 }}
                  initial={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {[...Array(4)].map((_, i) => (
                    <div
                      key={i}
                      className="h-14 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800"
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </CardBody>
      </Card>
    </motion.div>
  );
}
