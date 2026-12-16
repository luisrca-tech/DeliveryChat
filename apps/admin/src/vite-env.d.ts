/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FAVICON_HREF: string;
  /** "query" forces single-host tenant mode (?tenant=<slug>); see subdomain.ts. */
  readonly VITE_TENANT_MODE?: "query" | "subdomain";
  readonly VITE_DOCS_URL?: string;
}
