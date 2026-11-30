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
    let touch: { id: number; x: number; y: number; dragging: boolean } | null = null;
    const copy = root.querySelector<HTMLElement>(".fc-hero-copy");
    const exitProgress = (element: HTMLElement, scroll: number) => {
      let top = 0;
      let current: HTMLElement | null = element;
      while (current) {
        top += current.offsetTop;
        current = current.offsetParent as HTMLElement | null;
      }
      return Math.max(0, Math.min(1, (scroll + 80 - top) / (element.offsetHeight * 0.85)));
    };
    const render = () => {
      frame = 0;
      const scroll = Math.max(0, window.scrollY);
      root.style.setProperty(
        "--fc-scroll-progress",
        String(Math.min(1, scroll / Math.max(1, root.scrollHeight - window.innerHeight))),
      );
      root.style.setProperty("--fc-hero-scroll", `${Math.min(scroll * 0.04, 12)}px`);
      if (copy) root.style.setProperty("--fc-hero-exit", String(exitProgress(copy, scroll)));
      visual.style.setProperty("--fc-hero-exit", String(exitProgress(visual, scroll)));
      visual.style.setProperty("--fc-pointer-x", `${x * 18}px`);
      visual.style.setProperty("--fc-pointer-y", `${y * 14}px`);
      visual.style.setProperty("--fc-rotate-x", `${-y * 5}deg`);
      visual.style.setProperty("--fc-rotate-y", `${x * 7}deg`);
    };
    const schedule = () => {
      if (!reduced.matches && !frame) frame = requestAnimationFrame(render);
    };
    const pointerMove = (event: PointerEvent) => {
      if (reduced.matches) return;
      if (event.pointerType === "touch") {
        if (!touch || touch.id !== event.pointerId) return;
        const dx = event.clientX - touch.x;
        const dy = event.clientY - touch.y;
        if (!touch.dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          touch.dragging = true;
          visual.setPointerCapture(event.pointerId);
        }
        if (touch.dragging) {
          x = Math.max(-1, Math.min(1, dx / 100));
          y = 0;
          schedule();
        }
        return;
      }
      if (!finePointer.matches) return;
      const rect = visual.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
      y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
      schedule();
    };
    const pointerDown = (event: PointerEvent) => {
      if (
        event.pointerType !== "touch" ||
        reduced.matches ||
        (event.target as Element).closest("button")
      )
        return;
      touch = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
    };
    const resetPointer = () => {
      touch = null;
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
    visual.addEventListener("pointerdown", pointerDown, { passive: true });
    visual.addEventListener("pointermove", pointerMove, { passive: true });
    visual.addEventListener("pointerup", resetPointer);
    visual.addEventListener("pointercancel", resetPointer);
    visual.addEventListener("pointerleave", resetPointer);
    reduced.addEventListener("change", preferenceChanged);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      visual.removeEventListener("pointerdown", pointerDown);
      visual.removeEventListener("pointermove", pointerMove);
      visual.removeEventListener("pointerup", resetPointer);
      visual.removeEventListener("pointercancel", resetPointer);
      visual.removeEventListener("pointerleave", resetPointer);
      reduced.removeEventListener("change", preferenceChanged);
    };
  }, []);
  return { rootRef, visualRef };
}
