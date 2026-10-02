import { useState } from "react";
import { ArrowLeft, BookOpen, ExternalLink, CalendarDays } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { safeExternalUrl } from "@/lib/tourism";
import {
  currentEvents,
  upcomingEvents,
  taipeiDate,
  filterVenueSnippets,
  type VenueContent,
} from "@/lib/venue-content";

function OfficialLink({ url, children }: { url: string; children: React.ReactNode }) {
  const safe = safeExternalUrl(url);
  return safe ? (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary"
    >
      {children}
      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
    </a>
  ) : null;
}

export function VenueKnowledge({
  venue,
  onBack,
  initialTab = "events",
}: {
  venue: VenueContent;
  onBack: () => void;
  initialTab?: "events" | "artifact" | "fact";
}) {
  const { language } = useLanguage();
  const en = language === "en";
  const t = (zh: string, english: string) => (en ? english : zh);
  const [tab, setTab] = useState<"events" | "artifact" | "fact">(initialTab);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(6);
  const [today] = useState(taipeiDate);
  const current = currentEvents(venue.events, today);
  const upcoming = upcomingEvents(venue.events, today);
  const matches = tab === "events" ? [] : filterVenueSnippets(venue.snippets, tab, query);
  return (
    <section aria-label={t("場域知識庫", "Venue knowledge library")}>
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("回到原服務", "Back to service")}
      </button>
      <p className="text-xs font-semibold text-emerald-700" lang="zh-Hant">
        {venue.name}
      </p>
      <h1 className="mt-1 flex items-center gap-2 text-2xl font-black">
        <BookOpen className="h-6 w-6 shrink-0 text-emerald-700" />
        {t("場域知識庫", "Venue knowledge library")}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground" lang="zh-Hant">
        {venue.subtitle}
      </p>
      {en && (
        <p className="mt-2 text-xs text-muted-foreground">
          The curated venue content is in Traditional Chinese.
        </p>
      )}
      <div className="mt-5 grid grid-cols-3 gap-2">
        {(["events", "artifact", "fact"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => {
              setTab(value);
              setQuery("");
              setLimit(6);
            }}
            className={`min-h-12 rounded-xl px-2 text-sm font-bold ${tab === value ? "bg-emerald-700 text-white" : "bg-secondary"}`}
          >
            {t(venue.labels[value].zh, venue.labels[value].en)}
          </button>
        ))}
      </div>
      {tab === "events" ? (
        <div className="mt-5">
          <div className="flex flex-wrap gap-x-4">
            <OfficialLink url={venue.exhibitionsUrl}>
              {t("官方當期展覽", "Official current exhibitions")}
            </OfficialLink>
            <OfficialLink url={venue.activitiesUrl}>
              {t("官方當期活動", "Official current activities")}
            </OfficialLink>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {t("展演資訊查核日期：", "Events checked: ")}
            {venue.checkedAt}
            {t(
              "。以下為資料快照，變動或報名資訊請以官方頁面為準。",
              ". This is a snapshot. Check official pages for changes and registration.",
            )}
          </p>
          <h2 className="mt-5 font-bold">{t("當期與近期展演", "Current & upcoming events")}</h2>
          {current.length === 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t(
                "目前快照沒有正在進行的展演，請查官方當期資訊。",
                "No current events in this snapshot. Check the official listings.",
              )}
            </p>
          )}
          {[...current, ...upcoming].map((event) => (
            <article key={event.id} className="mt-3 rounded-2xl border border-border p-4">
              <p className="flex items-center gap-1 text-xs text-emerald-700">
                <CalendarDays className="h-4 w-4" />
                {event.startDate > today
                  ? t("即將登場", "Upcoming")
                  : t("展期內", "Within listed dates")}
                {event.kind === "activity"
                  ? t(" · 活動", " · Activity")
                  : t(" · 展覽", " · Exhibition")}
              </p>
              <h3 className="mt-2 font-bold" lang="zh-Hant">
                {event.title}
              </h3>
              <p className="mt-2 text-xs text-muted-foreground">
                {event.startDate} – {event.endDate}
              </p>
              <p className="mt-1 text-xs text-muted-foreground" lang="zh-Hant">
                {event.location}
              </p>
              <OfficialLink url={event.url}>{t("了解展演", "Event details")}</OfficialLink>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t(venue.collectionNotice.zh, venue.collectionNotice.en)}
          </p>
          <label className="block text-sm font-semibold">
            {t("搜尋知識內容", "Search knowledge")}
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setLimit(6);
              }}
              placeholder={t("輸入文物名稱或關鍵字", "Name or keyword")}
              className="mt-2 block min-h-11 w-full rounded-xl border border-border bg-white px-3 font-normal"
            />
          </label>
          <p role="status" className="text-xs text-muted-foreground">
            {t(
              `共 ${matches.length} 項，顯示 ${Math.min(limit, matches.length)} 項`,
              `${matches.length} items, showing ${Math.min(limit, matches.length)}`,
            )}
          </p>
          {matches.length === 0 && (
            <p className="text-sm">
              {t("沒有符合的內容，請試試其他關鍵字。", "No matches. Try another keyword.")}
            </p>
          )}
          {matches.slice(0, limit).map((item) => (
            <article key={item.id} className="rounded-2xl border border-border p-4">
              <h2 className="font-bold" lang="zh-Hant">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed" lang="zh-Hant">
                {item.lines.join(" ")}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground" lang="zh-Hant">
                {item.detail}
              </p>
              <OfficialLink url={item.sourceUrl}>
                {t(venue.labels.source.zh, venue.labels.source.en)}
              </OfficialLink>
              <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground" lang="zh-Hant">
                {item.attribution}
              </p>
              {item.datasetUrl && (
                <details className="mt-2 text-xs text-muted-foreground">
                  <summary className="cursor-pointer py-2">
                    {t("資料來源與日期", "Source & dates")}
                  </summary>
                  <p lang="zh-Hant">{item.provider}</p>
                  {item.datasetName && <p lang="zh-Hant">{item.datasetName}</p>}
                  <OfficialLink url={item.datasetUrl}>
                    {t("開放資料來源", "Open data source")}
                  </OfficialLink>
                  <p>
                    {t("下載日期：", "Downloaded: ")}
                    {item.downloadedAt}
                  </p>
                  {item.recordUpdatedAt && (
                    <p>
                      {t("官方紀錄更新：", "Record updated: ")}
                      {item.recordUpdatedAt.slice(0, 10)}
                    </p>
                  )}
                </details>
              )}
            </article>
          ))}
          {limit < matches.length && (
            <button
              type="button"
              onClick={() => setLimit((value) => value + 6)}
              className="min-h-12 w-full rounded-xl bg-emerald-50 font-semibold text-emerald-800"
            >
              {t("載入更多", "Load more")}
            </button>
          )}
        </div>
      )}
      <footer className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        <p>
          {t(
            "內容依場域官方資料摘要整理，查核日期：",
            "Curated from official venue records. Checked: ",
          )}
          {venue.checkedAt}
        </p>
        {venue.profile && (
          <details className="mt-2">
            <summary className="cursor-pointer py-2">
              {t("認識場域與開放資料來源", "About the venue & open data")}
            </summary>
            <p lang="zh-Hant">{venue.profile.description}</p>
            <OfficialLink url={venue.profile.datasetUrl}>
              {t("觀光署資料集 7777", "Tourism dataset 7777")}
            </OfficialLink>
            <p className="break-all">ID: {venue.profile.attractionId}</p>
            <p>
              {t("下載日期：", "Downloaded: ")}
              {venue.profile.downloadedAt} · {t("官方紀錄更新：", "Record updated: ")}
              {venue.profile.recordUpdatedAt.slice(0, 10)}
            </p>
            <p lang="zh-Hant">{venue.profile.license}</p>
          </details>
        )}
      </footer>
    </section>
  );
}
