import { describe, expect, it } from "vitest";
import { cinematicScenePose } from "../cinematicScenePose";

describe("cinematicScenePose", () => {
  it("clamps the scroll range and exposes the five narrative keyframes", () => {
    expect(cinematicScenePose(-1)).toEqual(cinematicScenePose(0));
    expect(cinematicScenePose(2)).toEqual(cinematicScenePose(1));
    expect(cinematicScenePose(Number.NaN)).toEqual(cinematicScenePose(0));
    expect(
      [0, 0.25, 0.5, 0.75, 1].map((p) => cinematicScenePose(p).signal[0]),
    ).toEqual([0, -3.2, 0, 3.5, 0]);
    expect(
      [0, 0.25, 0.5, 0.75, 1].map((p) => cinematicScenePose(p).target[0]),
    ).toEqual([0, -3.2, 0, 3.5, 0]);
    expect(cinematicScenePose(0).camera).not.toEqual(
      cinematicScenePose(0.5).camera,
    );
  });
  it("is deterministic in both directions and continuous across acts", () => {
    const forward = [0, 0.1, 0.25, 0.4, 0.5, 0.7, 0.75, 0.9, 1].map(
      cinematicScenePose,
    );
    const backward = [1, 0.9, 0.75, 0.7, 0.5, 0.4, 0.25, 0.1, 0]
      .map(cinematicScenePose)
      .reverse();
    expect(forward).toEqual(backward);
    for (const progress of [0.25, 0.5, 0.75]) {
      const before = cinematicScenePose(progress - 0.00001);
      const after = cinematicScenePose(progress + 0.00001);
      for (const key of ["camera", "target", "signal", "rotation"] as const) {
        before[key].forEach((value, index) =>
          expect(Math.abs(value - after[key][index])).toBeLessThan(0.002),
        );
      }
    }
  });
});
