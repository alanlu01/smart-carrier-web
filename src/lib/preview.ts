/** Preview builds never contact the physical service, including direct admin links. */
export const PREVIEW_ONLY = import.meta.env?.VITE_PREVIEW_ONLY === "true";
export const storageKey = (key: string) => (PREVIEW_ONLY ? `flowcharge-ui-preview:${key}` : key);
