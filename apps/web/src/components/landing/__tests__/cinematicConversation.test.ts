import { describe, expect, it } from "vitest";
import { cinematicConversation } from "../cinematicConversation";

describe("cinematicConversation", () => {
  it("reveals the same illustrative history through visitor, AI and team acts", () => {
    expect(cinematicConversation(0).messages).toHaveLength(0);
    expect(
      cinematicConversation(0.25).messages.map((message) => message.sender),
    ).toEqual(["visitor"]);
    expect(
      cinematicConversation(0.5).messages.map((message) => message.sender),
    ).toEqual(["visitor", "assistant"]);
    expect(
      cinematicConversation(0.75).messages.map((message) => message.sender),
    ).toEqual(["visitor", "assistant", "visitor", "operator"]);
    expect(cinematicConversation(1).messages).toEqual(
      cinematicConversation(0.75).messages,
    );
    expect(cinematicConversation(0.5).messages[1].label).toBe("AI assistant");
  });
  it("exposes typing before each reply and rewinds without retaining future messages", () => {
    expect(cinematicConversation(0.2).typing).toBe("visitor");
    expect(cinematicConversation(0.4).typing).toBe("assistant");
    expect(cinematicConversation(0.62).typing).toBe("visitor");
    expect(cinematicConversation(0.72).typing).toBe("operator");
    expect(cinematicConversation(0.75).typing).toBeNull();
    const forward = [0, 0.2, 0.25, 0.4, 0.5, 0.62, 0.72, 0.75, 1].map(
      cinematicConversation,
    );
    expect(
      [1, 0.75, 0.72, 0.62, 0.5, 0.4, 0.25, 0.2, 0]
        .map(cinematicConversation)
        .reverse(),
    ).toEqual(forward);
    expect(cinematicConversation(-1)).toEqual(cinematicConversation(0));
    expect(cinematicConversation(Number.NaN)).toEqual(cinematicConversation(0));
    expect(cinematicConversation(2)).toEqual(cinematicConversation(1));
  });
});
