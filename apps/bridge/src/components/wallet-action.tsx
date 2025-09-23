"use client";

import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
} from "@heroui/drawer";
import { Skeleton } from "@heroui/skeleton";
import { useAccountModal } from "@rainbow-me/rainbowkit";
import { EmojiAvatar } from "@repo/ui";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";

interface TransferHistory {
  id: string;
  amount: string;
  tokenSymbol: string;
  fromChain: string;
  toChain: string;
  operation: string;
  status: string;
  timestamp: string;
  txHash: string;
}

interface WalletActionProps {
  isOpen: boolean;
  onOpenChange: (_: boolean) => void;
  account: {
    address: string;
    displayName: string;
    ensName?: string;
    ensAvatar?: string;
    balanceFormatted?: string;
    balanceSymbol?: string;
    hasPendingTransactions?: boolean;
  } | null;
}

// API function to fetch transfer history
const fetchTransferHistory = async (
  address: string,
): Promise<TransferHistory[]> => {
  const response = await fetch(`/api/transfer-history?address=${address}`);

  if (!response.ok) {
    throw new Error("Failed to fetch transfer history");
  }

  return response.json();
};

export default function WalletAction({
  isOpen,
  onOpenChange,
  account,
}: WalletActionProps) {
  const { openAccountModal } = useAccountModal();
  // Fetch transfer history using TanStack Query
  const {
    data: transferHistory,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["transferHistory", account?.address],
    queryFn: () => fetchTransferHistory(account!.address),
    enabled: !!account?.address && isOpen,
    refetchOnWindowFocus: false,
  });

  const handleWalletDetail = () => {
    onOpenChange(false);
    openAccountModal?.();
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Drawer isOpen={isOpen} size="lg" onOpenChange={onOpenChange}>
      <DrawerContent>
        {() => (
          <>
            <DrawerHeader className="flex flex-col gap-1">
              <h2 className="text-xl font-semibold">Wallet Manager</h2>
            </DrawerHeader>
            <DrawerBody className="space-y-4 px-3 sm:px-6">
              {/* Wallet Info Section */}
              {account && (
                <Card>
                  <CardBody>
                    <div className="flex items-center gap-2">
                      {account.ensAvatar ? (
                        <Image
                          alt="ENS Avatar"
                          className="h-12 w-12 rounded-full"
                          height={48}
                          src={account.ensAvatar}
                          width={48}
                        />
                      ) : (
                        <EmojiAvatar address={account.address} size={48} />
                      )}
                      <div className="flex-1">
                        <div className="text-lg font-semibold">
                          {account.ensName || account.displayName}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatAddress(account.address)}
                        </div>
                      </div>
                      <Button
                        color="primary"
                        size="sm"
                        variant="flat"
                        onPress={handleWalletDetail}
                      >
                        Detail
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              )}

              {/* Transaction History Section */}
              <div>
                <h3 className="mb-4 text-lg font-medium">
                  Transaction History
                </h3>

                {isLoading && (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <Card key={i}>
                        <CardBody>
                          <div className="flex items-center gap-4">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="flex-1 space-y-2">
                              <Skeleton className="h-4 w-32" />
                              <Skeleton className="h-3 w-48" />
                            </div>
                            <Skeleton className="h-6 w-16 rounded-full" />
                          </div>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                )}

                {error && (
                  <Card>
                    <CardBody className="py-8 text-center">
                      <p className="text-danger">
                        Failed to load transaction history
                      </p>
                      <p className="mt-2 text-sm text-gray-500">
                        Please check your connection and try again
                      </p>
                    </CardBody>
                  </Card>
                )}

                {transferHistory && transferHistory.length === 0 && (
                  <Card>
                    <CardBody className="py-8 text-center">
                      <p className="text-gray-500">No transactions found</p>
                      <p className="mt-2 text-sm text-gray-400">
                        Your bridge transactions will appear here
                      </p>
                    </CardBody>
                  </Card>
                )}

                {transferHistory && transferHistory.length > 0 && (
                  <div className="space-y-3">
                    {transferHistory.map((tx) => (
                      <Card
                        key={tx.id}
                        className="transition-colors hover:bg-gray-50"
                      >
                        <CardBody>
                          <div className="flex items-center gap-4">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-full font-semibold text-white ${
                                tx.operation === "lock"
                                  ? "bg-blue-500"
                                  : "bg-orange-500"
                              }`}
                            >
                              {tx.operation === "lock" ? "L" : "B"}
                            </div>

                            <div className="flex-1">
                              <div className="mb-1 flex items-center gap-2">
                                <span className="font-medium">
                                  {tx.operation === "lock" ? "Lock" : "Burn"}{" "}
                                  {tx.amount} {tx.tokenSymbol}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-1 text-xs font-medium ${
                                    tx.status.toLowerCase() === "completed"
                                      ? "bg-green-100 text-green-800"
                                      : tx.status.toLowerCase() === "pending"
                                        ? "bg-yellow-100 text-yellow-800"
                                        : tx.status.toLowerCase() === "failed"
                                          ? "bg-red-100 text-red-800"
                                          : "bg-gray-100 text-gray-800"
                                  }`}
                                >
                                  {tx.status}
                                </span>
                              </div>
                              <div className="text-sm text-gray-500">
                                {tx.fromChain} → {tx.toChain}
                              </div>
                              <div className="mt-1 text-xs text-gray-400">
                                {formatTimestamp(tx.timestamp)} •{" "}
                                {formatAddress(tx.txHash)}
                              </div>
                            </div>

                            <Button
                              as="a"
                              href={`https://etherscan.io/tx/${tx.txHash}`}
                              size="sm"
                              target="_blank"
                              variant="light"
                            >
                              View
                            </Button>
                          </div>
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </DrawerBody>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
