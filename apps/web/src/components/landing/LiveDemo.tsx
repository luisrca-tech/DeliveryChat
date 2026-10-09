import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";

import "./liveDemo.css";

export interface LiveDemoProps {
  apiUrl: string;
  apiKey: string;
  appId: string;
}

function ConversationPreview() {
  const preview = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReduced(preference?.matches ?? false);
    const updateVisibility = () => setHidden(document.hidden);
    updatePreference();
    updateVisibility();
    preference?.addEventListener("change", updatePreference);
    document.addEventListener("visibilitychange", updateVisibility);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([entry]) => setVisible(entry.isIntersecting),
            { threshold: 0.15 },
          );
    if (preview.current) observer?.observe(preview.current);
    return () => {
      observer?.disconnect();
      preference?.removeEventListener("change", updatePreference);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);
  return (
    <div
      className="demo-preview"
      ref={preview}
      data-preview-motion={
        visible && !hidden && !reduced && !paused ? "running" : "paused"
      }
    >
      <div className="demo-preview-topline">
        <span>
          <i /> Illustrative preview · One connected conversation
        </span>
        {!reduced && (
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-label={
              paused
                ? "Play conversation preview"
                : "Pause conversation preview"
            }
            aria-pressed={paused}
          >
            {paused ? "Play" : "Pause"}
            <span aria-hidden="true"> {paused ? "▷" : "Ⅱ"}</span>
          </button>
        )}
      </div>
      <div className="demo-preview-scene" aria-hidden="true">
        <div className="demo-preview-card demo-preview-visitor">
          <div className="demo-preview-card-header">
            <span className="demo-preview-avatar">J</span>
            <div>
              <strong>Your website</strong>
              <span>A visitor drops in</span>
            </div>
            <i />
          </div>
          <div className="demo-preview-chat">
            <span className="demo-preview-label">TODAY, 10:24</span>
            <p className="demo-preview-message demo-preview-question">
              Hi! Can you help me get started?
            </p>
            <p className="demo-preview-message demo-preview-answer">
              Of course. You're in the right place.
            </p>
            <div className="demo-preview-typing">
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="demo-preview-input">
            Start with a hello<span>↗</span>
          </div>
        </div>
        <div className="demo-preview-signal">
          <span className="demo-preview-signal-line" />
          <span className="demo-preview-signal-node">✳</span>
          <span className="demo-preview-signal-line" />
          <span className="demo-preview-signal-label">CONNECTED</span>
        </div>
        <div className="demo-preview-card demo-preview-operator">
          <div className="demo-preview-card-header">
            <span className="demo-preview-avatar">D</span>
            <div>
              <strong>Your team</strong>
              <span>One shared conversation</span>
            </div>
            <i />
          </div>
          <div className="demo-preview-inbox">
            <span className="demo-preview-label">INBOX / 01</span>
            <div className="demo-preview-contact">
              <span className="demo-preview-avatar">J</span>
              <div>
                <strong>Jamie</strong>
                <span>Hi! Can you help me get started?</span>
              </div>
              <i>1</i>
            </div>
            <p className="demo-preview-reply">
              A question arrives.
              <br />
              <strong>A connection begins.</strong>
            </p>
            <span className="demo-preview-assigned">
              <i /> Ready when you are
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LiveDemo(props: LiveDemoProps) {
  const [Demo, setDemo] = useState<ComponentType<LiveDemoProps> | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">(
    "idle",
  );
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const mounted = useRef(true);
  const focusRequested = useRef(false);
  const focusControl = useCallback(() => {
    const controls = root.current?.querySelectorAll<HTMLElement>(
      "[data-demo-focus], button:not(:disabled), input:not(:disabled), [contenteditable='true']",
    );
    const visibleControl = Array.from(controls ?? []).find((control) => {
      for (
        let ancestor: HTMLElement | null = control;
        ancestor;
        ancestor = ancestor.parentElement
      ) {
        const style = window.getComputedStyle(ancestor);
        if (
          ancestor.hidden ||
          ancestor.hasAttribute("inert") ||
          style.display === "none" ||
          style.visibility === "hidden"
        )
          return false;
      }
      return true;
    });
    visibleControl?.focus();
  }, []);
  const activate = useCallback(async () => {
    focusRequested.current = true;
    if (Demo) {
      focusControl();
      return;
    }
    if (pending.current) return;
    pending.current = true;
    setState("loading");
    try {
      const { ChatDemoIsland } = await import(
        "../../features/chat-demo/components/ChatDemoIsland"
      );
      if (mounted.current) {
        setDemo(() => ChatDemoIsland);
        setState("ready");
      }
    } catch {
      if (mounted.current) setState("error");
    } finally {
      pending.current = false;
    }
  }, [Demo, focusControl]);
  useEffect(() => {
    mounted.current = true;
    const onClick = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-open-demo]")
      ) {
        delete document.documentElement.dataset.demoRequested;
        void activate();
      }
    };
    document.addEventListener("click", onClick);
    if (document.documentElement.dataset.demoRequested === "true") {
      delete document.documentElement.dataset.demoRequested;
      void activate();
    }
    return () => {
      mounted.current = false;
      document.removeEventListener("click", onClick);
    };
  }, [activate]);
  useEffect(() => {
    if (Demo && focusRequested.current) {
      focusRequested.current = false;
      focusControl();
    }
  }, [Demo, focusControl]);
  return (
    <div
      id="live-demo"
      className="live-demo-shell"
      data-demo-state={state}
      ref={root}
    >
      <noscript>
        <p>
          The live chat requires JavaScript.{" "}
          <a href="/register">Create an account</a> to explore DeliveryChat.
        </p>
      </noscript>
      {Demo ? (
        <div className="demo-live-content">
          <Demo {...props} />
        </div>
      ) : (
        <div className="live-demo-activation demo-cinematic-activation">
          <ConversationPreview />
          <p>Try a real conversation.</p>
          <p>Your demo connects only when you choose to start.</p>
          {state === "loading" ? (
            <p role="status">Opening the live demo…</p>
          ) : (
            <>
              {state === "error" && (
                <p role="alert">The demo could not load. Please try again.</p>
              )}
              <button type="button" data-open-demo>
                {state === "error" ? "Try again" : "Start live demo"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
