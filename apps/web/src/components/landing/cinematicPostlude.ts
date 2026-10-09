import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { mountProductMotion } from "./productMotion";

gsap.registerPlugin(ScrollTrigger);

/** Carry the film's movement into the usable product without moving its controls. */
export function mountCinematicPostlude() {
  const disposeProduct = mountProductMotion();
  const media = gsap.matchMedia();
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const demo = document.querySelector(".demo-section");
    if (demo) {
      gsap.fromTo(
        ".demo-portal-line",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: demo,
            start: "top bottom",
            end: "top 35%",
            scrub: true,
          },
        },
      );
      gsap.fromTo(
        ".demo-heading",
        { y: 70 },
        {
          y: 0,
          ease: "none",
          scrollTrigger: {
            trigger: demo,
            start: "top bottom",
            end: "top 25%",
            scrub: true,
          },
        },
      );
    }
    const closing = document.querySelector(".closing-section");
    if (closing) {
      const scene = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: {
          trigger: closing,
          start: "top 85%",
          end: "top 5%",
          scrub: 0.8,
        },
      });
      scene
        .fromTo(
          ".closing-orbits",
          { rotation: -45, scale: 0.75 },
          { rotation: 15, scale: 1, duration: 1.5 },
          0,
        )
        .fromTo(
          ".closing-aura",
          { opacity: 0, scale: 0.5 },
          { opacity: 1, scale: 1, duration: 1.2 },
          0,
        )
        .fromTo(
          ".closing-node",
          { scale: 0 },
          { scale: 1, stagger: 0.12, duration: 0.4 },
          0,
        )
        .fromTo(
          ".closing-wire",
          { strokeDasharray: 1, strokeDashoffset: 1 },
          { strokeDashoffset: 0, stagger: 0.12, duration: 0.7, ease: "none" },
          0.15,
        )
        .fromTo(
          ".closing-ray",
          { y: -65, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.06, duration: 0.6 },
          0.4,
        )
        .fromTo(".closing-core", { scale: 0 }, { scale: 1, duration: 0.4 }, 0.7)
        .fromTo(
          ".closing-line > span",
          { yPercent: 115 },
          { yPercent: 0, stagger: 0.15, duration: 0.7 },
          0.25,
        )
        .fromTo(
          ".closing-signature > span",
          { scaleX: 0 },
          { scaleX: 1, duration: 0.5 },
          0.8,
        );
    }
  });
  return () => {
    media.revert();
    disposeProduct();
  };
}
