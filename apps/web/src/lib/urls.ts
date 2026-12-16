import { buildTenantAdminUrl } from "@repo/types";
import { env } from "../env.js";

export function isDevelopment(): boolean {
  if (typeof window === "undefined") return false;

  const hostname = window.location.hostname;
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".localhost")
  );
}

function normalizeUrl(raw: string | undefined): string {
  if (!raw) {
    throw new Error("URL is required but was not provided");
  }

  return raw.replace(/\/+$/, "");
}

const RESERVED_ADMIN_HOST_PREFIXES = ["api.", "api-dev.", "www."] as const;

function assertAdminHostNotReserved(host: string): void {
  const reserved = RESERVED_ADMIN_HOST_PREFIXES.find((prefix) =>
    host.toLowerCase().startsWith(prefix),
  );
  if (reserved) {
    throw new Error(
      `PUBLIC_ADMIN_URL points at a reserved subdomain ("${reserved.slice(0, -1)}"). It must resolve to the admin app, not the API.`,
    );
  }
}

/**
 * Absolute admin URL for `tenant` and `path`. PUBLIC_ADMIN_URL decides the
 * shape (see packages/types/src/tenant-url.ts):
 * - `https://[tenant].example.com` → `https://acme.example.com/login`
 * - `https://delivery-chat-admin.vercel.app` (or PUBLIC_ADMIN_TENANT_MODE=query)
 *   → `https://delivery-chat-admin.vercel.app/login?tenant=acme`
 * - `https://example.com` → `https://acme.example.com/login`
 */
export function getAdminUrl(tenant: string, path: string): string {
  const safeTenant = tenant.toLowerCase().trim();
  const adminUrl = import.meta.env.PUBLIC_ADMIN_URL as string | undefined;

  if (
    typeof window === "undefined" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname.endsWith(".localhost")
  ) {
    return buildTenantAdminUrl({
      adminUrl: "http://[tenant].localhost:3000",
      tenant: safeTenant,
      path,
    });
  }

  if (!adminUrl) {
    throw new Error("PUBLIC_ADMIN_URL is required to build admin URL");
  }

  const configuredHost = new URL(
    normalizeUrl(adminUrl)
      .replaceAll("[tenant]", safeTenant)
      .replaceAll("<tenant>", safeTenant),
  ).host;
  assertAdminHostNotReserved(configuredHost);

  return buildTenantAdminUrl({
    adminUrl: normalizeUrl(adminUrl),
    tenant: safeTenant,
    path,
    mode: import.meta.env.PUBLIC_ADMIN_TENANT_MODE as string | undefined,
  });
}

/** Admin login URL used after signup / email verification. */
export function getAdminLoginUrl(tenant: string, message: string): string {
  const loginUrl = new URL(getAdminUrl(tenant, "/login"));
  loginUrl.searchParams.set("redirect", "/onboarding/plans");
  loginUrl.searchParams.set("message", message);
  return loginUrl.toString();
}

export function getApiUrl(): string {
  const publicApiUrl = import.meta.env.PUBLIC_API_URL ?? env.PUBLIC_API_URL;

  if (import.meta.env.DEV || isDevelopment() || !publicApiUrl) {
    return "http://localhost:8000";
  }

  return normalizeUrl(publicApiUrl);
}

/**
 * Where to load the embed IIFE (`widget.js`).
 * In dev, serve from the web app's `public/` (synced via `scripts/sync-widget.js`)
 * so the landing page works without hono-api on :8000.
 * In production, the API hosts the same bundle.
 */
export function getWidgetScriptUrl(): string {
  const publicWidgetUrl = import.meta.env.PUBLIC_WIDGET_URL as
    | string
    | undefined;

  if (publicWidgetUrl) {
    return normalizeUrl(publicWidgetUrl);
  }

  if (import.meta.env.DEV || isDevelopment()) {
    return "/widget.js";
  }

  return `${getApiUrl()}/widget.js`;
}

/**
 * Canonical public origin of the landing site. Used to build absolute URLs
 * for SEO/social meta tags (Open Graph, Twitter Card) — crawlers such as
 * LinkedInBot require absolute URLs and only ever fetch production, so this
 * is intentionally fixed rather than environment-derived.
 */
const SITE_URL_PRODUCTION = "https://delivery-chat-web.vercel.app";

export function getSiteUrl(): string {
  return SITE_URL_PRODUCTION;
}

/**
 * Resolve a site-relative path to an absolute URL against the canonical origin.
 * Tolerates paths with or without a leading slash.
 */
export function getAbsoluteUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalizedPath}`;
}

const DOCS_URL_LOCAL = "http://localhost:3003";
const DOCS_URL_PRODUCTION = "https://delivery-chat-docs.vercel.app/";

export function getDocumentationUrl(): string {
  if (import.meta.env.DEV) {
    return DOCS_URL_LOCAL;
  }

  if (typeof window !== "undefined" && isDevelopment()) {
    return DOCS_URL_LOCAL;
  }

  return DOCS_URL_PRODUCTION;
}
