import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import type { ConversationSceneProps } from "./ConversationScene";

export function StoryStage() {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [failed, setFailed] = useState(false);
  const [Scene, setScene] = useState<ComponentType<ConversationSceneProps> | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(preference.matches);
    const change = (event: MediaQueryListEvent) => setReduced(event.matches);
    preference.addEventListener("change", change);
    const visibility = () => setHidden(document.visibilityState === "hidden");
    visibility();
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "160px" });
    if (host.current) observer.observe(host.current);
    return () => {
      preference.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!visible || reduced || failed || Scene) return;
    let cancelled = false;
    const probe = document.createElement("canvas");
    try {
      const context = probe.getContext("webgl2") || probe.getContext("webgl");
      if (!context) { setFailed(true); return; }
      context.getExtension("WEBGL_lose_context")?.loseContext();
    } catch { setFailed(true); return; }
    import("./ConversationScene")
      .then((module) => { if (!cancelled) setScene(() => module.default); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [visible, reduced, failed, Scene]);

  const onFailure = useCallback(() => setFailed(true), []);
  const enhanced = Scene && !reduced && !failed;
  return (
    <div ref={host} className="story-art" aria-hidden="true" data-scene-state={failed ? "fallback" : enhanced ? "ready" : "static"}>
      {enhanced ? <Scene active={visible && !hidden} onFailure={onFailure} /> : (
        <div className="story-fallback">
          <div className="flow-orbit" />
          {["visitor", "assistant", "team"].map((role, index) => (
            <div className={`flow-card flow-card-${role}`} key={role}>
              <span className="flow-avatar">{index === 1 ? "✦" : index === 0 ? "V" : "T"}</span>
              <span className="flow-line" /><span className="flow-line flow-line-short" />
              <span className="flow-message" /><span className="flow-message flow-message-short" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
