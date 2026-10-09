import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StoryStage } from "../StoryStage";

const sceneRender = vi.hoisted(() => vi.fn());
vi.mock("../ConversationScene", () => ({
  default: (props: { active: boolean }) => {
    sceneRender(props);
    return <div data-testid="webgl-scene" />;
  },
}));
let reduced = false;
let intersect: IntersectionObserverCallback;
let mediaChange: (event: { matches: boolean }) => void;

beforeEach(() => {
  reduced = false;
  sceneRender.mockClear();
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    matches: reduced,
    addEventListener: (_event: string, listener: typeof mediaChange) => { mediaChange = listener; },
    removeEventListener: vi.fn(),
  })));
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) { intersect = callback; }
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    getExtension: () => null,
  } as unknown as WebGLRenderingContext);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const enter = (isIntersecting = true) => act(() => intersect([
  { isIntersecting } as IntersectionObserverEntry,
], {} as IntersectionObserver));

describe("StoryStage progressive enhancement", () => {
  it("keeps the static illustration and does not load 3D before entering view", () => {
    const { container } = render(<StoryStage />);
    expect(container.querySelector(".story-fallback")).not.toBeNull();
    expect(sceneRender).not.toHaveBeenCalled();
  });
  it("loads the scene near the viewport and suspends it when out of view", async () => {
    render(<StoryStage />);
    enter();
    await waitFor(() => expect(sceneRender).toHaveBeenCalledWith(expect.objectContaining({ active: true })));
    enter(false);
    await waitFor(() => expect(sceneRender).toHaveBeenLastCalledWith(expect.objectContaining({ active: false })));
  });
  it("never starts WebGL for reduced motion and responds to preference changes", async () => {
    reduced = true;
    const { container } = render(<StoryStage />);
    enter();
    expect(sceneRender).not.toHaveBeenCalled();
    expect(container.querySelector(".story-fallback")).not.toBeNull();
    act(() => mediaChange({ matches: false }));
    await waitFor(() => expect(sceneRender).toHaveBeenCalled());
    act(() => mediaChange({ matches: true }));
    expect(container.querySelector('[data-testid="webgl-scene"]')).toBeNull();
  });
  it("keeps the static illustration when WebGL is unavailable", async () => {
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    const { container } = render(<StoryStage />);
    enter();
    await waitFor(() => expect(container.querySelector('[data-scene-state="fallback"]')).not.toBeNull());
    expect(sceneRender).not.toHaveBeenCalled();
  });
  it("replaces a lost WebGL context with the static illustration", async () => {
    const { container } = render(<StoryStage />);
    enter();
    await waitFor(() => expect(sceneRender).toHaveBeenCalled());
    const props = sceneRender.mock.lastCall?.[0];
    act(() => props.onFailure());
    expect(container.querySelector('[data-testid="webgl-scene"]')).toBeNull();
    expect(container.querySelector(".story-fallback")).not.toBeNull();
  });
});
