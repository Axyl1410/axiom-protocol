"use client";

import {
  darkTheme,
  getDefaultConfig,
  lightTheme,
  RainbowKitProvider,
} from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { useMemo } from "react";
import { defineChain } from "viem";
import { WagmiProvider } from "wagmi";

// Define single chain configuration
export const localChain = defineChain({
  id: Number(process.env.LOCAL_TARGET_CHAIN_ID || 5002),
  name: "Pione Zero",
  iconUrl: "./pzo.png",
  iconBackground: "#fff",
  nativeCurrency: {
    decimals: 18,
    name: "Ethereum",
    symbol: "ETH",
  },
  rpcUrls: {
    default: {
      http: [process.env.LOCAL_TARGET_RPC || "http://127.0.0.1:9545"],
    },
  },
  blockExplorers: {
    default: { name: "Local Explorer", url: "http://localhost:9545" },
  },
});

const config = getDefaultConfig({
  appName: "Axiom DEX",
  projectId: process.env.NEXT_PUBLIC_APP_ID!,
  chains: [localChain], // Only one chain
  ssr: true, // If your dApp uses server side rendering (SSR)
});

// Move QueryClient outside component to prevent re-creation
const queryClient = new QueryClient();

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();

  // Memoize the rainbow theme to prevent re-renders
  const rainbowTheme = useMemo(() => {
    return theme === "dark" ? darkTheme() : lightTheme();
  }, [theme]);

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider modalSize="compact" theme={rainbowTheme}>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
