import { describe, expect, it } from "vitest";
import {
  buildTenantAdminUrl,
  isPlatformHost,
  normalizeTenantSlug,
  resolveTenantUrlMode,
} from "../tenant-url";

describe("resolveTenantUrlMode", () => {
  it("uses subdomain mode for a [tenant] template", () => {
    expect(resolveTenantUrlMode("https://[tenant].example.com")).toBe(
      "subdomain",
    );
    expect(resolveTenantUrlMode("https://<tenant>.example.com")).toBe(
      "subdomain",
    );
  });

  it("lets a template win over an explicit query mode", () => {
    expect(resolveTenantUrlMode("https://[tenant].example.com", "query")).toBe(
      "subdomain",
    );
  });

  it("uses query mode for a single vercel.app host", () => {
    expect(resolveTenantUrlMode("https://delivery-chat-admin.vercel.app")).toBe(
      "query",
    );
  });

  it("uses subdomain mode for a plain custom domain", () => {
    expect(resolveTenantUrlMode("https://example.com")).toBe("subdomain");
  });

  it("honors an explicit mode for non-template URLs", () => {
    expect(resolveTenantUrlMode("https://example.com", "query")).toBe("query");
    expect(
      resolveTenantUrlMode(
        "https://delivery-chat-admin.vercel.app",
        "subdomain",
      ),
    ).toBe("subdomain");
  });

  it("ignores unknown explicit modes", () => {
    expect(resolveTenantUrlMode("https://example.com", "nope")).toBe(
      "subdomain",
    );
  });
});

describe("buildTenantAdminUrl", () => {
  it("builds a single-host URL with a tenant query param", () => {
    expect(
      buildTenantAdminUrl({
        adminUrl: "https://delivery-chat-admin.vercel.app/",
        tenant: "Acme",
        path: "/settings/billing",
      }),
    ).toBe(
      "https://delivery-chat-admin.vercel.app/settings/billing?tenant=acme",
    );
  });

  it("appends the tenant after an existing query string without re-encoding it", () => {
    expect(
      buildTenantAdminUrl({
        adminUrl: "https://delivery-chat-admin.vercel.app",
        tenant: "acme",
        path: "/billing/success?session_id={CHECKOUT_SESSION_ID}",
      }),
    ).toBe(
      "https://delivery-chat-admin.vercel.app/billing/success?session_id={CHECKOUT_SESSION_ID}&tenant=acme",
    );
  });

  it("defaults to the root path", () => {
    expect(
      buildTenantAdminUrl({
        adminUrl: "https://delivery-chat-admin.vercel.app",
        tenant: "acme",
      }),
    ).toBe("https://delivery-chat-admin.vercel.app/?tenant=acme");
  });

  it("replaces a [tenant] template", () => {
    expect(
      buildTenantAdminUrl({
        adminUrl: "https://[tenant].example.com",
        tenant: "acme",
        path: "/login",
      }),
    ).toBe("https://acme.example.com/login");
  });

  it("supports the localhost dev template with a port", () => {
    expect(
      buildTenantAdminUrl({
        adminUrl: "http://[tenant].localhost:3000",
        tenant: "acme",
        path: "reset-password?token=abc",
      }),
    ).toBe("http://acme.localhost:3000/reset-password?token=abc");
  });

  it("prefixes the tenant for a custom domain without template", () => {
    expect(
      buildTenantAdminUrl({
        adminUrl: "https://example.com",
        tenant: "acme",
        path: "/login",
      }),
    ).toBe("https://acme.example.com/login");
  });

  it("uses query mode on a custom domain when explicitly requested", () => {
    expect(
      buildTenantAdminUrl({
        adminUrl: "https://admin.example.com",
        tenant: "acme",
        path: "/login",
        mode: "query",
      }),
    ).toBe("https://admin.example.com/login?tenant=acme");
  });

  it("rejects invalid tenant slugs", () => {
    expect(() =>
      buildTenantAdminUrl({
        adminUrl: "https://delivery-chat-admin.vercel.app",
        tenant: "evil.com/",
      }),
    ).toThrow(/invalid tenant/i);
  });
});

describe("normalizeTenantSlug", () => {
  it("lowercases and trims valid slugs", () => {
    expect(normalizeTenantSlug("  Acme-1 ")).toBe("acme-1");
  });

  it("returns null for invalid or empty values", () => {
    expect(normalizeTenantSlug("")).toBeNull();
    expect(normalizeTenantSlug(null)).toBeNull();
    expect(normalizeTenantSlug("-acme")).toBeNull();
    expect(normalizeTenantSlug("a.b")).toBeNull();
  });
});

describe("isPlatformHost", () => {
  it("detects shared hosting platform hosts", () => {
    expect(isPlatformHost("delivery-chat-admin.vercel.app")).toBe(true);
    expect(isPlatformHost("delivery-chat-api.up.railway.app")).toBe(true);
    expect(isPlatformHost("api.example.com")).toBe(false);
    expect(isPlatformHost("vercel.app.example.com")).toBe(false);
    expect(isPlatformHost("delivery-chat-admin.vercel.app.")).toBe(true);
  });
});
