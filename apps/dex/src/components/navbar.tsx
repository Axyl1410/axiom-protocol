"use client";

import {
  Navbar as HeroUINavbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenu,
  NavbarMenuItem,
  NavbarMenuToggle,
} from "@heroui/navbar";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import Image from "next/image";
import NextLink from "next/link";
import { usePathname } from "next/navigation";

import { siteConfig } from "@/config/site";

export const Navbar = () => {
  const pathname = usePathname();

  return (
    <HeroUINavbar
      className="!bg-transparent"
      isBlurred={false}
      maxWidth="xl"
      position="sticky"
    >
      <NavbarContent className="basis-1/5 sm:basis-full" justify="start">
        <NavbarBrand as="li" className="max-w-fit gap-3">
          <NextLink className="flex items-center justify-start gap-1" href="/">
            <div className="h-8 w-8">
              <Image alt="Axiom Logo" height={32} src="/icon.png" width={32} />
            </div>
            <p className="ml-1 hidden text-xl font-bold text-white sm:block">
              Axiom Swap
            </p>
          </NextLink>
        </NavbarBrand>
        <ul className="ml-2 hidden justify-start gap-4 text-white lg:flex">
          {siteConfig.navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <NavbarItem key={item.href}>
                <NextLink
                  className={`text-sm font-medium transition-colors hover:text-blue-300 ${
                    isActive
                      ? "border-b-2 border-blue-400 pb-1 text-blue-400"
                      : "text-white/80 hover:text-white"
                  }`}
                  href={item.href}
                >
                  {item.label}
                </NextLink>
              </NavbarItem>
            );
          })}
        </ul>
      </NavbarContent>

      <NavbarContent
        className="hidden basis-1/5 sm:flex sm:basis-full"
        justify="end"
      >
        <ConnectButton showBalance={false} />
      </NavbarContent>

      <NavbarContent
        className="basis-1 pl-4 text-white sm:hidden"
        justify="end"
      >
        <ConnectButton
          accountStatus={{
            smallScreen: "avatar",
            largeScreen: "full",
          }}
          showBalance={false}
        />
        <NavbarMenuToggle />
      </NavbarContent>

      <NavbarMenu>
        <div className="mx-4 mt-2 flex flex-col gap-2">
          {siteConfig.navItems.map((item) => {
            const isActive = pathname === item.href;

            return (
              <NavbarMenuItem key={item.href}>
                <NextLink
                  className={`flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-500/20 text-blue-400"
                      : "text-black/80 hover:bg-black/10 hover:text-black"
                  }`}
                  href={item.href}
                >
                  {item.label}
                </NextLink>
              </NavbarMenuItem>
            );
          })}

          {/* Additional menu items */}
          {siteConfig.navMenuItems.map((item, index) => (
            <NavbarMenuItem key={`menu-${item.href}-${index}`}>
              <NextLink
                className={`flex w-full items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  index === 2
                    ? "text-blue-400 hover:bg-blue-500/20"
                    : index === siteConfig.navMenuItems.length - 1
                      ? "text-red-400 hover:bg-red-500/20"
                      : "text-black/80 hover:bg-black/10 hover:text-black"
                }`}
                href={item.href}
              >
                {item.label}
              </NextLink>
            </NavbarMenuItem>
          ))}
        </div>
      </NavbarMenu>
    </HeroUINavbar>
  );
};
