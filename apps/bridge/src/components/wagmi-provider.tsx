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

// Define custom chains
export const localSource = defineChain({
  id: Number(process.env.NEXT_PUBLIC_LOCAL_SOURCE_CHAIN_ID || 5001),
  name: "Local Source",
  iconUrl: "./eth.png",
  iconBackground: "#fff",
  nativeCurrency: {
    decimals: 18,
    name: "Ethereum",
    symbol: "ETH",
  },
  rpcUrls: {
    default: {
      http: [
        process.env.NEXT_PUBLIC_LOCAL_SOURCE_RPC || "http://127.0.0.1:8545",
      ],
    },
  },
  blockExplorers: {
    default: { name: "Local Explorer", url: "http://localhost:8545" },
  },
});

export const localTarget = defineChain({
  id: Number(process.env.NEXT_PUBLIC_LOCAL_TARGET_CHAIN_ID || 5002),
  name: "Local Target",
  iconUrl: "./pzo.png",
  iconBackground: "#fff",
  nativeCurrency: {
    decimals: 18,
    name: "Ethereum",
    symbol: "ETH",
  },
  rpcUrls: {
    default: {
      http: [
        process.env.NEXT_PUBLIC_LOCAL_TARGET_RPC || "http://127.0.0.1:9545",
      ],
    },
  },
  blockExplorers: {
    default: { name: "Local Explorer", url: "http://localhost:9545" },
  },
});

const config = getDefaultConfig({
  appName: "Axiom Bridge",
  projectId: process.env.NEXT_PUBLIC_APP_ID!,
  chains: [localSource, localTarget],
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
