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
 *   the tenant comes from `?tenant=<slug>` and is persisted per tab in
 *   sessionStorage (same scope as the bearer token), so another tab switching
 *   workspace cannot change it. localStorage only remembers the last tenant
 *   to seed new tabs.
 */
export const TENANT_STORAGE_KEY = "delivery_chat_tenant";

type TenantStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function getHostSubdomain(hostname: string): string | null {
  const h = hostname.toLowerCase().replace(/\.$/, "");

  if (h === "localhost" || h === "127.0.0.1") return null;

  if (h.endsWith(".localhost")) {
    return h.slice(0, -".localhost".length) || null;
  }

  // A project host on a shared platform (`delivery-chat-admin.vercel.app`)
  // never encodes a tenant.
  if (isPlatformHost(h)) return null;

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

function safeSet(storage: TenantStorage | null, key: string, value: string) {
  try {
    storage?.setItem(key, value);
  } catch {
    // ignore storage errors: the tenant still applies to this page load
  }
}

export function resolveTenant(input: {
  hostname: string;
  search: string;
  mode: TenantUrlMode;
  /** Per-tab storage (sessionStorage). */
  storage: TenantStorage | null;
  /** Cross-tab storage (localStorage), used only to seed a new tab. */
  sharedStorage?: TenantStorage | null;
}): string | null {
  if (input.mode !== "query") return getHostSubdomain(input.hostname);

  const shared = input.sharedStorage ?? null;
  const fromQuery = normalizeTenantSlug(
    new URLSearchParams(input.search).get(TENANT_QUERY_PARAM),
  );
  if (fromQuery) {
    safeSet(input.storage, TENANT_STORAGE_KEY, fromQuery);
    safeSet(shared, TENANT_STORAGE_KEY, fromQuery);
    return fromQuery;
  }

  const fromTab = normalizeTenantSlug(
    safeGet(input.storage, TENANT_STORAGE_KEY),
  );
  if (fromTab) return fromTab;

  const fromShared = normalizeTenantSlug(safeGet(shared, TENANT_STORAGE_KEY));
  if (fromShared) safeSet(input.storage, TENANT_STORAGE_KEY, fromShared);
  return fromShared;
}

function getBrowserStorage(
  kind: "sessionStorage" | "localStorage",
): TenantStorage | null {
  try {
    return window[kind];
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
    storage: getBrowserStorage("sessionStorage"),
    sharedStorage: getBrowserStorage("localStorage"),
  });
}

export function persistTenant(tenant: string): void {
  if (typeof window === "undefined") return;
  const slug = normalizeTenantSlug(tenant);
  if (!slug) return;
  safeSet(getBrowserStorage("sessionStorage"), TENANT_STORAGE_KEY, slug);
  safeSet(getBrowserStorage("localStorage"), TENANT_STORAGE_KEY, slug);
}

export function clearPersistedTenant(): void {
  if (typeof window === "undefined") return;
  for (const kind of ["sessionStorage", "localStorage"] as const) {
    try {
      getBrowserStorage(kind)?.removeItem(TENANT_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }
}
