import { Link } from "@heroui/link";
import NextLink from "next/link";

import { GithubIcon, HeartFilledIcon } from "@/components/icons";
import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="relative">
      <div className="relative bg-gradient-to-b from-transparent to-black/40 px-6 pt-2 pb-5 sm:pt-0">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 px-6 sm:flex-row sm:gap-10">
          <div className="flex items-center justify-center">
            <div className="flex gap-1 text-lg font-medium text-white sm:block sm:text-xl">
              <div>Go interchain</div>
              <div>with Axiom</div>
            </div>
          </div>
          <nav className="text-md font-medium text-white">
            <ul
              className="grid gap-x-7 gap-y-1.5"
              style={{ gridTemplateColumns: "auto auto auto" }}
            >
              <li>
                <NextLink
                  className="flex items-center text-white capitalize underline-offset-2 hover:underline"
                  href="/"
                >
                  <div>Docs</div>
                </NextLink>
              </li>
              <li>
                <NextLink
                  className="flex items-center text-white capitalize underline-offset-2 hover:underline"
                  href="/"
                >
                  <div>Terms</div>
                </NextLink>
              </li>
              <li>
                <Link isExternal aria-label="Sponsor">
                  <HeartFilledIcon className="text-white" />
                </Link>
              </li>
              <li>
                <NextLink
                  className="flex items-center text-white capitalize underline-offset-2 hover:underline"
                  href="/"
                  target="_blank"
                >
                  <div>Homepage</div>
                </NextLink>
              </li>
              <li>
                <NextLink
                  className="flex items-center text-white capitalize underline-offset-2 hover:underline"
                  href="/"
                >
                  <div>Privacy</div>
                </NextLink>
              </li>
              <li>
                <NextLink
                  className="flex items-center text-white capitalize underline-offset-2 hover:underline"
                  href="/"
                >
                  <div className="mt-1 mr-3 w-4">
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
                </NextLink>
              </li>
              <li>
                <NextLink
                  className="flex items-center text-white capitalize underline-offset-2 hover:underline"
                  href="/"
                >
                  <div>Explorer</div>
                </NextLink>
              </li>
              <li>
                <NextLink
                  className="flex items-center text-white capitalize underline-offset-2 hover:underline"
                  href="/"
                >
                  <div>Bounty</div>
                </NextLink>
              </li>
              <li>
                <Link
                  isExternal
                  aria-label="Github"
                  href={siteConfig.links.github}
                >
                  <GithubIcon className="text-white" />
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
