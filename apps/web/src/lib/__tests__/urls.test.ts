import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getAbsoluteUrl,
  getAdminLoginUrl,
  getAdminUrl,
  getApiUrl,
  getDocumentationUrl,
  getSiteUrl,
  getWidgetScriptUrl,
} from "../urls";

const ORIGINAL_LOCATION = window.location;

function setProdHostname(hostname: string): void {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...ORIGINAL_LOCATION, hostname },
  });
}

function restoreLocation(): void {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: ORIGINAL_LOCATION,
  });
}

function stubAdminUrl(value: string | undefined): void {
  vi.stubEnv("PUBLIC_ADMIN_URL", value as string);
}

describe("getAdminUrl", () => {
  beforeEach(() => {
    setProdHostname("deliverychat.online");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    restoreLocation();
  });

  describe("happy paths", () => {
    it("auto-prefixes the tenant on a bare root host", () => {
      stubAdminUrl("https://deliverychat.online");

      expect(getAdminUrl("codewise", "/login")).toBe(
        "https://codewise.deliverychat.online/login",
      );
    });

    it("substitutes the [tenant] placeholder when present", () => {
      stubAdminUrl("https://[tenant].deliverychat.online");

      expect(getAdminUrl("codewise", "/login")).toBe(
        "https://codewise.deliverychat.online/login",
      );
    });

    it("substitutes the <tenant> placeholder when present", () => {
      stubAdminUrl("https://<tenant>.deliverychat.online");

      expect(getAdminUrl("codewise", "/login")).toBe(
        "https://codewise.deliverychat.online/login",
      );
    });

    it("normalizes tenant casing and trailing slashes", () => {
      stubAdminUrl("https://deliverychat.online/");

      expect(getAdminUrl("  CodeWise  ", "/login")).toBe(
        "https://codewise.deliverychat.online/login",
      );
    });
  });

  describe("single admin host", () => {
    it("carries the tenant as ?tenant on a vercel.app admin host", () => {
      setProdHostname("delivery-chat-web.vercel.app");
      stubAdminUrl("https://delivery-chat-admin.vercel.app");

      expect(getAdminUrl("CodeWise", "/login")).toBe(
        "https://delivery-chat-admin.vercel.app/login?tenant=codewise",
      );
    });

    it("honors PUBLIC_ADMIN_TENANT_MODE=query on a custom domain", () => {
      stubAdminUrl("https://admin.example.com");
      vi.stubEnv("PUBLIC_ADMIN_TENANT_MODE", "query");

      expect(getAdminUrl("codewise", "/login")).toBe(
        "https://admin.example.com/login?tenant=codewise",
      );
    });
  });

  describe("local development", () => {
    it("uses the tenant localhost subdomain", () => {
      setProdHostname("localhost");

      expect(getAdminUrl("codewise", "/login")).toBe(
        "http://codewise.localhost:3000/login",
      );
    });
  });

  describe("reserved-subdomain guard", () => {
    it("throws when PUBLIC_ADMIN_URL points at the api host", () => {
      stubAdminUrl("https://api.deliverychat.online");

      expect(() => getAdminUrl("codewise", "/login")).toThrowError(
        /PUBLIC_ADMIN_URL.*reserved subdomain/i,
      );
    });

    it("throws when PUBLIC_ADMIN_URL points at the api-dev host", () => {
      stubAdminUrl("https://api-dev.deliverychat.online");

      expect(() => getAdminUrl("codewise", "/login")).toThrowError(
        /PUBLIC_ADMIN_URL.*reserved subdomain/i,
      );
    });

    it("throws when PUBLIC_ADMIN_URL points at the www host", () => {
      stubAdminUrl("https://www.deliverychat.online");

      expect(() => getAdminUrl("codewise", "/login")).toThrowError(
        /PUBLIC_ADMIN_URL.*reserved subdomain/i,
      );
    });

    it("does not flag hosts that merely contain 'api' as a substring", () => {
      stubAdminUrl("https://rapidly.deliverychat.online");

      expect(getAdminUrl("codewise", "/login")).toBe(
        "https://codewise.rapidly.deliverychat.online/login",
      );
    });
  });

  describe("missing config", () => {
    it("throws when PUBLIC_ADMIN_URL is missing in production", () => {
      stubAdminUrl(undefined);

      expect(() => getAdminUrl("codewise", "/login")).toThrowError(
        /PUBLIC_ADMIN_URL is required/i,
      );
    });
  });
});

describe("getAdminLoginUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    restoreLocation();
  });

  it("builds the post-signup login URL on the single admin host", () => {
    setProdHostname("delivery-chat-web.vercel.app");
    stubAdminUrl("https://delivery-chat-admin.vercel.app");

    const url = new URL(getAdminLoginUrl("acme", "Email verified."));

    expect(url.origin).toBe("https://delivery-chat-admin.vercel.app");
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("tenant")).toBe("acme");
    expect(url.searchParams.get("redirect")).toBe("/onboarding/plans");
    expect(url.searchParams.get("message")).toBe("Email verified.");
  });

  it("builds the post-signup login URL on the localhost subdomain", () => {
    setProdHostname("localhost");

    const url = new URL(getAdminLoginUrl("acme", "Hi"));

    expect(url.host).toBe("acme.localhost:3000");
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.has("tenant")).toBe(false);
  });
});

describe("getWidgetScriptUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    restoreLocation();
  });

  it("serves widget from same origin in dev", () => {
    vi.stubEnv("DEV", true);
    setProdHostname("localhost");

    expect(getWidgetScriptUrl()).toBe("/widget.js");
  });

  it("uses PUBLIC_WIDGET_URL when set", () => {
    vi.stubEnv("PUBLIC_WIDGET_URL", "https://cdn.example.com/widget.js");
    setProdHostname("deliverychat.online");

    expect(getWidgetScriptUrl()).toBe("https://cdn.example.com/widget.js");
  });
});

describe("getApiUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    restoreLocation();
  });

  it("defaults to local hono-api in dev", () => {
    vi.stubEnv("DEV", true);
    setProdHostname("localhost");

    expect(getApiUrl()).toBe("http://localhost:8000");
  });
});

describe("getSiteUrl", () => {
  it("returns the canonical production origin without a trailing slash", () => {
    expect(getSiteUrl()).toBe("https://delivery-chat-web.vercel.app");
  });
});

describe("getAbsoluteUrl", () => {
  it("joins an absolute path onto the canonical origin", () => {
    expect(getAbsoluteUrl("/og-image.png")).toBe(
      "https://delivery-chat-web.vercel.app/og-image.png",
    );
  });

  it("tolerates a path without a leading slash", () => {
    expect(getAbsoluteUrl("og-image.png")).toBe(
      "https://delivery-chat-web.vercel.app/og-image.png",
    );
  });

  it("returns the bare origin for the root path", () => {
    expect(getAbsoluteUrl("/")).toBe("https://delivery-chat-web.vercel.app/");
  });
});

describe("getDocumentationUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    restoreLocation();
  });

  it("returns localhost docs when hostname is localhost", () => {
    setProdHostname("localhost");

    expect(getDocumentationUrl()).toBe("http://localhost:3003");
  });

  it("returns the free docs host in production", () => {
    vi.stubEnv("DEV", false);
    setProdHostname("delivery-chat-web.vercel.app");

    expect(getDocumentationUrl()).toBe(
      "https://delivery-chat-docs.vercel.app/",
    );
  });
});
