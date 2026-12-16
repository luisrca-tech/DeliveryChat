import { TENANT_QUERY_PARAM, type TenantUrlMode } from "@repo/types";

/**
 * URL that opens the admin for `tenant` from the current `location`: the same
 * page with `?tenant=` on a single admin host, or the tenant subdomain.
 */
export function buildTenantEntryUrl(
  location: URL,
  tenant: string,
  mode: TenantUrlMode,
): string {
  const url = new URL(location.toString());

  if (mode === "query") {
    url.searchParams.set(TENANT_QUERY_PARAM, tenant);
    return url.toString();
  }

  const isLocalhost =
    url.hostname === "localhost" || url.hostname.endsWith(".localhost");
  const baseDomain = isLocalhost
    ? "localhost"
    : url.hostname.split(".").slice(-2).join(".");
  url.hostname = `${tenant}.${baseDomain}`;
  return url.toString();
}
