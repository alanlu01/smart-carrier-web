export type VenueSnippet = {
  id: string;
  kind: "artifact" | "fact";
  title: string;
  lines: string[];
  detail: string;
  sourceUrl: string;
  attribution: string;
  evidence: string[];
  recordId?: string;
  provider?: string;
  datasetUrl?: string;
  datasetId?: string;
  datasetName?: string;
  datasetProvider?: string;
  resourceUrl?: string;
  downloadedAt?: string;
  recordUpdatedAt?: string;
};
export type VenueEvent = {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  location: string;
  url: string;
  kind?: "exhibition" | "activity";
};
export type VenueContent = {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  checkedAt: string;
  rotationMs: number;
  homepageUrl: string;
  exhibitionsUrl: string;
  activitiesUrl: string;
  labels: Record<"events" | "artifact" | "fact" | "source", { zh: string; en: string }>;
  collectionNotice: { zh: string; en: string };
  snippets: VenueSnippet[];
  events: VenueEvent[];
  profile?: {
    description: string;
    attractionId: string;
    datasetUrl: string;
    downloadedAt: string;
    recordUpdatedAt: string;
    license: string;
  };
};

// Configuration chooses the venue. Customer location codes still identify indoor service points.
export function shuffledIds(
  ids: string[],
  random: () => number = Math.random,
  previous?: string,
): string[] {
  const result = [...new Set(ids)];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))));
    [result[i], result[j]] = [result[j], result[i]];
  }
  if (result.length > 1 && result[0] === previous) [result[0], result[1]] = [result[1], result[0]];
  return result;
}

export function taipeiDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export function currentEvents(events: VenueEvent[], date: string): VenueEvent[] {
  return events.filter((event) => event.startDate <= date && event.endDate >= date);
}
export function upcomingEvents(events: VenueEvent[], date: string): VenueEvent[] {
  return events.filter((event) => event.startDate > date);
}
export function filterVenueSnippets(
  items: VenueSnippet[],
  kind: "artifact" | "fact",
  query: string,
): VenueSnippet[] {
  const keyword = query.trim().toLocaleLowerCase();
  return items.filter(
    (item) =>
      item.kind === kind &&
      (!keyword ||
        [item.title, ...item.lines, item.detail].join(" ").toLocaleLowerCase().includes(keyword)),
  );
}
export function pauseVenueContent(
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
