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
import { WagmiProvider } from "wagmi";
import { mainnet } from "wagmi/chains";

const config = getDefaultConfig({
  appName: "Axiom Bridge",
  projectId: process.env.NEXT_PUBLIC_APP_ID!,
  chains: [mainnet],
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
