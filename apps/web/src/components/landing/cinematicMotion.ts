import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function cinematicState(value: number) {
  const progress = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  return { progress, chapter: Math.round(progress * 4) };
}

export function initializeCinema(track: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger);
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const chapters = Array.from(
    track.querySelectorAll<HTMLElement>(".cinema-chapter"),
  );
  const buttons = Array.from(
    track.querySelectorAll<HTMLAnchorElement>(".cinema-nav a"),
  );
  let context: gsap.Context | undefined;
  let trigger: ScrollTrigger | undefined;
  const publish = (value: number) => {
    const { progress, chapter } = cinematicState(value);
    track.dataset.progress = String(progress);
    track.dataset.chapter = String(chapter);
    track.style.setProperty("--cinema-progress", String(progress));
    chapters.forEach((element, index) => {
      if (index !== chapter && element.contains(document.activeElement))
        buttons[chapter]?.focus({ preventScroll: true });
      element.inert = index !== chapter;
      element.setAttribute("aria-hidden", String(index !== chapter));
    });
    buttons.forEach((button, index) => {
      if (index === chapter) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    window.dispatchEvent(
      new CustomEvent("cinema:progress", { detail: { progress } }),
    );
  };
  const reset = () => {
    context?.revert();
    context = undefined;
    trigger = undefined;
    delete track.dataset.enhanced;
    chapters.forEach((chapter) => {
      chapter.inert = false;
      chapter.removeAttribute("aria-hidden");
    });
  };
  const configure = () => {
    reset();
    if (preference.matches) return;
    context = gsap.context(() => {
      track.dataset.enhanced = "true";
      const timeline = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: function () {
          publish(this.progress());
        },
      });
      chapters.forEach((chapter, index) => {
        if (index > 0)
          timeline.fromTo(
            chapter,
            { yPercent: 75, xPercent: -12, autoAlpha: 0, scale: 0.88 },
            {
              yPercent: 0,
              xPercent: 0,
              autoAlpha: 1,
              scale: 1,
              duration: 0.065,
            },
            index * 0.25 - 0.125,
          );
        if (index < 4)
          timeline.to(
            chapter,
            {
              yPercent: -65,
              xPercent: -8,
              autoAlpha: 0,
              scale: 1.08,
              duration: 0.045,
            },
            index * 0.25 + 0.08,
          );
      });
      timeline
        .fromTo(
          ".cinema-world",
          { rotate: -7, xPercent: 0, scale: 0.92 },
          { rotate: 5, xPercent: -3, scale: 1.13, duration: 0.5 },
          0,
        )
        .to(
          ".cinema-world",
          { rotate: 0, xPercent: 0, scale: 1, duration: 0.5 },
          0.5,
        )
        .to(".cinema-signal", { y: -90, x: -90, rotate: -8, duration: 0.5 }, 0)
        .to(".cinema-signal", { y: 10, x: -30, rotate: 3, duration: 0.5 }, 0.5);
      trigger = ScrollTrigger.create({
        trigger: track,
        start: () => `top ${window.innerWidth < 768 ? 72 : 88}px`,
        end: "bottom bottom",
        animation: timeline,
        scrub: 0.65,
        invalidateOnRefresh: true,
        onRefresh: () => publish(timeline.progress()),
      });
      publish(trigger.progress);
    }, track);
    ScrollTrigger.refresh();
  };
  const navigate = (event: MouseEvent) => {
    const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>(
      ".cinema-nav a",
    );
    if (!anchor || !trigger) return;
    event.preventDefault();
    const index = buttons.indexOf(anchor);
    window.scrollTo({
      top: trigger.start + ((trigger.end - trigger.start) * index) / 4,
      behavior: "smooth",
    });
  };
  configure();
  preference.addEventListener("change", configure);
  track.addEventListener("click", navigate);
  return () => {
    reset();
    preference.removeEventListener("change", configure);
    track.removeEventListener("click", navigate);
  };
}
