import { describe, expect, it } from "vitest";
import { buildTenantEntryUrl } from "./tenantEntryUrl";

describe("buildTenantEntryUrl", () => {
  it("adds ?tenant on the single host and keeps path and other params", () => {
    expect(
      buildTenantEntryUrl(
        new URL(
          "https://delivery-chat-admin.vercel.app/login?redirect=%2Fsettings",
        ),
        "acme",
        "query",
      ),
    ).toBe(
      "https://delivery-chat-admin.vercel.app/login?redirect=%2Fsettings&tenant=acme",
    );
  });

  it("replaces an existing ?tenant", () => {
    expect(
      buildTenantEntryUrl(
        new URL("https://delivery-chat-admin.vercel.app/?tenant=old"),
        "acme",
        "query",
      ),
    ).toBe("https://delivery-chat-admin.vercel.app/?tenant=acme");
  });

  it("moves to the tenant subdomain on localhost", () => {
    expect(
      buildTenantEntryUrl(
        new URL("http://localhost:3000/login?redirect=%2F"),
        "acme",
        "subdomain",
      ),
    ).toBe("http://acme.localhost:3000/login?redirect=%2F");
  });

  it("moves to the tenant subdomain on a custom domain", () => {
    expect(
      buildTenantEntryUrl(new URL("https://example.com/"), "acme", "subdomain"),
    ).toBe("https://acme.example.com/");
  });
});
