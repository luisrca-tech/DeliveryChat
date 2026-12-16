import { describe, expect, it } from "vitest";
import { getAdvancedOptions } from "../advanced.js";

type Env = Parameters<typeof getAdvancedOptions>[0];
const envFor = (NODE_ENV: string) => ({ NODE_ENV }) as unknown as Env;

describe("getAdvancedOptions", () => {
  it("disables cross-subdomain cookies and uses SameSite=None on railway", () => {
    const options = getAdvancedOptions(
      envFor("production"),
      "https://delivery-chat-api.up.railway.app",
    );
    expect(options).not.toHaveProperty("crossSubDomainCookies");
    expect(options.useSecureCookies).toBe(true);
    expect(options.defaultCookieAttributes).toEqual({
      sameSite: "none",
      secure: true,
      partitioned: true,
    });
  });

  it("disables cross-subdomain cookies on vercel.app hosts", () => {
    const options = getAdvancedOptions(
      envFor("production"),
      "https://delivery-chat-api.vercel.app",
    );
    expect(options).not.toHaveProperty("crossSubDomainCookies");
    expect(options.defaultCookieAttributes?.sameSite).toBe("none");
  });

  it("keeps same-site cross-subdomain cookies for a custom api domain", () => {
    const options = getAdvancedOptions(
      envFor("production"),
      "https://api.example.com",
    );
    expect(options.crossSubDomainCookies).toEqual({
      enabled: true,
      domain: ".example.com",
    });
    expect(options).not.toHaveProperty("defaultCookieAttributes");
  });

  it("uses default cookies on localhost", () => {
    const options = getAdvancedOptions(
      envFor("development"),
      "http://localhost:8000",
    );
    expect(options).toEqual({ cookiePrefix: "better-auth" });
  });
});
