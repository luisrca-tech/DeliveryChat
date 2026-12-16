import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveDemo } from "../LiveDemo";

const moduleState = vi.hoisted(() => ({ calls: 0, mounts: 0, fail: false }));
vi.mock("../../../features/chat-demo/components/ChatDemoIsland", async () => {
  moduleState.calls++;
  if (moduleState.fail) throw new Error("Unavailable chunk");
  const { useEffect } = await import("react");
  return {
    ChatDemoIsland: ({ apiUrl }: { apiUrl: string }) => {
      useEffect(() => {
        moduleState.mounts++;
      }, []);
      return <button data-demo-focus>{apiUrl}</button>;
    },
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe("LiveDemo activation", () => {
  it("pauses the preview outside the viewport, in hidden tabs, and on user request", () => {
    let intersect: (entries: { isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: typeof intersect) {
          intersect = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    const { container } = render(
      <LiveDemo apiUrl="api" apiKey="key" appId="app" />,
    );
    const preview = container.querySelector("[data-preview-motion]");
    expect(preview?.getAttribute("data-preview-motion")).toBe("paused");
    act(() => intersect([{ isIntersecting: true }]));
    expect(preview?.getAttribute("data-preview-motion")).toBe("running");
    fireEvent.click(
      screen.getByRole("button", { name: "Pause conversation preview" }),
    );
    expect(preview?.getAttribute("data-preview-motion")).toBe("paused");
    fireEvent.click(
      screen.getByRole("button", { name: "Play conversation preview" }),
    );
    expect(preview?.getAttribute("data-preview-motion")).toBe("running");
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    expect(preview?.getAttribute("data-preview-motion")).toBe("paused");
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    expect(preview?.getAttribute("data-preview-motion")).toBe("running");
    act(() => intersect([{ isIntersecting: false }]));
    expect(preview?.getAttribute("data-preview-motion")).toBe("paused");
  });
  it("keeps the visible preview still for reduced motion and responds to preference changes", () => {
    let intersect: (entries: { isIntersecting: boolean }[]) => void = () => {};
    let preferenceChanged: () => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: typeof intersect) {
          intersect = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    const preference = {
      matches: true,
      addEventListener: (_event: string, callback: () => void) => {
        preferenceChanged = callback;
      },
      removeEventListener() {},
    };
    vi.stubGlobal("matchMedia", () => preference);
    const { container } = render(
      <LiveDemo apiUrl="api" apiKey="key" appId="app" />,
    );
    act(() => intersect([{ isIntersecting: true }]));
    const preview = container.querySelector("[data-preview-motion]");
    expect(preview?.getAttribute("data-preview-motion")).toBe("paused");
    expect(
      screen.queryByRole("button", { name: "Pause conversation preview" }),
    ).toBeNull();
    act(() => {
      preference.matches = false;
      preferenceChanged();
    });
    expect(preview?.getAttribute("data-preview-motion")).toBe("running");
    act(() => {
      preference.matches = true;
      preferenceChanged();
    });
    expect(preview?.getAttribute("data-preview-motion")).toBe("paused");
  });
  it("does not load on render; external clicks load once, preserve the mounted demo and focus its control", async () => {
    render(
      <>
        <button data-open-demo>Hero demo</button>
        <LiveDemo apiUrl="https://demo.test" apiKey="key" appId="app" />
      </>,
    );
    expect(moduleState.calls).toBe(0);
    expect(document.querySelector('[data-demo-state="idle"]')).not.toBeNull();
    fireEvent.click(screen.getByText("Hero demo"));
    // Focus is applied in an effect after the demo commits, so wait for it too.
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByText("https://demo.test"),
      ),
    );
    fireEvent.click(screen.getByText("Hero demo"));
    await act(async () => {});
    expect(moduleState.mounts).toBe(1);
    expect(document.querySelector('[data-demo-state="ready"]')).not.toBeNull();
  });
  it("shows loading, exposes a retry after import failure, and activates from its own button", async () => {
    vi.resetModules();
    let attempts = 0;
    vi.doMock("../../../features/chat-demo/components/ChatDemoIsland", () => {
      attempts++;
      if (attempts === 1) throw new Error("Network failure");
      return {
        ChatDemoIsland: () => <button data-demo-focus>New conversation</button>,
      };
    });
    const { LiveDemo: RetryDemo } = await import("../LiveDemo");
    render(<RetryDemo apiUrl="api" apiKey="key" appId="app" />);
    fireEvent.click(screen.getByText("Start live demo"));
    expect(screen.getByRole("status").textContent).toContain("Opening");
    await screen.findByRole("alert");
    vi.resetModules();
    fireEvent.click(screen.getByText("Try again"));
    await screen.findByText("New conversation");
    expect(attempts).toBe(2);
  });

  it("focuses a visible conversation control when the mobile list is hidden and leaves focus alone on scroll", async () => {
    vi.resetModules();
    vi.doMock("../../../features/chat-demo/components/ChatDemoIsland", () => ({
      ChatDemoIsland: () => (
        <>
          <div style={{ display: "none" }}>
            <button data-demo-focus>Hidden new conversation</button>
          </div>
          <button>Back to conversations</button>
        </>
      ),
    }));
    const { LiveDemo: MobileDemo } = await import("../LiveDemo");
    render(
      <>
        <button data-open-demo>Open mobile demo</button>
        <MobileDemo apiUrl="api" apiKey="key" appId="app" />
      </>,
    );
    fireEvent.click(screen.getByText("Open mobile demo"));
    await screen.findByText("Back to conversations");
    screen.getByText("Open mobile demo").focus();
    fireEvent.click(screen.getByText("Open mobile demo"));
    expect(document.activeElement).toBe(
      screen.getByText("Back to conversations"),
    );
    screen.getByText("Open mobile demo").focus();
    fireEvent.scroll(window);
    expect(document.activeElement).toBe(screen.getByText("Open mobile demo"));
  });

  it("consumes an explicit demo request recorded before hydration", async () => {
    vi.resetModules();
    vi.doMock("../../../features/chat-demo/components/ChatDemoIsland", () => ({
      ChatDemoIsland: () => (
        <button data-demo-focus>Remembered conversation</button>
      ),
    }));
    const { LiveDemo: RememberedDemo } = await import("../LiveDemo");
    document.documentElement.dataset.demoRequested = "true";
    render(<RememberedDemo apiUrl="api" apiKey="key" appId="app" />);
    await screen.findByText("Remembered conversation");
    expect(document.documentElement.dataset.demoRequested).toBeUndefined();
  });
});
