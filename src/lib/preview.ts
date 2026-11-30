/** Preview site keeps its local state separate; live customer access must be explicit. */
export const PREVIEW_ONLY = import.meta.env?.VITE_PREVIEW_ONLY === "true";
export const storageKey = (key: string) => (PREVIEW_ONLY ? `flowcharge-ui-preview:${key}` : key);
export const customerDemoMode = (requested?: boolean) => requested ?? PREVIEW_ONLY;

export function liveRequestsAllowed() {
  if (!PREVIEW_ONLY) return true;
  if (typeof window === "undefined") return false;
  const route = new URL(window.location.hash.slice(1) || "/", window.location.origin);
  return route.pathname === "/call" && route.searchParams.get("demo") === "false";
}
