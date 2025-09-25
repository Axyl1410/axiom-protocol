"use client";

import { Button } from "@heroui/button";
import { useDisclosure } from "@heroui/modal";
import { Skeleton } from "@heroui/skeleton";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { EmojiAvatar } from "@repo/ui";
import Image from "next/image";

import WalletAction from "./wallet-action";

export default function WalletConnect() {
  const { isOpen, onOpen, onOpenChange } = useDisclosure();

  return (
    <>
      <ConnectButton.Custom>
        {({ account, chain, openChainModal, openConnectModal, mounted }) => {
          const ready = mounted;
          const connected = ready && account && chain;

          return (
            <div>
              {(() => {
                if (!ready) {
                  return <Skeleton className="h-10 w-32 rounded-lg" />;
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
                    <Button
                      color="danger"
                      type="button"
                      onPress={openChainModal}
                    >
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
                    onPress={onOpen}
                  >
                    <p className="hidden sm:block">
                      {account.ensName || account.displayName}
                    </p>
                  </Button>
                );
              })()}
              {account && (
                <WalletAction
                  account={account}
                  isOpen={isOpen}
                  onOpenChange={onOpenChange}
                />
              )}
            </div>
          );
        }}
      </ConnectButton.Custom>
    </>
  );
}
