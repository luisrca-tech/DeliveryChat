/**
 * Admin WebSocket URL. The tenant and the bearer session token travel as query
 * params because browsers cannot set headers on WebSocket requests and the
 * API host is a different site from the admin (no shared cookie).
 */
export function buildAdminWsUrl(
  apiUrl: string,
  tenant: string,
  sessionToken: string,
): string {
  const wsProtocol = apiUrl.startsWith("https") ? "wss" : "ws";
  const wsHost = apiUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
  const params = new URLSearchParams({ tenant, sessionToken });
  return `${wsProtocol}://${wsHost}/api/v1/ws?${params.toString()}`;
}
