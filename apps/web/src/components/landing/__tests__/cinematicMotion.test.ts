import { describe, expect, it } from "vitest";
import { cinematicState } from "../cinematicMotion";

describe("cinematicState", () => {
  it("clamps the timeline and maps five reversible acts", () => {
    expect(cinematicState(-1)).toEqual({ progress: 0, chapter: 0 });
    expect(cinematicState(0.25)).toEqual({ progress: 0.25, chapter: 1 });
    expect(cinematicState(0.5)).toEqual({ progress: 0.5, chapter: 2 });
    expect(cinematicState(0.75)).toEqual({ progress: 0.75, chapter: 3 });
    expect(cinematicState(2)).toEqual({ progress: 1, chapter: 4 });
    expect(cinematicState(0.24).chapter).toBe(1);
    expect(cinematicState(0.1).chapter).toBe(0);
  });
  it("handles invalid progress without hiding the first act", () => {
    expect(cinematicState(Number.NaN)).toEqual({ progress: 0, chapter: 0 });
  });
});

import { vi } from "vitest";
import { initializeCinema } from "../cinematicMotion";

describe("initializeCinema accessibility", () => {
  it("leaves every chapter reachable when reduced motion is requested and cleans listeners", () => {
    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener,
      removeEventListener,
    }));
    document.body.innerHTML =
      '<section class="cinema-track"><article class="cinema-chapter"><a href="#demo">Demo</a></article><article class="cinema-chapter">Team</article><nav class="cinema-nav"><a href="#team">Team</a></nav></section>';
    const track = document.querySelector<HTMLElement>(".cinema-track")!;
    const dispose = initializeCinema(track);
    expect(track.dataset.enhanced).toBeUndefined();
    for (const chapter of track.querySelectorAll<HTMLElement>(
      ".cinema-chapter",
    )) {
      expect(chapter.inert).toBe(false);
      expect(chapter.hasAttribute("aria-hidden")).toBe(false);
    }
    expect(addEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function),
    );
    dispose();
    expect(removeEventListener).toHaveBeenCalledWith(
      "change",
      addEventListener.mock.calls.at(-1)![1],
    );
    vi.unstubAllGlobals();
  });
});
