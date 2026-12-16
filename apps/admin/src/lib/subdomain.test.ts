// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TENANT_STORAGE_KEY,
  clearPersistedTenant,
  getHostSubdomain,
  getSubdomain,
  getTenantUrlMode,
  resolveTenant,
} from "./subdomain";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    data,
  };
}

describe("getHostSubdomain", () => {
  it("returns null for the single admin host on vercel.app", () => {
    expect(getHostSubdomain("delivery-chat-admin.vercel.app")).toBeNull();
  });

  it("never resolves a tenant from a platform host", () => {
    expect(
      getHostSubdomain("acme---delivery-chat-admin.vercel.app"),
    ).toBeNull();
    expect(getHostSubdomain("acme.up.railway.app")).toBeNull();
    expect(getHostSubdomain("delivery-chat-admin.vercel.app.")).toBeNull();
  });

  it("resolves custom domain and localhost subdomains", () => {
    expect(getHostSubdomain("acme.example.com")).toBe("acme");
    expect(getHostSubdomain("acme.localhost")).toBe("acme");
    expect(getHostSubdomain("localhost")).toBeNull();
    expect(getHostSubdomain("www.example.com")).toBeNull();
    expect(getHostSubdomain("example.com")).toBeNull();
  });
});

describe("resolveTenant", () => {
  it("prefers the host subdomain in subdomain mode and ignores ?tenant", () => {
    const storage = memoryStorage({ [TENANT_STORAGE_KEY]: "stored" });
    expect(
      resolveTenant({
        hostname: "acme.example.com",
        search: "?tenant=other",
        mode: "subdomain",
        storage,
      }),
    ).toBe("acme");
  });

  it("does not fall back to storage in subdomain mode", () => {
    const storage = memoryStorage({ [TENANT_STORAGE_KEY]: "stored" });
    expect(
      resolveTenant({
        hostname: "localhost",
        search: "",
        mode: "subdomain",
        storage,
      }),
    ).toBeNull();
  });

  it("reads ?tenant on the single host and persists it", () => {
    const storage = memoryStorage();
    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "?tenant=Acme&x=1",
        mode: "query",
        storage,
      }),
    ).toBe("acme");
    expect(storage.data.get(TENANT_STORAGE_KEY)).toBe("acme");
  });

  it("falls back to the persisted tenant when ?tenant is absent", () => {
    const storage = memoryStorage({ [TENANT_STORAGE_KEY]: "acme" });
    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "",
        mode: "query",
        storage,
      }),
    ).toBe("acme");
  });

  it("lets a new ?tenant replace the persisted one", () => {
    const storage = memoryStorage({ [TENANT_STORAGE_KEY]: "old" });
    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "?tenant=new",
        mode: "query",
        storage,
      }),
    ).toBe("new");
    expect(storage.data.get(TENANT_STORAGE_KEY)).toBe("new");
  });

  it("ignores invalid ?tenant and invalid stored values", () => {
    const storage = memoryStorage({ [TENANT_STORAGE_KEY]: "bad.value" });
    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "?tenant=evil.com",
        mode: "query",
        storage,
      }),
    ).toBeNull();
  });

  it("ignores the host subdomain in query mode", () => {
    expect(
      resolveTenant({
        hostname: "admin.example.com",
        search: "?tenant=acme",
        mode: "query",
        storage: memoryStorage(),
      }),
    ).toBe("acme");
  });

  it("keeps each tab on its own tenant when another tab switches", () => {
    const shared = memoryStorage();
    const tabA = memoryStorage();
    const tabB = memoryStorage();

    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "?tenant=acme",
        mode: "query",
        storage: tabA,
        sharedStorage: shared,
      }),
    ).toBe("acme");
    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "?tenant=beta",
        mode: "query",
        storage: tabB,
        sharedStorage: shared,
      }),
    ).toBe("beta");

    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "",
        mode: "query",
        storage: tabA,
        sharedStorage: shared,
      }),
    ).toBe("acme");
  });

  it("seeds a new tab from the last tenant used in any tab", () => {
    const shared = memoryStorage({ [TENANT_STORAGE_KEY]: "acme" });
    const newTab = memoryStorage();

    expect(
      resolveTenant({
        hostname: "delivery-chat-admin.vercel.app",
        search: "",
        mode: "query",
        storage: newTab,
        sharedStorage: shared,
      }),
    ).toBe("acme");
    expect(newTab.data.get(TENANT_STORAGE_KEY)).toBe("acme");
  });
});

describe("getSubdomain in the browser", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.stubEnv("VITE_TENANT_MODE", "query");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    window.history.replaceState({}, "", "/");
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("uses ?tenant from the current URL and remembers it", () => {
    window.history.replaceState({}, "", "/login?tenant=acme");
    expect(getSubdomain()).toBe("acme");

    window.history.replaceState({}, "", "/settings");
    expect(getSubdomain()).toBe("acme");
  });

  it("forgets the tenant after clearPersistedTenant", () => {
    window.history.replaceState({}, "", "/?tenant=acme");
    expect(getSubdomain()).toBe("acme");
    window.history.replaceState({}, "", "/");
    clearPersistedTenant();
    expect(getSubdomain()).toBeNull();
  });

  it("keeps an explicit hostname argument host-only", () => {
    window.history.replaceState({}, "", "/?tenant=acme");
    expect(getSubdomain("delivery-chat-admin.vercel.app")).toBeNull();
  });
});

describe("getTenantUrlMode", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses subdomain mode on localhost by default", () => {
    vi.stubEnv("VITE_TENANT_MODE", "");
    expect(getTenantUrlMode()).toBe("subdomain");
  });

  it("honors VITE_TENANT_MODE=query", () => {
    vi.stubEnv("VITE_TENANT_MODE", "query");
    expect(getTenantUrlMode()).toBe("query");
  });

  it("uses query mode for a vercel.app origin", () => {
    vi.stubEnv("VITE_TENANT_MODE", "");
    expect(getTenantUrlMode("https://delivery-chat-admin.vercel.app")).toBe(
      "query",
    );
  });
});
