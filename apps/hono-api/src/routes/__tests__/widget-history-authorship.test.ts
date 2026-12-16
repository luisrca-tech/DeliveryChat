import { describe, it, expect, vi } from "vitest";
import { Hono } from "hono";

const VALID_APP_ID = "550e8400-e29b-41d4-a716-446655440000";

const select = vi.fn();
vi.mock("../../db/index.js", () => ({ db: { select } }));
vi.mock("../../db/schema/messages.js", () => ({
  messages: { authorType: "author_type" },
}));
vi.mock("../../db/schema/users.js", () => ({ user: {} }));
vi.mock("../../db/schema/conversations.js", () => ({ conversations: {} }));
vi.mock("../../db/schema/applications.js", () => ({ applications: {} }));
vi.mock("../../db/schema/organization.js", () => ({ organization: {} }));
vi.mock("../../lib/security/wsToken.js", () => ({
  signWsToken: vi.fn(),
}));
vi.mock("../../env.js", () => ({ env: {} }));

const mockGetApplicationSettings = vi.fn();
vi.mock("../../features/applications/application.service.js", () => ({
  getApplicationSettings: mockGetApplicationSettings,
}));

const mockResolveInitialHandledBy = vi.fn();
vi.mock("../../features/ai-turn/resolveInitialHandledBy.js", () => ({
  resolveInitialHandledBy: mockResolveInitialHandledBy,
}));

vi.mock("../../features/chat/chat.service.js", () => ({
  createConversation: vi.fn(),
  listConversationsForVisitor: vi.fn(),
  getUnreadCountForVisitor: vi.fn(),
  markAsRead: vi.fn(),
  isParticipant: vi.fn(),
}));
vi.mock("../conversations/escalation.js", () => ({
  escalateIfAiHandled: vi.fn(),
}));
vi.mock("../../features/chat/error-mapper.js", () => ({
  mapServiceErrorToResponse: vi.fn(() => null),
}));
vi.mock("../../features/chat/visitor.service.js", () => ({
  resolveOrCreateVisitor: vi.fn(),
}));
vi.mock("../../lib/middleware/widgetAuth.js", () => ({
  requireWidgetAuth: () => async (_c: unknown, next: () => Promise<void>) =>
    next(),
  getWidgetAuth: () => ({ application: { id: VALID_APP_ID } }),
}));
vi.mock("../../lib/middleware/visitorRateLimit.js", () => ({
  createVisitorRateLimitMiddleware:
    () => async (_c: unknown, next: () => Promise<void>) =>
      next(),
}));
vi.mock("../../lib/middleware/visitorRateLimitInstance.js", () => ({
  sharedVisitorRateLimiter: { check: () => ({ allowed: true }) },
}));
vi.mock("../../features/identity/identify.route.js", () => ({
  identifyRoute: new Hono(),
}));

const { widgetRoute } = await import("../widget.js");

const app = new Hono().route("/widget", widgetRoute);

describe("widget history authorship", () => {
  it("selects and returns explicit AI authorship with a null sender", async () => {
    const record = {
      id: "message-1",
      senderId: null,
      authorType: "ai",
      content: "Hello",
    };
    const conversationQuery: Record<string, unknown> = {};
    for (const method of ["from", "where"])
      conversationQuery[method] = vi.fn(() => conversationQuery);
    conversationQuery.limit = vi.fn().mockResolvedValue([{ id: "conv-1" }]);
    const historyQuery: Record<string, unknown> = {};
    for (const method of ["from", "leftJoin", "where", "orderBy", "limit"])
      historyQuery[method] = vi.fn(() => historyQuery);
    historyQuery.offset = vi.fn().mockResolvedValue([record]);
    select
      .mockReturnValueOnce(conversationQuery)
      .mockReturnValueOnce(historyQuery);
    const response = await app.request("/widget/conversations/conv-1/messages");
    expect(response.status).toBe(200);
    expect(select.mock.calls[1]?.[0]).toHaveProperty(
      "authorType",
      "author_type",
    );
    expect(
      ((await response.json()) as { messages: unknown[] }).messages[0],
    ).toMatchObject({ senderId: null, authorType: "ai" });
  });
});
