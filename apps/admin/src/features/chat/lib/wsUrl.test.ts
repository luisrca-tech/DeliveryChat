import { describe, expect, it } from "vitest";
import { buildAdminWsUrl } from "./wsUrl";

describe("buildAdminWsUrl", () => {
  it("uses wss and carries tenant and session token for the railway API", () => {
    expect(
      buildAdminWsUrl(
        "https://delivery-chat-api.up.railway.app",
        "acme",
        "tok/en+1",
      ),
    ).toBe(
      "wss://delivery-chat-api.up.railway.app/api/v1/ws?tenant=acme&sessionToken=tok%2Fen%2B1",
    );
  });

  it("uses ws for a local http API", () => {
    expect(buildAdminWsUrl("http://localhost:8000", "acme", "t")).toBe(
      "ws://localhost:8000/api/v1/ws?tenant=acme&sessionToken=t",
    );
  });
});
