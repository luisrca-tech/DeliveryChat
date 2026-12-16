import { describe, expect, it } from "vitest";
import * as shared from "@repo/types";
import * as local from "../tenantUrl.js";

const adminUrls = [
  "https://delivery-chat-admin.vercel.app",
  "https://delivery-chat-admin.vercel.app/",
  "https://[tenant].example.com",
  "http://[tenant].localhost:3000",
  "https://example.com",
  "https://admin.example.com/base/",
];
const modes = [undefined, "query", "subdomain", "bogus"];
const paths = [
  undefined,
  "/",
  "login",
  "/billing/success?session_id={CHECKOUT_SESSION_ID}",
];
const hosts = [
  "delivery-chat-admin.vercel.app",
  "delivery-chat-api.up.railway.app",
  "api.example.com",
  "delivery-chat-admin.vercel.app.",
];
const slugs = ["acme", " Acme ", "-bad", "a.b", "", null];

describe("tenantUrl parity with @repo/types", () => {
  it("keeps constants in sync", () => {
    expect(local.TENANT_QUERY_PARAM).toBe(shared.TENANT_QUERY_PARAM);
    expect(local.TENANT_SLUG_REGEX.source).toBe(
      shared.TENANT_SLUG_REGEX.source,
    );
    expect([...local.PLATFORM_HOST_SUFFIXES]).toEqual([
      ...shared.PLATFORM_HOST_SUFFIXES,
    ]);
  });

  it("builds identical URLs and modes", () => {
    for (const adminUrl of adminUrls) {
      for (const mode of modes) {
        expect(local.resolveTenantUrlMode(adminUrl, mode)).toBe(
          shared.resolveTenantUrlMode(adminUrl, mode),
        );
        for (const path of paths) {
          const options = { adminUrl, tenant: "acme", path, mode };
          expect(local.buildTenantAdminUrl(options)).toBe(
            shared.buildTenantAdminUrl(options),
          );
        }
      }
    }
  });

  it("classifies hosts and slugs identically", () => {
    for (const host of hosts) {
      expect(local.isPlatformHost(host)).toBe(shared.isPlatformHost(host));
    }
    for (const slug of slugs) {
      expect(local.normalizeTenantSlug(slug)).toBe(
        shared.normalizeTenantSlug(slug),
      );
    }
  });
});
