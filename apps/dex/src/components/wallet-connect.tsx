"use client";

import { Button } from "@heroui/button";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { motion } from "framer-motion";
import { AlertCircle, Wallet, Wifi } from "lucide-react";

export default function WalletConnect() {
  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        mounted,
      }) => {
        const ready = mounted;
        const connected = ready && account && chain;
        const isConnecting = false; // RainbowKit doesn't expose connectionStatus in this version

        return (
          <div
            {...(!ready && {
              "aria-hidden": true,
              style: {
                opacity: 0,
                pointerEvents: "none",
                userSelect: "none",
              },
            })}
          >
            {(() => {
              if (!connected) {
                return (
                  <Button
                    className="bg-gradient-to-r from-blue-500 to-purple-600"
                    color="primary"
                    isLoading={isConnecting}
                    startContent={
                      isConnecting ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <Wallet className="h-4 w-4" />
                      )
                    }
                    onClick={openConnectModal}
                  >
                    {isConnecting ? "Connecting..." : "Connect Wallet"}
                  </Button>
                );
              }

              if (chain.unsupported) {
                return (
                  <motion.div
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex items-center gap-2"
                    initial={{ opacity: 0, scale: 0.95 }}
                  >
                    <Button
                      color="danger"
                      startContent={<AlertCircle className="h-4 w-4" />}
                      onClick={openChainModal}
                    >
                      Wrong Network
                    </Button>
                    <div className="max-w-32 text-xs text-red-500 dark:text-red-400">
                      <p className="font-medium">Unsupported Chain</p>
                      <p className="text-xs opacity-75">
                        Please switch to a supported network
                      </p>
                    </div>
                  </motion.div>
                );
              }

              return (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2"
                  initial={{ opacity: 0, y: -10 }}
                >
                  <Button
                    className="flex items-center gap-2"
                    size="sm"
                    variant="bordered"
                    onClick={openChainModal}
                  >
                    {chain.hasIcon && (
                      <div
                        style={{
                          background: chain.iconBackground,
                          width: 12,
                          height: 12,
                          borderRadius: 999,
                          overflow: "hidden",
                        }}
                      >
                        {chain.iconUrl && (
                          <img
                            alt={chain.name ?? "Chain icon"}
                            src={chain.iconUrl}
                            style={{ width: 12, height: 12 }}
                          />
                        )}
                      </div>
                    )}
                    <span className="hidden sm:inline">{chain.name}</span>
                    <Wifi className="h-3 w-3 text-green-500" />
                  </Button>

                  <Button
                    className="flex items-center gap-2"
                    size="sm"
                    variant="bordered"
                    onClick={openAccountModal}
                  >
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="hidden sm:inline">
                      {account.displayName}
                    </span>
                    <span className="sm:hidden">
                      {account.displayName.slice(0, 6)}...
                    </span>
                    {account.displayBalance && (
                      <span className="text-xs opacity-75">
                        {account.displayBalance}
                      </span>
                    )}
                  </Button>
                </motion.div>
              );
            })()}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
