"use client";

import type { ThemeProviderProps } from "next-themes";

import { HeroUIProvider } from "@heroui/system";
import { ToastProvider } from "@heroui/toast";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useCallback } from "react";

import { WalletProvider } from "@/components/wagmi-provider";

export interface ProvidersProps {
  children: React.ReactNode;
  themeProps?: ThemeProviderProps;
}

declare module "@react-types/shared" {
  interface RouterConfig {
    routerOptions: NonNullable<
      Parameters<ReturnType<typeof useRouter>["push"]>[1]
    >;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars, no-unused-vars, unused-imports/no-unused-vars
export function Providers({ children, themeProps }: ProvidersProps) {
  const router = useRouter();

  // Memoize navigate function to prevent re-renders
  const navigate = useCallback(
    (path: string) => {
      router.push(path as any);
    },
    [router],
  );

  return (
    <HeroUIProvider navigate={navigate}>
      <ToastProvider />
      {/* <NextThemesProvider {...themeProps} enableSystem={true}> */}
      <WalletProvider>{children}</WalletProvider>
      {/* </NextThemesProvider> */}
    </HeroUIProvider>
  );
}
