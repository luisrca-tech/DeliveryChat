import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function loadEnvModule() {
  vi.stubEnv("SKIP_ENV_VALIDATION", "true");
  return import("../env.js");
}

describe("env.ts", () => {
  it("has no relative imports (drizzle.config.ts loads it through esbuild-register)", () => {
    const source = readFileSync(
      fileURLToPath(new URL("../env.ts", import.meta.url)),
      "utf8",
    );
    expect(source).not.toMatch(
      /(?:from\s+|import\s*\(?\s*|require\(\s*)["']\.{1,2}\//,
    );
  });
});

describe("isValidAdminUrlSetting", () => {
  it("accepts absolute URLs and [tenant] templates", async () => {
    const { isValidAdminUrlSetting } = await loadEnvModule();
    expect(
      isValidAdminUrlSetting("https://delivery-chat-admin.vercel.app"),
    ).toBe(true);
    expect(isValidAdminUrlSetting("https://[tenant].example.com")).toBe(true);
    expect(isValidAdminUrlSetting("http://<tenant>.localhost:3000")).toBe(true);
  });

  it("rejects values without a protocol or with a bad scheme", async () => {
    const { isValidAdminUrlSetting } = await loadEnvModule();
    expect(isValidAdminUrlSetting("delivery-chat-admin.vercel.app")).toBe(
      false,
    );
    expect(isValidAdminUrlSetting("ftp://example.com")).toBe(false);
    expect(isValidAdminUrlSetting("")).toBe(false);
  });
});
