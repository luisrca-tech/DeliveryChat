import { describe, expect, it, vi } from "vitest";

vi.mock("../../db/index.js", () => ({ db: {} }));

const { getHostSubdomain } = await import("../tenant.js");

describe("getHostSubdomain", () => {
  it("returns null for the single admin host on vercel.app", () => {
    expect(getHostSubdomain("delivery-chat-admin.vercel.app")).toBeNull();
  });

  it("returns null for the API host on railway", () => {
    expect(getHostSubdomain("delivery-chat-api.up.railway.app")).toBeNull();
    expect(getHostSubdomain("delivery-chat-api.railway.app:443")).toBeNull();
  });

  it("ignores tenant---deployment aliases on platform hosts", () => {
    expect(
      getHostSubdomain("acme---delivery-chat-admin.vercel.app"),
    ).toBeNull();
    expect(getHostSubdomain("acme---x.up.railway.app")).toBeNull();
  });

  it("resolves the tenant from a custom domain subdomain", () => {
    expect(getHostSubdomain("acme.example.com")).toBe("acme");
    expect(getHostSubdomain("acme.example.com:443")).toBe("acme");
  });

  it("ignores reserved subdomains and apex domains", () => {
    expect(getHostSubdomain("api.example.com")).toBeNull();
    expect(getHostSubdomain("www.example.com")).toBeNull();
    expect(getHostSubdomain("example.com")).toBeNull();
  });

  it("handles localhost dev hosts", () => {
    expect(getHostSubdomain("localhost:3000")).toBeNull();
    expect(getHostSubdomain("127.0.0.1:8000")).toBeNull();
    expect(getHostSubdomain("acme.localhost:3000")).toBe("acme");
  });

  it("treats a trailing-dot FQDN like the plain host", () => {
    expect(getHostSubdomain("delivery-chat-admin.vercel.app.")).toBeNull();
    expect(getHostSubdomain("acme.example.com.:443")).toBe("acme");
  });

  it("returns null for empty input", () => {
    expect(getHostSubdomain(null)).toBeNull();
    expect(getHostSubdomain("")).toBeNull();
  });
});
