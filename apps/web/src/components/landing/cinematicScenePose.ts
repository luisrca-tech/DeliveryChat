type Point = [number, number, number];
export interface CinematicPose {
  camera: Point;
  target: Point;
  signal: Point;
  rotation: Point;
}
const keyframes: CinematicPose[] = [
  {
    camera: [1.2, 3, 12],
    target: [0, 0.1, 0],
    signal: [0, 1.5, 1],
    rotation: [0.1, -0.12, -0.03],
  },
  {
    camera: [-3.2, 1.3, 6.8],
    target: [-3.2, 0.1, 0],
    signal: [-3.2, 2.8, 0.5],
    rotation: [0.03, -0.08, -0.03],
  },
  {
    camera: [2.4, 2.2, 7.8],
    target: [0, 0.1, 0],
    signal: [0, 0.15, 1.25],
    rotation: [0.08, 0.35, 0.02],
  },
  {
    camera: [4.6, 1.1, 7.2],
    target: [3.5, 0.15, 0],
    signal: [3.5, 2.8, 0.55],
    rotation: [-0.03, -0.12, -0.02],
  },
  {
    camera: [1.2, 4.2, 12.5],
    target: [0, 0, 0],
    signal: [0, 1.5, 1],
    rotation: [0.16, 0.55, 0.05],
  },
];
export function cinematicScenePose(progress: number): CinematicPose {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const segment = Math.min(3, Math.floor(p * 4));
  const local = p * 4 - segment;
  const eased = local * local * (3 - 2 * local);
  const interpolate = (key: keyof CinematicPose): Point =>
    keyframes[segment][key].map(
      (value, index) =>
        value + (keyframes[segment + 1][key][index] - value) * eased,
    ) as Point;
  return {
    camera: interpolate("camera"),
    target: interpolate("target"),
    signal: interpolate("signal"),
    rotation: interpolate("rotation"),
  };
}
