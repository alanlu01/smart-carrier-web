import { BookOpen } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { VenueContent } from "@/lib/venue-content";

export function VenueKnowledgeEntry({
  venue,
  onOpen,
}: {
  venue: VenueContent;
  onOpen: (topic: "events" | "artifact" | "fact") => void;
}) {
  const { language } = useLanguage();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  return (
    <section
      className="fc-knowledge-entry"
      aria-label={t("場域知識庫入口", "Venue knowledge library entry")}
    >
      <h2 className="flex items-center gap-2 text-base font-bold">
        <BookOpen className="h-5 w-5 text-emerald-700" />
        {t("場域知識庫", "Venue knowledge library")}
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {t(venue.shortName, "Exhibitions · collections · stories")}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(["events", "artifact", "fact"] as const).map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => onOpen(topic)}
            className="min-h-12 rounded-xl bg-emerald-50 px-2 text-sm font-semibold text-emerald-800"
          >
            {t(venue.labels[topic].zh, venue.labels[topic].en)}
          </button>
        ))}
      </div>
    </section>
  );
}
