import { buildTenantAdminUrl } from "./tenantUrl.js";

/**
 * Admin app URL configuration (see
 * apps/admin/src/features/subdomain/docs/single-host-tenant-mode.md).
 *
 * - `ADMIN_URL` with a `[tenant]` template → subdomain URLs
 *   (`https://[tenant].example.com` → `https://acme.example.com/...`).
 * - `ADMIN_URL` without template on `*.vercel.app` (or with
 *   `ADMIN_TENANT_MODE=query`) → single host, tenant as `?tenant=<slug>`.
 * - `ADMIN_URL` without template on any other host → legacy subdomain prefix.
 */
export type AdminUrlEnv = {
  NODE_ENV: string;
  ADMIN_URL?: string | undefined;
  ADMIN_TENANT_MODE?: string | undefined;
};

const DEV_ADMIN_URL = "http://[tenant].localhost:3000";
const DEFAULT_DEPLOYED_ADMIN_URL = "https://delivery-chat-admin.vercel.app";

/** `ADMIN_URL` must be an http(s) URL, optionally with a `[tenant]` template. */
export function isValidAdminUrlSetting(value: string): boolean {
  const probe = value
    .replaceAll("[tenant]", "tenant")
    .replaceAll("<tenant>", "tenant");
  try {
    const url = new URL(probe);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function resolveAdminBaseUrl(env: AdminUrlEnv): string {
  if (env.ADMIN_URL) return env.ADMIN_URL;
  return env.NODE_ENV === "development" || env.NODE_ENV === "test"
    ? DEV_ADMIN_URL
    : DEFAULT_DEPLOYED_ADMIN_URL;
}

export function buildAdminUrlFor(
  env: AdminUrlEnv,
  tenant: string,
  path = "/",
): string {
  return buildTenantAdminUrl({
    adminUrl: resolveAdminBaseUrl(env),
    tenant,
    path,
    mode: env.ADMIN_TENANT_MODE,
  });
}
