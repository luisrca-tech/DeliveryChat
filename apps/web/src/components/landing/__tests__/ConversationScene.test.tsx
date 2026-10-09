import { act, cleanup, render } from "@testing-library/react";
import { Children, isValidElement } from "react";
import { PerformanceMonitor } from "@react-three/drei";
import { afterEach, describe, expect, it, vi } from "vitest";

const canvasProps = vi.hoisted(() => vi.fn());
vi.mock("@react-three/fiber", () => ({
  Canvas: (props: unknown) => {
    canvasProps(props);
    return null;
  },
  useFrame: vi.fn(),
  useThree: vi.fn(),
}));
vi.mock("@react-three/drei", () => ({
  RoundedBox: vi.fn(),
  Line: vi.fn(),
  PerformanceMonitor: vi.fn(),
}));
import ConversationScene from "../ConversationScene";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("ConversationScene rendering", () => {
  it("measures layout dimensions without reallocating the drawing buffer during scroll transforms", () => {
    render(<ConversationScene active onFailure={vi.fn()} />);
    expect(canvasProps.mock.lastCall?.[0].resize).toMatchObject({
      scroll: false,
      offsetSize: true,
    });
  });
  it("reduces resolution under sustained pressure without removing the scene and stops monitoring offscreen", () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const { rerender } = render(
      <ConversationScene active onFailure={vi.fn()} />,
    );
    const latest = () => canvasProps.mock.lastCall?.[0];
    const monitor = () =>
      Children.toArray(latest().children).find(
        (child) => isValidElement(child) && child.type === PerformanceMonitor,
      );
    expect(monitor()).toBeDefined();
    expect(latest().dpr).toBe(1.5);
    for (let index = 0; index < 4; index++) {
      const element = monitor();
      if (!isValidElement<{ onDecline: () => void }>(element))
        throw new Error("Missing performance monitor");
      act(() => element.props.onDecline());
    }
    expect(latest().dpr).toBe(0.75);
    expect(latest().frameloop).toBe("demand");
    rerender(<ConversationScene active={false} onFailure={vi.fn()} />);
    expect(monitor()).toBeUndefined();
    expect(latest().dpr).toBe(0.75);
  });
});
