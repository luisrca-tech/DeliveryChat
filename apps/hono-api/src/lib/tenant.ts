import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { organization } from "../db/schema/organization.js";
import { isPlatformHost } from "./tenantUrl.js";

function stripPort(host: string): string {
  const raw = host.split(",")[0]?.trim() ?? "";
  if (!raw) return "";

  if (raw.startsWith("[")) {
    return raw.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1");
  }

  return raw.split(":")[0] ?? "";
}

export function getHostSubdomain(host: string | null): string | null {
  if (!host) return null;
  // A trailing dot (FQDN form) names the same host; drop it so suffix checks hold.
  const hostname = stripPort(host).toLowerCase().replace(/\.$/, "");
  if (!hostname) return null;

  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1"
  ) {
    return null;
  }

  if (hostname.endsWith(".localhost")) {
    return hostname.slice(0, -".localhost".length) || null;
  }

  // A project host on a shared platform (`my-admin.vercel.app`,
  // `my-api.up.railway.app`) never encodes a tenant: anyone can register such
  // a host, so it must not be trusted as a tenant source.
  if (isPlatformHost(hostname)) return null;

  const labels = hostname.split(".").filter(Boolean);
  if (labels.length <= 2) return null;

  const first = labels[0] ?? "";
  if (!first) return null;

  if (first === "api" || first === "api-dev" || first === "www") return null;

  return first;
}

export async function resolveOrganizationBySubdomain(slug: string) {
  const rows = await db
    .select()
    .from(organization)
    .where(eq(organization.slug, slug))
    .limit(1);

  return rows[0] ?? null;
}
