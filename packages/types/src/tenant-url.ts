/**
 * Tenant-aware admin URL building shared by the API, the admin app and the
 * landing page. See
 * apps/admin/src/features/subdomain/docs/single-host-tenant-mode.md.
 *
 * - `subdomain` mode: the tenant lives in the host (`acme.example.com`).
 * - `query` mode: a single admin host serves every tenant and the tenant is
 *   carried as `?tenant=<slug>` (used on hosts without wildcard DNS, such as
 *   `*.vercel.app`).
 */
export type TenantUrlMode = "subdomain" | "query";

export const TENANT_QUERY_PARAM = "tenant";

export const TENANT_SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * Hosting platform suffixes that are on the Public Suffix List: a project host
 * under them (`my-app.vercel.app`) never encodes a tenant and cannot share
 * cookies with sibling hosts.
 */
export const PLATFORM_HOST_SUFFIXES = [".vercel.app", ".railway.app"] as const;

const TEMPLATE_TOKENS = ["[tenant]", "<tenant>"] as const;

export function isPlatformHost(hostname: string): boolean {
  // A trailing dot (FQDN form) names the same host.
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return PLATFORM_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

export function normalizeTenantSlug(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const slug = value.trim().toLowerCase();
  return TENANT_SLUG_REGEX.test(slug) ? slug : null;
}

function hasTemplate(adminUrl: string): boolean {
  return TEMPLATE_TOKENS.some((token) => adminUrl.includes(token));
}

function stripTrailingSlashes(value: string): string {
  return value.replace(/\/+$/, "");
}

/**
 * Decides how a tenant is encoded in admin URLs.
 * 1. A `[tenant]` (or `<tenant>`) template always means subdomain mode.
 * 2. An explicit `query` / `subdomain` mode wins next.
 * 3. Otherwise a `*.vercel.app` / `*.railway.app` host means query mode and
 *    any other host keeps the subdomain behavior.
 */
export function resolveTenantUrlMode(
  adminUrl: string,
  explicitMode?: string | null,
): TenantUrlMode {
  if (hasTemplate(adminUrl)) return "subdomain";
  if (explicitMode === "query" || explicitMode === "subdomain") {
    return explicitMode;
  }
  try {
    return isPlatformHost(new URL(adminUrl).hostname) ? "query" : "subdomain";
  } catch {
    return "subdomain";
  }
}

function normalizePath(path: string): string {
  if (!path) return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

/**
 * Builds an absolute admin URL for `tenant` and `path` (which may already
 * contain a query string; it is appended verbatim so placeholders such as
 * Stripe's `{CHECKOUT_SESSION_ID}` survive).
 */
export function buildTenantAdminUrl(options: {
  adminUrl: string;
  tenant: string;
  path?: string;
  mode?: string | null;
}): string {
  const tenant = normalizeTenantSlug(options.tenant);
  if (!tenant) {
    throw new Error(`Invalid tenant slug: "${options.tenant}"`);
  }

  const adminUrl = stripTrailingSlashes(options.adminUrl.trim());
  const path = normalizePath(options.path ?? "/");

  if (hasTemplate(adminUrl)) {
    const base = TEMPLATE_TOKENS.reduce(
      (acc, token) => acc.replaceAll(token, tenant),
      adminUrl,
    );
    return `${base}${path}`;
  }

  const mode = resolveTenantUrlMode(adminUrl, options.mode);
  const url = new URL(adminUrl);
  const basePath = stripTrailingSlashes(url.pathname);

  if (mode === "query") {
    const separator = path.includes("?") ? "&" : "?";
    return `${url.origin}${basePath}${path}${separator}${TENANT_QUERY_PARAM}=${tenant}`;
  }

  return `${url.protocol}//${tenant}.${url.host}${basePath}${path}`;
}
