/** Keep this site isolated from the original site while configuring its customer default. */
export const PREVIEW_ONLY = import.meta.env?.VITE_PREVIEW_ONLY === "true";
export const storageKey = (key: string) => (PREVIEW_ONLY ? `flowcharge-ui-preview:${key}` : key);
const defaultMode = import.meta.env?.VITE_DEFAULT_DEMO;
export const DEFAULT_DEMO = defaultMode === undefined ? PREVIEW_ONLY : defaultMode === "true";
export const customerDemoMode = (requested?: boolean) => requested ?? DEFAULT_DEMO;

export function liveRequestsAllowed(path = "", method = "GET", authenticated = false) {
  if (!PREVIEW_ONLY) return true;
  if (typeof window === "undefined") return false;
  const route = new URL(window.location.hash.slice(1) || "/", window.location.origin);
  const mode = route.searchParams.get("demo");
  if (route.pathname === "/admin") {
    if (path === "/api/v1/admin/login" && method === "POST") return true;
    if (mode === "true") return false;
    if (
      method === "GET" &&
      (path === "/api/v1/locations" || /^\/api\/v1\/robots\/[^/]+\/status$/.test(path))
    )
      return true;
    return (
      authenticated &&
      path.startsWith("/api/v1/admin/") &&
      ["GET", "POST", "PATCH", "DELETE"].includes(method)
    );
  }
  return route.pathname === "/call" && (mode === "false" || (mode === null && !DEFAULT_DEMO));
}
