export const cities = ["臺北市", "新北市", "臺中市"] as const;
export type City = (typeof cities)[number];
export const interests = ["culture", "nature", "leisure"] as const;
export type Interest = (typeof interests)[number];

export type Attraction = {
  id: string;
  name: string;
  city: string;
  summary: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
  officialClasses: number[];
  tags: string[];
  tagEvidence: Partial<Record<string, string>>;
  websiteUrl: string | null;
  mapUrls: string[];
  updatedAt: string | null;
};

export function normalizeCity(value: string): City | null {
  const normalized = value.trim().replaceAll("台", "臺").replace(/市$/, "") + "市";
  return cities.find((city) => city === normalized) ?? null;
}

export function pauseTourismForTask(
  task: {
    status: string;
    progress_state?: string | null;
    cancel_requested_at?: string | null;
  } | null,
): boolean {
  if (!task || ["done", "failed", "cancelled"].includes(task.status)) return false;
  return (
    Boolean(task.cancel_requested_at) ||
    [
      "arrived",
      "waiting_action",
      "wrong_slot",
      "verifying_action",
      "result_pending",
      "recovery_required",
      "result_acked",
    ].includes(task.progress_state ?? "")
  );
}

// Only true matches are returned. Snapshot order breaks ties reproducibly.
export function recommend(
  attractions: Attraction[],
  city: string,
  interest: Interest,
): Attraction[] {
  const normalized = normalizeCity(city);
  if (!normalized) return [];
  const seen = new Set<string>();
  return attractions
    .filter((item) => {
      if (
        normalizeCity(item.city) !== normalized ||
        !item.tags.includes(interest) ||
        seen.has(item.id)
      )
        return false;
      seen.add(item.id);
      return true;
    })
    .slice(0, 3);
}

export function safeExternalUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function mapLink(item: Attraction): string | null {
  const official = item.mapUrls.map(safeExternalUrl).find(Boolean);
  if (official) return official;
  const { latitude: lat, longitude: lon } = item;
  if (
    typeof lat !== "number" ||
    typeof lon !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180 ||
    (lat === 0 && lon === 0)
  )
    return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lon}`)}`;
}
