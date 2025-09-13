"use client";

import { Button } from "@heroui/button";
import { Skeleton } from "@heroui/skeleton";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { EmojiAvatar } from "@repo/ui";
import Image from "next/image";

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
                  <Button type="button" onPress={openConnectModal}>
                    Connect Wallet
                  </Button>
                );
              }

              if (chain.unsupported) {
                return (
                  <Button color="danger" type="button" onPress={openChainModal}>
                    Wrong network
                  </Button>
                );
              }

              return (
                <Button
                  startContent={
                    account.ensAvatar ? (
                      <Image
                        alt="ENS Avatar"
                        className="h-6 w-6 rounded-full"
                        height={24}
                        src={account.ensAvatar}
                        width={24}
                      />
                    ) : (
                      <EmojiAvatar address={account.address} size={24} />
                    )
                  }
                  type="button"
                  onPress={openAccountModal}
                >
                  {account.ensName || account.displayName}
                </Button>
              );
            })()}
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}
