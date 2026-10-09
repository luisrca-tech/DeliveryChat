import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  add: vi.fn(),
  revert: vi.fn(),
  timeline: vi.fn(),
  fromTo: vi.fn(),
}));
vi.mock("gsap", () => ({
  gsap: {
    registerPlugin: vi.fn(),
    matchMedia: () => mocks,
    timeline: mocks.timeline,
    fromTo: mocks.fromTo,
  },
}));
vi.mock("gsap/ScrollTrigger", () => ({ ScrollTrigger: {} }));
import { mountProductMotion } from "../productMotion";

describe("product motion accessibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const timeline = { fromTo: vi.fn(), to: vi.fn() };
    timeline.fromTo.mockReturnValue(timeline);
    timeline.to.mockReturnValue(timeline);
    mocks.timeline.mockReturnValue(timeline);
  });
  it("only enhances scenes for visitors allowing motion and reverts on disposal", () => {
    document.body.innerHTML =
      '<section id="features"><a href="#demo">Demo</a></section><section id="how-it-works"><a href="/docs">Guide</a></section>';
    const cleanup = mountProductMotion();
    expect(mocks.add).toHaveBeenCalledWith(
      {
        motion: "(prefers-reduced-motion: no-preference)",
        compact: "(max-width: 800px), (max-height: 899px)",
        desktop: "(min-width: 801px) and (min-height: 900px)",
      },
      expect.any(Function),
    );
    expect(mocks.timeline).not.toHaveBeenCalled();
    expect(document.querySelector("[inert], [aria-hidden='true']")).toBeNull();
    expect(document.querySelectorAll("a")).toHaveLength(2);
    cleanup();
    expect(mocks.revert).toHaveBeenCalledOnce();
  });
  it("leaves the completed scene static when reduced motion is active", () => {
    mountProductMotion();
    mocks.add.mock.calls[0][1]({
      conditions: { motion: false, compact: true, desktop: false },
    });
    expect(mocks.timeline).not.toHaveBeenCalled();
    expect(mocks.fromTo).not.toHaveBeenCalled();
  });
  it.each([false, true])(
    "keeps the assembly within the visible scene on compact=%s screens",
    (compact) => {
      document.body.innerHTML =
        '<section class="integration-section"><div class="integration-visual"></div><ol class="integration-steps"><li></li><li></li><li></li></ol></section>';
      const cleanup = mountProductMotion();
      mocks.add.mock.calls[0][1]({
        conditions: { motion: true, compact, desktop: !compact },
      });
      const trigger = mocks.timeline.mock.calls.at(-1)![0].scrollTrigger;
      expect(trigger.trigger).toBe(
        compact
          ? ".integration-visual"
          : document.querySelector(".integration-section"),
      );
      expect(trigger.end).toBe(compact ? "bottom 30%" : "bottom bottom");
      expect(mocks.fromTo).toHaveBeenCalledTimes(3);
      cleanup();
    },
  );
});
