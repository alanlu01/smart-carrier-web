import { useEffect, useRef } from "react";

/** Animate only transforms; keep normal scrolling, touch gestures and reduced motion intact. */
export function useLandingMotion() {
  const rootRef = useRef<HTMLElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const visual = visualRef.current;
    if (!root || !visual) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let x = 0;
    let y = 0;
    const render = () => {
      frame = 0;
      const scroll = Math.max(0, window.scrollY);
      root.style.setProperty(
        "--fc-scroll-progress",
        String(Math.min(1, scroll / Math.max(1, root.scrollHeight - window.innerHeight))),
      );
      root.style.setProperty("--fc-hero-scroll", `${Math.min(scroll * 0.08, 36)}px`);
      visual.style.setProperty("--fc-pointer-x", `${x * 10}px`);
      visual.style.setProperty("--fc-pointer-y", `${y * 8}px`);
      visual.style.setProperty("--fc-rotate-x", `${-y * 3}deg`);
      visual.style.setProperty("--fc-rotate-y", `${x * 4}deg`);
    };
    const schedule = () => {
      if (!reduced.matches && !frame) frame = requestAnimationFrame(render);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === "touch" || reduced.matches) return;
      const rect = visual.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
      y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
      schedule();
    };
    const resetPointer = () => {
      x = 0;
      y = 0;
      schedule();
    };
    const preferenceChanged = () => {
      root.classList.toggle("fc-motion-ready", !reduced.matches);
      resetPointer();
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          entry.target.classList.toggle("is-revealed", entry.isIntersecting);
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    root.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
    preferenceChanged();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    visual.addEventListener("pointermove", pointerMove, { passive: true });
    visual.addEventListener("pointerleave", resetPointer);
    reduced.addEventListener("change", preferenceChanged);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      visual.removeEventListener("pointermove", pointerMove);
      visual.removeEventListener("pointerleave", resetPointer);
      reduced.removeEventListener("change", preferenceChanged);
    };
  }, []);
  return { rootRef, visualRef };
}
