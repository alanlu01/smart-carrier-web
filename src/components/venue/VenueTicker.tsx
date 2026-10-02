import { useEffect, useState } from "react";
import { BookOpen, Pause, Play, ChevronRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { shuffledIds, type VenueContent } from "@/lib/venue-content";

export function VenueTicker({
  venue,
  priorityPaused,
  onOpenKnowledge,
}: {
  venue: VenueContent;
  priorityPaused: boolean;
  onOpenKnowledge: () => void;
}) {
  const { language } = useLanguage();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  const ids = venue.snippets.map((item) => item.id);
  const [queue, setQueue] = useState(() => shuffledIds(ids));
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(() => !document.hidden);
  const current = venue.snippets.find((item) => item.id === queue[0]);
  const move = () =>
    setQueue((previous) =>
      previous.length > 1 ? previous.slice(1) : shuffledIds(ids, Math.random, previous[0]),
    );
  useEffect(() => {
    const changed = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", changed);
    return () => document.removeEventListener("visibilitychange", changed);
  }, []);
  useEffect(() => {
    if (paused || priorityPaused || !visible || venue.snippets.length < 2) return;
    const timer = window.setTimeout(
      () =>
        setQueue((previous) =>
          previous.length > 1
            ? previous.slice(1)
            : shuffledIds(
                venue.snippets.map((item) => item.id),
                Math.random,
                previous[0],
              ),
        ),
      Math.max(5000, venue.rotationMs),
    );
    return () => window.clearTimeout(timer);
  }, [queue, paused, priorityPaused, visible, venue]);
  if (!current) return null;
  return (
    <section
      aria-label={t("場域小知識輪播", "Venue facts rotation")}
      className="mt-4 rounded-2xl border border-emerald-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-xs font-bold text-emerald-800">
          <BookOpen className="h-4 w-4" />
          <span lang="zh-Hant">{venue.shortName}</span> · {t("補電小知識", "Recharge & discover")}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={priorityPaused}
            aria-label={paused ? t("繼續輪播", "Resume rotation") : t("暫停輪播", "Pause rotation")}
            onClick={() => setPaused((value) => !value)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-emerald-800 disabled:opacity-40"
          >
            {paused || priorityPaused ? (
              <Play className="h-4 w-4" />
            ) : (
              <Pause className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            disabled={priorityPaused}
            onClick={move}
            className="min-h-11 px-2 text-xs font-semibold text-emerald-800 disabled:opacity-40"
          >
            {t("下一則", "Next")}
          </button>
        </div>
      </div>
      <div
        key={current.id}
        data-testid="venue-tip"
        data-tip-id={current.id}
        className="venue-tip-enter min-h-24"
        aria-live="off"
      >
        <h2 className="text-sm font-bold" lang="zh-Hant">
          {current.title}
        </h2>
        <p
          className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground"
          lang="zh-Hant"
        >
          {current.lines.join(" ")}
        </p>
      </div>
      {priorityPaused ? (
        <p className="mt-2 text-[11px] text-amber-900">
          {t(
            "請先依上方取還／訂單提示操作，知識輪播已暫停。",
            "Follow the order instructions above. The facts rotation is paused.",
          )}
        </p>
      ) : (
        <button
          type="button"
          onClick={onOpenKnowledge}
          className="mt-2 inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-primary"
        >
          {t("到知識庫看更多", "More in the knowledge library")}
          <ChevronRight className="h-3 w-3" />
        </button>
      )}
    </section>
  );
}
