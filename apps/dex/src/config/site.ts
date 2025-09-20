export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: "Axiom Dex",
  description:
    "The Axiom Dex is a decentralized exchange (DEX) that allows users to trade cryptocurrencies directly from their wallets without the need for an intermediary. It provides a secure and efficient platform for swapping tokens, providing liquidity, and earning rewards through yield farming.",
  navItems: [
    {
      label: "Swap",
      href: "/",
    },
    {
      label: "Liquidity",
      href: "/liquidity",
    },
    {
      label: "Pools",
      href: "/pools",
    },
    {
      label: "Analytics",
      href: "/analytics",
    },
    {
      label: "Docs",
      href: "/docs",
    },
  ],
  navMenuItems: [
    {
      label: "Portfolio",
      href: "/portfolio",
    },
    {
      label: "History",
      href: "/history",
    },
    {
      label: "Settings",
      href: "/settings",
    },
    {
      label: "Help & Support",
      href: "/help",
    },
  ],
  links: {
    github: "https://github.com/Axyl1410/axiom-protocol",
    twitter: "https://twitter.com/axiom_protocol",
    docs: "https://docs.axiom-protocol.com",
    discord: "https://discord.gg/axiom-protocol",
  },
};
