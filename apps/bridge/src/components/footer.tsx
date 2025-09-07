import { Link } from "@heroui/link";

import { GithubIcon, HeartFilledIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="relative">
      <div className="relative bg-gradient-to-b from-transparent to-black/40 px-8 pb-5 pt-2 sm:pt-0">
        <div className="flex max-w-[1280px] mx-auto flex-col items-center justify-between gap-8 sm:flex-row sm:gap-10">
          <div className="flex items-center justify-center">
            <div className="gap-1 flex sm:block text-lg font-medium sm:text-xl">
              <div>Go interchain</div>
              <div>with Axiom</div>
            </div>
          </div>
          <nav className="text-md font-medium">
            <ul
              className="grid gap-x-7 gap-y-1.5"
              style={{ gridTemplateColumns: "auto auto auto" }}
            >
              <li>
                <a
                  className="flex items-center capitalize underline-offset-2 hover:underline"
                  href="https://docs.hyperlane.xyz"
                  rel="noreferrer"
                  target="_blank"
                >
                  <div>Docs</div>
                </a>
              </li>
              <li>
                <a
                  className="flex items-center capitalize underline-offset-2 hover:underline"
                  href="https://hyperlane.xyz/terms-of-service"
                  rel="noreferrer"
                  target="_blank"
                >
                  <div>Terms</div>
                </a>
              </li>
              <li>
                <Link isExternal aria-label="Sponsor">
                  <HeartFilledIcon className="text-default-500" />
                </Link>
              </li>
              <li>
                <a
                  className="flex items-center capitalize underline-offset-2 hover:underline"
                  href="https://www.hyperlane.xyz"
                  rel="noreferrer"
                  target="_blank"
                >
                  <div>Homepage</div>
                </a>
              </li>
              <li>
                <a
                  className="flex items-center capitalize underline-offset-2 hover:underline"
                  href="https://hyperlane.xyz/privacy-policy"
                  rel="noreferrer"
                  target="_blank"
                >
                  <div>Privacy</div>
                </a>
              </li>
              <li>
                <a
                  className="flex items-center capitalize underline-offset-2 hover:underline"
                  href="https://discord.gg/VK9ZUy3aTV"
                  rel="noreferrer"
                  target="_blank"
                >
                  <div className="mr-3 mt-1 w-4">
                    <svg viewBox="0 0 71 55" xmlns="http://www.w3.org/2000/svg">
                      <g clipPath="url(#discord-logo-clip)">
                        <g
                          d="M60.1 4.9A58.5 58.5 0 0 0 45.4.5l-1.8 3.7a54 54 0 0 0-16.2 0 37.4 37.4 0 0 0-2-3.8A58.4 58.4 0 0 0 10.7 5 60 60 0 0 0 .4 45.6a58.9 58.9 0 0 0 18 8.8 42 42 0 0 0 3.6-5.9l-.1-.3c-2-.7-3.8-1.6-5.6-2.6a.2.2 0 0 1 0-.4 30.3 30.3 0 0 0 1.3-.9 42 42 0 0 0 36 0l1 1c.2 0 .2.2 0 .3-1.7 1-3.6 1.9-5.5 2.6a47.2 47.2 0 0 0 3.8 6.3 58.7 58.7 0 0 0 17.8-9.1A59.5 59.5 0 0 0 60 4.9ZM23.7 37.3c-3.5 0-6.4-3.2-6.4-7.1 0-4 2.9-7.2 6.4-7.2 3.6 0 6.5 3.3 6.4 7.2 0 4-2.8 7.1-6.4 7.1Zm23.6 0c-3.5 0-6.4-3.2-6.4-7.1 0-4 2.9-7.2 6.4-7.2 3.6 0 6.5 3.3 6.4 7.2 0 4-2.8 7.1-6.4 7.1Z"
                          fill="#fff"
                        />
                      </g>
                      <defs>
                        <clipPath id="discord-logo-clip">
                          <path d="M0 0h71v55H0z" fill="#fff" />
                        </clipPath>
                      </defs>
                    </svg>
                  </div>
                </a>
              </li>
              <li>
                <a
                  className="flex items-center capitalize underline-offset-2 hover:underline"
                  href="https://explorer.hyperlane.xyz"
                  rel="noreferrer"
                  target="_blank"
                >
                  <div>Explorer</div>
                </a>
              </li>
              <li>
                <a
                  className="flex items-center capitalize underline-offset-2 hover:underline"
                  href="https://github.com/search?q=org:hyperlane-xyz+label:bounty+is:open+is:issue&amp;type=issues&amp;s=&amp;o=desc"
                  rel="noreferrer"
                  target="_blank"
                >
                  <div>Bounty</div>
                </a>
              </li>
              <li>
                <Link
                  isExternal
                  aria-label="Github"
                  href={siteConfig.links.github}
                >
                  <GithubIcon className="text-default-500" />
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
