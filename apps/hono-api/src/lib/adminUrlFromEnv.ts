import { env } from "../env.js";
import { buildAdminUrlFor } from "./adminUrl.js";

/** Absolute admin URL for `tenant` and `path`, using the process env. */
export function buildAdminUrl(tenant: string, path = "/"): string {
  return buildAdminUrlFor(env, tenant, path);
}
