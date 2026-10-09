import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** Scroll supplies the clock; the unenhanced scene always shows the finished product. */
export function mountProductMotion() {
  const media = gsap.matchMedia();
  media.add(
    {
      motion: "(prefers-reduced-motion: no-preference)",
      compact: "(max-width: 800px), (max-height: 899px)",
      desktop: "(min-width: 801px) and (min-height: 900px)",
    },
    (context) => {
      if (!context.conditions?.motion) return;
      document
        .querySelectorAll<HTMLElement>(".capability-card")
        .forEach((card, index) => {
          const entrance = gsap.timeline({
            scrollTrigger: {
              trigger: card,
              start: "top 95%",
              end: "top 48%",
              scrub: 0.65,
            },
          });
          entrance.fromTo(
            card,
            {
              y: 100 + index * 25,
              rotateX: 12,
              rotateY: (index - 1) * 9,
              scale: 0.91,
            },
            { y: 0, rotateX: 0, rotateY: 0, scale: 1, ease: "power2.out" },
          );
        });

      const brand = gsap.timeline({
        scrollTrigger: {
          trigger: ".brand-simulation",
          start: "top 82%",
          end: "bottom 25%",
          scrub: 0.65,
        },
      });
      brand.fromTo(
        ".brand-widget",
        {
          y: 24,
          rotate: -7,
          "--mini-brand": "#8653ce",
          "--mini-brand-soft": "#f0e8fb",
        },
        { y: 0, rotate: 0, duration: 0.7 },
      );
      brand.fromTo(
        ".brand-palette span",
        { y: 30, rotate: -35, scale: 0.6 },
        { y: 0, rotate: 0, scale: 1, stagger: 0.12, duration: 0.7 },
        0.15,
      );
      brand.to(".brand-widget", {
        "--mini-brand": "#d26b43",
        "--mini-brand-soft": "#faede6",
        duration: 0.7,
      });
      brand.to(".brand-widget", {
        "--mini-brand": "#0074b8",
        "--mini-brand-soft": "#e3eff4",
        duration: 0.9,
      });
      brand.to(
        ".brand-palette span:last-child",
        { scale: 1.25, y: -5, duration: 0.5 },
        "<",
      );

      const chat = gsap.timeline({
        scrollTrigger: {
          trigger: ".conversation-simulation",
          start: "top 78%",
          end: "bottom 20%",
          scrub: 0.55,
        },
      });
      chat.fromTo(
        ".conversation-simulation .visitor-bubble:not(.final-bubble)",
        { opacity: 0, x: 28, y: 16, scale: 0.8 },
        { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.6 },
      );
      chat.fromTo(
        ".product-typing",
        { opacity: 0 },
        { opacity: 1, duration: 0.15 },
      );
      chat.fromTo(
        ".product-typing i",
        { opacity: 0.25, y: 3 },
        { opacity: 1, y: -3, stagger: 0.12, duration: 0.25 },
      );
      chat.to(".product-typing", { opacity: 0, duration: 0.2 });
      chat.fromTo(
        ".operator-bubble",
        { opacity: 0, x: -24, scale: 0.8 },
        { opacity: 1, x: 0, scale: 1, duration: 0.6 },
        "<",
      );
      chat.fromTo(
        ".final-bubble",
        { opacity: 0, y: 18, scale: 0.85 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6 },
        "+=0.2",
      );

      const team = gsap.timeline({
        scrollTrigger: {
          trigger: ".team-simulation",
          start: "top 78%",
          end: "bottom 20%",
          scrub: 0.65,
        },
      });
      team.fromTo(
        ".routing-source",
        { y: -20, scale: 0.8 },
        { y: 0, scale: 1, duration: 0.5 },
      );
      team.fromTo(
        ".routing-line path",
        { strokeDashoffset: 200 },
        { strokeDashoffset: 0, duration: 0.8 },
      );
      team.fromTo(
        ".team-avatars span",
        { scale: 0.4, y: 18 },
        { scale: 1, y: 0, stagger: 0.12, duration: 0.5 },
        "-=0.3",
      );
      team.fromTo(
        ".inbox-arrival",
        { opacity: 0, y: -22, scale: 0.9 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6 },
      );
      team.to(
        ".team-avatars span:first-child",
        {
          backgroundColor: "#0074b8",
          color: "#ffffff",
          scale: 1.15,
          duration: 0.4,
        },
        "<",
      );

      const integration = document.querySelector<HTMLElement>(
        ".integration-section",
      );
      if (integration) {
        const steps = integration.querySelectorAll<HTMLElement>(
          ".integration-steps li",
        );
        steps.forEach((step) => {
          gsap.fromTo(
            step,
            { "--step-emphasis": 0 },
            {
              "--step-emphasis": 1,
              ease: "none",
              scrollTrigger: {
                trigger: step,
                start: "top 75%",
                end: "center 55%",
                scrub: 0.6,
              },
            },
          );
        });
        const compact = context.conditions.compact;
        const setup = gsap.timeline({
          scrollTrigger: {
            trigger: compact ? ".integration-visual" : integration,
            start: compact ? "top 85%" : "top 65%",
            end: compact ? "bottom 30%" : "bottom bottom",
            scrub: 0.8,
          },
        });
        setup.fromTo(
          ".setup-workspace",
          { y: 30, scale: 0.85 },
          { y: 0, scale: 1, duration: 0.7 },
        );
        setup.fromTo(
          ".setup-browser",
          { y: 70, rotateX: 24, rotateY: -12, scale: 0.85 },
          { y: 0, rotateX: 0, rotateY: 0, scale: 1, duration: 1 },
          "<",
        );
        setup.fromTo(
          ".setup-widget",
          { y: 55, x: 24, rotate: 8, opacity: 0, scale: 0.75 },
          { y: 0, x: 0, rotate: 0, opacity: 1, scale: 1, duration: 1 },
        );
        setup.fromTo(
          ".setup-snippet",
          { y: 25, opacity: 0, scale: 0.85 },
          { y: 0, opacity: 1, scale: 1, duration: 0.8 },
        );
        setup.fromTo(
          ".setup-launcher",
          { scale: 0, rotate: -90 },
          { scale: 1, rotate: 0, duration: 0.7 },
        );
        setup.fromTo(
          ".setup-connected",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.7 },
          "<",
        );
      }
    },
  );
  return () => media.revert();
}
