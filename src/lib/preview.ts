/** Keep this site isolated from the original site while configuring its customer default. */
export const PREVIEW_ONLY = import.meta.env?.VITE_PREVIEW_ONLY === "true";
export const storageKey = (key: string) => (PREVIEW_ONLY ? `flowcharge-ui-preview:${key}` : key);
const defaultMode = import.meta.env?.VITE_DEFAULT_DEMO;
export const DEFAULT_DEMO = defaultMode === undefined ? PREVIEW_ONLY : defaultMode === "true";
export const customerDemoMode = (requested?: boolean) => requested ?? DEFAULT_DEMO;

export function liveRequestsAllowed() {
  if (!PREVIEW_ONLY) return true;
  if (typeof window === "undefined") return false;
  const route = new URL(window.location.hash.slice(1) || "/", window.location.origin);
  const mode = route.searchParams.get("demo");
  return route.pathname === "/call" && (mode === "false" || (mode === null && !DEFAULT_DEMO));
}
