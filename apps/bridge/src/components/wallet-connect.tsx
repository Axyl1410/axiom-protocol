"use client";

import { Button } from "@heroui/button";
import { Skeleton } from "@heroui/skeleton";
import { ConnectButton } from "@rainbow-me/rainbowkit";

import { EmojiAvatar } from "./emoji-avatar";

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

        return (
          <div>
            {(() => {
              if (!ready) {
                return <Skeleton className="h-8 w-24 rounded-lg" />;
              }

              if (!connected) {
                return (
                  <Button
                    color="primary"
                    size="sm"
                    type="button"
                    onPress={openConnectModal}
                  >
                    Connect Wallet
                  </Button>
                );
              }

              if (chain.unsupported) {
                return (
                  <Button
                    color="danger"
                    size="sm"
                    type="button"
                    onPress={openChainModal}
                  >
                    Wrong network
                  </Button>
                );
              }

              return (
                <Button
                  color="primary"
                  size="sm"
                  startContent={
                    <EmojiAvatar address={account.address} size={20} />
                  }
                  type="button"
                  onPress={openAccountModal}
                >
                  {account.displayName}
                </Button>
              );
            })()}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
