import { describe, expect, it } from "vitest";
import {
  buildAdminUrlFor,
  isValidAdminUrlSetting,
  resolveAdminBaseUrl,
} from "../adminUrl.js";

describe("resolveAdminBaseUrl", () => {
  it("uses ADMIN_URL when provided", () => {
    expect(
      resolveAdminBaseUrl({
        NODE_ENV: "production",
        ADMIN_URL: "https://delivery-chat-admin.vercel.app",
      }),
    ).toBe("https://delivery-chat-admin.vercel.app");
  });

  it("defaults to the localhost subdomain template in development and test", () => {
    expect(resolveAdminBaseUrl({ NODE_ENV: "development" })).toBe(
      "http://[tenant].localhost:3000",
    );
    expect(resolveAdminBaseUrl({ NODE_ENV: "test" })).toBe(
      "http://[tenant].localhost:3000",
    );
  });

  it("defaults to the single vercel admin host in deployed environments", () => {
    expect(resolveAdminBaseUrl({ NODE_ENV: "production" })).toBe(
      "https://delivery-chat-admin.vercel.app",
    );
  });
});

describe("buildAdminUrlFor", () => {
  it("builds single-host query URLs for the vercel admin", () => {
    expect(
      buildAdminUrlFor(
        {
          NODE_ENV: "production",
          ADMIN_URL: "https://delivery-chat-admin.vercel.app",
        },
        "acme",
        "/accept-invitation?invitationId=inv_1",
      ),
    ).toBe(
      "https://delivery-chat-admin.vercel.app/accept-invitation?invitationId=inv_1&tenant=acme",
    );
  });

  it("builds subdomain URLs for a [tenant] template", () => {
    expect(
      buildAdminUrlFor(
        { NODE_ENV: "production", ADMIN_URL: "https://[tenant].example.com" },
        "acme",
        "/settings/billing",
      ),
    ).toBe("https://acme.example.com/settings/billing");
  });

  it("builds localhost URLs in development", () => {
    expect(
      buildAdminUrlFor(
        { NODE_ENV: "development" },
        "acme",
        "/reset-password?token=t",
      ),
    ).toBe("http://acme.localhost:3000/reset-password?token=t");
  });

  it("honors ADMIN_TENANT_MODE=query on a custom domain", () => {
    expect(
      buildAdminUrlFor(
        {
          NODE_ENV: "production",
          ADMIN_URL: "https://admin.example.com",
          ADMIN_TENANT_MODE: "query",
        },
        "acme",
        "/login",
      ),
    ).toBe("https://admin.example.com/login?tenant=acme");
  });
});

describe("isValidAdminUrlSetting", () => {
  it("accepts absolute URLs and [tenant] templates", () => {
    expect(
      isValidAdminUrlSetting("https://delivery-chat-admin.vercel.app"),
    ).toBe(true);
    expect(isValidAdminUrlSetting("https://[tenant].example.com")).toBe(true);
    expect(isValidAdminUrlSetting("http://<tenant>.localhost:3000")).toBe(true);
  });

  it("rejects values without a protocol or with a bad scheme", () => {
    expect(isValidAdminUrlSetting("delivery-chat-admin.vercel.app")).toBe(
      false,
    );
    expect(isValidAdminUrlSetting("ftp://example.com")).toBe(false);
    expect(isValidAdminUrlSetting("")).toBe(false);
  });
});
