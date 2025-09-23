import {
  Navbar as HeroUINavbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
} from "@heroui/navbar";
import Image from "next/image";
import NextLink from "next/link";

import WalletConnect from "./wallet-connect";

export const Navbar = () => {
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
              Axiom Bridge
            </p>
          </NextLink>
        </NavbarBrand>
      </NavbarContent>

      <NavbarContent
        className="hidden basis-1/5 sm:flex sm:basis-full"
        justify="end"
      >
        <NavbarItem className="hidden gap-2 sm:flex">
          {/* <Link isExternal aria-label="Github" href={siteConfig.links.github}>
            <GithubIcon className="text-default-500" />
          </Link>
          <ThemeSwitch /> */}
        </NavbarItem>
        <NavbarItem>
          <WalletConnect />
        </NavbarItem>
      </NavbarContent>

      <NavbarContent className="basis-1 sm:hidden" justify="end">
        {/* <ThemeSwitch /> */}
        <WalletConnect />
      </NavbarContent>
    </HeroUINavbar>
  );
};
