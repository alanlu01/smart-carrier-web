import { useEffect, useRef, useState } from "react";

type TiltState = "off" | "requesting" | "waiting" | "on" | "denied" | "unsupported" | "unavailable";
type OrientationAPI = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/** Animate only transforms; keep normal scrolling, touch gestures and reduced motion intact. */
export function useLandingMotion() {
  const rootRef = useRef<HTMLElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const [tiltState, setTiltState] = useState<TiltState>("off");
  const tiltControl = useRef<{ toggle: () => Promise<void> } | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const visual = visualRef.current;
    if (!root || !visual) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let x = 0;
    let y = 0;
    let disposed = false;
    let sensorEnabled = false;
    let requestPending = false;
    let requestVersion = 0;
    let sensorTimer: ReturnType<typeof setTimeout> | undefined;
    let neutral: { beta: number; gamma: number; angle: number } | null = null;
    let touch: { id: number; x: number; y: number; dragging: boolean } | null = null;
    const copy = root.querySelector<HTMLElement>(".fc-hero-copy");
    const reveals = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    // Use untransformed layout bounds so animation cannot change its own visibility.
    const layoutBounds = (element: HTMLElement) => {
      let top = 0;
      let current: HTMLElement | null = element;
      while (current) {
        top += current.offsetTop;
        current = current.offsetParent as HTMLElement | null;
      }
      return { top, height: element.offsetHeight };
    };
    let layoutDirty = true;
    let pageHeight = 0;
    let copyBounds = copy ? layoutBounds(copy) : null;
    let visualBounds = layoutBounds(visual);
    let revealBounds = reveals.map(layoutBounds);
    const exitProgress = (bounds: { top: number; height: number }, scroll: number) =>
      Math.max(0, Math.min(1, (scroll + 80 - bounds.top) / Math.max(1, bounds.height * 0.85)));
    const render = () => {
      frame = 0;
      if (layoutDirty) {
        // Read together before writing classes; content and viewport changes invalidate this cache.
        pageHeight = root.offsetHeight;
        copyBounds = copy ? layoutBounds(copy) : null;
        visualBounds = layoutBounds(visual);
        revealBounds = reveals.map(layoutBounds);
        layoutDirty = false;
      }
      const scroll = Math.max(0, window.scrollY);
      root.style.setProperty(
        "--fc-scroll-progress",
        String(Math.min(1, scroll / Math.max(1, pageHeight - window.innerHeight))),
      );
      root.style.setProperty("--fc-hero-scroll", `${Math.min(scroll * 0.04, 12)}px`);
      if (copyBounds)
        root.style.setProperty("--fc-hero-exit", String(exitProgress(copyBounds, scroll)));
      visual.style.setProperty("--fc-hero-exit", String(exitProgress(visualBounds, scroll)));
      reveals.forEach((element, index) => {
        const bounds = revealBounds[index];
        const bottom = bounds.top + bounds.height;
        const wasVisible = element.classList.contains("is-revealed");
        const visible = wasVisible
          ? bottom > scroll && bounds.top < scroll + window.innerHeight
          : bottom > scroll + 8 && bounds.top < scroll + window.innerHeight - 24;
        element.classList.toggle("is-revealed", visible);
        element.classList.toggle("is-above", !visible && bottom <= scroll + 8);
      });
      visual.style.setProperty("--fc-pointer-x", `${x * 18}px`);
      visual.style.setProperty("--fc-pointer-y", `${y * 14}px`);
      visual.style.setProperty("--fc-rotate-x", `${-y * 5}deg`);
      visual.style.setProperty("--fc-rotate-y", `${x * 7}deg`);
    };
    const schedule = () => {
      if (!disposed && !reduced.matches && !frame) frame = requestAnimationFrame(render);
    };
    const invalidateLayout = () => {
      if (disposed) return;
      layoutDirty = true;
      schedule();
    };
    const stopTilt = (state: TiltState = "off") => {
      requestVersion++;
      sensorEnabled = false;
      neutral = null;
      clearTimeout(sensorTimer);
      window.removeEventListener("deviceorientation", orientationChanged);
      visual.dataset.tilt = state;
      x = 0;
      y = 0;
      schedule();
      if (!disposed) setTiltState(state);
    };
    const orientationChanged = (event: DeviceOrientationEvent) => {
      if (!sensorEnabled || reduced.matches || document.hidden || touch) return;
      if (
        event.beta == null ||
        event.gamma == null ||
        !Number.isFinite(event.beta) ||
        !Number.isFinite(event.gamma)
      )
        return;
      const angle =
        window.screen.orientation?.angle ??
        (window as Window & { orientation?: number }).orientation ??
        0;
      if (!neutral || neutral.angle !== angle) {
        neutral = { beta: event.beta, gamma: event.gamma, angle };
        clearTimeout(sensorTimer);
        visual.dataset.tilt = "on";
        setTiltState("on");
      }
      const delta = (value: number, origin: number) => ((value - origin + 540) % 360) - 180;
      const beta = delta(event.beta, neutral.beta);
      const gamma = delta(event.gamma, neutral.gamma);
      const radians = (angle * Math.PI) / 180;
      const targetX = Math.max(
        -1,
        Math.min(1, (gamma * Math.cos(radians) + beta * Math.sin(radians)) / 20),
      );
      const targetY = Math.max(
        -1,
        Math.min(1, (beta * Math.cos(radians) - gamma * Math.sin(radians)) / 20),
      );
      x = x * 0.7 + targetX * 0.3;
      y = y * 0.7 + targetY * 0.3;
      schedule();
    };
    const enableTilt = async () => {
      if (reduced.matches || requestPending) return;
      if (!window.isSecureContext || typeof DeviceOrientationEvent === "undefined") {
        stopTilt("unsupported");
        return;
      }
      const version = ++requestVersion;
      requestPending = true;
      setTiltState("requesting");
      try {
        const api = DeviceOrientationEvent as OrientationAPI;
        const permission = api.requestPermission ? await api.requestPermission() : "granted";
        if (disposed || version !== requestVersion) return;
        if (permission !== "granted") {
          stopTilt("denied");
          return;
        }
        sensorEnabled = true;
        neutral = null;
        visual.dataset.tilt = "waiting";
        setTiltState("waiting");
        window.addEventListener("deviceorientation", orientationChanged, { passive: true });
        sensorTimer = setTimeout(() => stopTilt("unavailable"), 5000);
      } catch (error) {
        if (!disposed && version === requestVersion)
          stopTilt(
            error instanceof DOMException &&
              ["NotAllowedError", "SecurityError"].includes(error.name)
              ? "denied"
              : "unavailable",
          );
      } finally {
        requestPending = false;
      }
    };
    tiltControl.current = {
      toggle: async () => {
        if (sensorEnabled) stopTilt();
        else await enableTilt();
      },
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
      if (!finePointer.matches || sensorEnabled) return;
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
      layoutDirty = true;
      root.classList.toggle("fc-motion-ready", !reduced.matches);
      if (reduced.matches) stopTilt();
      resetPointer();
    };
    const visibilityChanged = () => {
      if (document.hidden) stopTilt();
    };
    const observer = new ResizeObserver(invalidateLayout);
    [root, copy, visual, visual.parentElement, ...reveals].forEach((element) => {
      if (element) observer.observe(element);
    });
    preferenceChanged();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", invalidateLayout, { passive: true });
    root.addEventListener("load", invalidateLayout, true);
    root.addEventListener("toggle", invalidateLayout, true);
    visual.addEventListener("pointerdown", pointerDown, { passive: true });
    visual.addEventListener("pointermove", pointerMove, { passive: true });
    visual.addEventListener("pointerup", resetPointer);
    visual.addEventListener("pointercancel", resetPointer);
    visual.addEventListener("pointerleave", resetPointer);
    reduced.addEventListener("change", preferenceChanged);
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      disposed = true;
      stopTilt();
      tiltControl.current = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", invalidateLayout);
      root.removeEventListener("load", invalidateLayout, true);
      root.removeEventListener("toggle", invalidateLayout, true);
      visual.removeEventListener("pointerdown", pointerDown);
      visual.removeEventListener("pointermove", pointerMove);
      visual.removeEventListener("pointerup", resetPointer);
      visual.removeEventListener("pointercancel", resetPointer);
      visual.removeEventListener("pointerleave", resetPointer);
      reduced.removeEventListener("change", preferenceChanged);
      document.removeEventListener("visibilitychange", visibilityChanged);
    };
  }, []);
  return { rootRef, visualRef, tiltState, toggleTilt: () => tiltControl.current?.toggle() };
}
