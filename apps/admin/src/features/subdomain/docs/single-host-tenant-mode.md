# Single-host tenant mode

The admin app normally identifies the tenant by its subdomain
(`acme.localhost:3000`, `acme.example.com`). Free hosts such as
`delivery-chat-admin.vercel.app` have no wildcard DNS, so one admin host must
serve every tenant. In **query mode** the tenant travels as `?tenant=<slug>`.

## How the mode is chosen

The rule is shared by the API, the admin and the landing page
(`packages/types/src/tenant-url.ts`, mirrored at runtime in
`apps/hono-api/src/lib/tenantUrl.ts` and guarded by a parity test):

1. A `[tenant]` (or `<tenant>`) template in the configured admin URL always
   means **subdomain mode** (`https://[tenant].example.com`).
2. Otherwise an explicit mode wins: `ADMIN_TENANT_MODE` (API),
   `VITE_TENANT_MODE` (admin), `PUBLIC_ADMIN_TENANT_MODE` (web), each
   `query` or `subdomain`. Forcing `query` on a custom domain requires an
   admin host that does not itself look like a tenant subdomain (an apex such
   as `example.com`): the API still derives a tenant from a host like
   `admin.example.com` and rejects a different `X-Tenant-Slug`.
3. Otherwise a host under `*.vercel.app` / `*.railway.app` means **query mode**
   and any other host keeps the subdomain behavior. Local development
   (`*.localhost`) always uses subdomains.

## Admin behavior in query mode

- On load, `getSubdomain()` reads `?tenant=<slug>`, validates it and stores it
  per tab in `sessionStorage` (`delivery_chat_tenant`), the same scope as the
  bearer token, so switching workspace in one tab never changes another tab.
  The last tenant is also written to `localStorage` only to seed new tabs.
  The host is ignored in query mode.
- Every RPC and Better Auth call keeps sending `X-Tenant-Slug` (resolved per
  request) plus `Authorization: Bearer <token>`.
- The WebSocket connects with `?tenant=<slug>&sessionToken=<token>`, which
  `wsAuth.ts` already accepts, so no cookie is needed.
- With no tenant, the "Find your workspace" form adds `?tenant=` to the current
  URL. The login page shows the current workspace with a **Switch** action that
  clears the stored tenant.

## API behavior

- Tenant resolution order is unchanged: `X-Tenant-Slug` first, then the UI host.
  Hosts on `*.vercel.app` / `*.railway.app` never resolve to a tenant (anyone
  can register such a host, so it is not a trusted tenant source).
- Every admin link (password reset, invitations, Stripe checkout/portal return
  URLs, billing emails) is built from `ADMIN_URL` by `buildAdminUrl()`.
  Checkout and portal use the tenant of the current request.
- When `BETTER_AUTH_URL` is on a platform host, cross-subdomain cookies are off
  and Better Auth cookies are `SameSite=None; Secure; Partitioned`, because the
  admin and the API are different sites. The admin relies on the bearer token,
  so cookies are a fallback only.

## Environment variables

| App   | Variable                   | Example for the free hosts                                                                                                  |
| ----- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| API   | `BETTER_AUTH_URL`          | `https://delivery-chat-api.up.railway.app`                                                                                  |
| API   | `ADMIN_URL`                | `https://delivery-chat-admin.vercel.app` (default when unset in deployed envs)                                              |
| API   | `ADMIN_TENANT_MODE`        | unset (`query` only to force it on a custom domain)                                                                         |
| API   | `ALLOWED_ORIGINS`          | `["https://delivery-chat-admin.vercel.app","https://delivery-chat-web.vercel.app","https://delivery-chat-docs.vercel.app"]` |
| API   | `EMAIL_FROM`               | sender on a domain verified in Resend (default `onboarding@resend.dev`, which only delivers to the Resend account owner)    |
| Admin | `VITE_API_URL`             | `https://delivery-chat-api.up.railway.app`                                                                                  |
| Admin | `VITE_TENANT_MODE`         | unset (auto on `*.vercel.app`)                                                                                              |
| Admin | `VITE_DOCS_URL`            | unset (defaults to `https://delivery-chat-docs.vercel.app/`)                                                                |
| Web   | `PUBLIC_API_URL`           | `https://delivery-chat-api.up.railway.app`                                                                                  |
| Web   | `PUBLIC_ADMIN_URL`         | `https://delivery-chat-admin.vercel.app`                                                                                    |
| Web   | `PUBLIC_ADMIN_TENANT_MODE` | unset                                                                                                                       |

In development and test the API defaults `ADMIN_URL` to
`http://[tenant].localhost:3000`. `ADMIN_URL` is validated at startup (http(s)
URL, optionally with a `[tenant]` template). Tenant slugs are limited to 63
characters (one DNS label).

## Decisions

- The tenant lives in `sessionStorage` like the bearer token; `localStorage`
  only seeds a new tab so it opens on the last workspace used.
- Query-mode fallback is limited to query mode: on custom domains a missing
  subdomain still shows the workspace form, as before.
- Admin URLs are no longer derived from the request `Origin`/`Referer`: a
  configured `ADMIN_URL` cannot be steered by request headers.
- Rejected: Vercel wildcard domains (unavailable on `vercel.app`) and the
  `tenant---project.vercel.app` alias (returns 404 without a custom domain);
  its parsing was removed.
