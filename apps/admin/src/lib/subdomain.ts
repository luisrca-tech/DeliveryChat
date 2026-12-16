import {
  TENANT_QUERY_PARAM,
  isPlatformHost,
  normalizeTenantSlug,
  resolveTenantUrlMode,
  type TenantUrlMode,
} from "@repo/types";

/**
 * Tenant resolution for the admin app (see
 * apps/admin/src/features/subdomain/docs/single-host-tenant-mode.md).
 *
 * - `subdomain` mode: the tenant is the host subdomain (`acme.localhost`,
 *   `acme.example.com`).
 * - `query` mode (single admin host, e.g. `delivery-chat-admin.vercel.app`):
 *   the tenant comes from `?tenant=<slug>` and is persisted in localStorage so
 *   it survives in-app navigation and reloads.
 */
export const TENANT_STORAGE_KEY = "delivery_chat_tenant";

type TenantStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function getHostSubdomain(hostname: string): string | null {
  const h = hostname.toLowerCase();

  if (h === "localhost" || h === "127.0.0.1") return null;

  if (h.endsWith(".localhost")) {
    return h.slice(0, -".localhost".length) || null;
  }

  if (isPlatformHost(h)) {
    // Only the legacy `[tenant]---[deployment].vercel.app` host encodes a
    // tenant; a plain project host (`delivery-chat-admin.vercel.app`) never does.
    const firstLabel = h.split(".")[0] ?? "";
    if (!firstLabel.includes("---")) return null;
    return firstLabel.split("---")[0] || null;
  }

  const labels = h.split(".").filter(Boolean);
  if (labels.length <= 2) return null;

  const first = labels[0] ?? "";
  if (!first) return null;
  if (first === "api" || first === "api-dev" || first === "www") return null;

  return first;
}

export function getTenantUrlMode(origin?: string): TenantUrlMode {
  const resolvedOrigin =
    origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  return resolveTenantUrlMode(
    resolvedOrigin,
    import.meta.env.VITE_TENANT_MODE as string | undefined,
  );
}

function safeGet(storage: TenantStorage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function resolveTenant(input: {
  hostname: string;
  search: string;
  mode: TenantUrlMode;
  storage: TenantStorage | null;
}): string | null {
  const fromHost = getHostSubdomain(input.hostname);
  if (fromHost || input.mode !== "query") return fromHost;

  const fromQuery = normalizeTenantSlug(
    new URLSearchParams(input.search).get(TENANT_QUERY_PARAM),
  );
  if (fromQuery) {
    try {
      input.storage?.setItem(TENANT_STORAGE_KEY, fromQuery);
    } catch {
      // ignore storage errors: the tenant still applies to this page load
    }
    return fromQuery;
  }

  return normalizeTenantSlug(safeGet(input.storage, TENANT_STORAGE_KEY));
}

function getBrowserStorage(): TenantStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Current tenant slug. With an explicit `hostname` only the host is parsed;
 * without it the browser location (and, in query mode, `?tenant` or the
 * persisted tenant) is used.
 */
export function getSubdomain(hostname?: string): string | null {
  if (hostname !== undefined) return getHostSubdomain(hostname);
  if (typeof window === "undefined") return null;

  return resolveTenant({
    hostname: window.location.hostname,
    search: window.location.search,
    mode: getTenantUrlMode(),
    storage: getBrowserStorage(),
  });
}

export function persistTenant(tenant: string): void {
  if (typeof window === "undefined") return;
  const slug = normalizeTenantSlug(tenant);
  if (!slug) return;
  try {
    window.localStorage.setItem(TENANT_STORAGE_KEY, slug);
  } catch {
    // ignore storage errors
  }
}

export function clearPersistedTenant(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TENANT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
