import type { BetterAuthOptions } from "better-auth";
import type { env as envType } from "../../env.js";
import { isPlatformHost } from "../tenantUrl.js";

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname.endsWith(".localhost")
  );
}

function parseHostname(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Parent domain shared by the API and the admin app, so session cookies can be
 * read across subdomains. Hosts on shared platforms (`*.vercel.app`,
 * `*.railway.app`) are on the Public Suffix List: browsers reject such a
 * domain attribute and the admin always lives on a different site there.
 */
function deriveCrossSubdomainCookieDomain(
  nodeEnv: string,
  hostname: string,
): string | undefined {
  if (isLocalHostname(hostname) || isPlatformHost(hostname)) {
    return undefined;
  }

  if (nodeEnv === "production" && hostname.startsWith("api.")) {
    return `.${hostname.slice("api.".length)}`;
  }

  return `.${hostname}`;
}

type AdvancedOptions = NonNullable<BetterAuthOptions["advanced"]>;

export function getAdvancedOptions(
  env: typeof envType,
  baseURL: string,
): AdvancedOptions {
  const hostname = parseHostname(baseURL);
  if (!hostname) return { cookiePrefix: "better-auth" };

  if (isPlatformHost(hostname)) {
    // The admin (vercel.app) and the API (railway.app) are different sites:
    // cookies only flow cross-site with SameSite=None; Secure. Partitioned
    // keeps them working where third-party cookies are blocked (CHIPS). The
    // admin authenticates with the bearer token anyway.
    return {
      cookiePrefix: "better-auth",
      useSecureCookies: true,
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        partitioned: true,
      },
    };
  }

  const domain = deriveCrossSubdomainCookieDomain(env.NODE_ENV, hostname);

  return {
    cookiePrefix: "better-auth",
    ...(domain
      ? {
          crossSubDomainCookies: {
            enabled: true,
            domain,
          },
        }
      : {}),
  };
}
