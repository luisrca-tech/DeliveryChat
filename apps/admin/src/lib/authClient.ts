import { createAuthClient } from "better-auth/react";
import { organizationClient, emailOTPClient } from "better-auth/client/plugins";
import { getBearerToken, setBearerToken } from "./bearerToken.js";
import { getSubdomain } from "./subdomain.js";
import { getApiUrl } from "./urls.js";
import type { admin, operator, super_admin } from "hono-api/lib/permissions";

// Type-only mirror of the server's organization roles so client calls such as
// inviteMember accept "operator" and "super_admin". The role objects are not
// bundled; permission checks are enforced by the server.
type OrganizationClientRoles = {
  roles: {
    super_admin: typeof super_admin;
    admin: typeof admin;
    operator: typeof operator;
  };
};

export const authClient = createAuthClient({
  baseURL: getApiUrl(),
  fetchOptions: {
    auth: {
      type: "Bearer",
      token: () => getBearerToken() || "",
    },
    // Resolved per request: on the single admin host the tenant comes from
    // ?tenant / localStorage and can change after this module loads.
    onRequest: (ctx) => {
      const tenant = typeof window !== "undefined" ? getSubdomain() : null;
      if (tenant && !ctx.headers.has("X-Tenant-Slug")) {
        ctx.headers.set("X-Tenant-Slug", tenant);
      }
      return ctx;
    },
    onSuccess: (ctx: { response: Response }) => {
      const authToken = ctx.response.headers.get("set-auth-token");
      if (authToken) {
        setBearerToken(authToken);
      }
    },
  },
  plugins: [organizationClient<OrganizationClientRoles>(), emailOTPClient()],
});
