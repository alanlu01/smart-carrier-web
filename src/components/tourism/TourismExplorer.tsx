import { useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Compass,
  ExternalLink,
  Leaf,
  Landmark,
  MapPin,
  Sparkles,
} from "lucide-react";
import snapshot from "@/data/tourism/snapshot.json";
import {
  cities,
  interests,
  mapLink,
  recommend,
  safeExternalUrl,
  type Attraction,
  type City,
  type Interest,
} from "@/lib/tourism";
import { emptySaved, readTourism, toggleFavorite, writeTourism } from "@/lib/tourism-storage";
import { useLanguage } from "@/lib/i18n";
import { TourismQuiz } from "./TourismQuiz";

const icons = { culture: Landmark, nature: Leaf, leisure: Sparkles };
const labels = {
  culture: ["歷史文化", "History & culture"],
  nature: ["自然景觀", "Nature"],
  leisure: ["休閒遊憩", "Leisure"],
};
const cityNames = {
  臺北市: ["台北", "Taipei"],
  新北市: ["新北", "New Taipei"],
  臺中市: ["台中", "Taichung"],
};
const attractions: Attraction[] = snapshot.attractions;

export function TourismExplorer({ onBack }: { onBack: () => void }) {
  const { language } = useLanguage();
  const en = language === "en";
  const t = (zh: string, english: string) => (en ? english : zh);
  const [city, setCity] = useState<City>("臺北市");
  const [interest, setInterest] = useState<Interest | null>(null);
  const [tab, setTab] = useState<"explore" | "favorites" | "badges">("explore");
  const [initial] = useState(() => {
    try {
      return readTourism(
        window.localStorage,
        attractions.map((item) => item.id),
      );
    } catch {
      return { saved: emptySaved(), warning: true };
    }
  });
  const [saved, setSaved] = useState(initial.saved);
  const [warning, setWarning] = useState(initial.warning);
  const [notice, setNotice] = useState("");
  const results =
    tab === "favorites"
      ? attractions.filter((item) => saved.favorites.includes(item.id))
      : tab === "explore" && interest
        ? recommend(attractions, city, interest)
        : [];

  function favorite(item: Attraction) {
    const next = toggleFavorite(saved, item.id);
    setSaved(next);
    try {
      if (!writeTourism(window.localStorage, next)) setWarning(true);
    } catch {
      setWarning(true);
    }
    setNotice(next.favorites.includes(item.id) ? t("已收藏", "Saved") : t("已取消收藏", "Removed"));
  }

  return (
    <section aria-label={t("旅遊探索", "Travel explorer")} className="text-left">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> {t("回到原服務", "Back to service")}
      </button>
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
          <Compass className="h-7 w-7" />
        </div>
        <div>
          <p className="text-[10px] font-bold tracking-widest text-emerald-700">
            FLOWCHARGE · EXPLORE
          </p>
          <h1 className="text-2xl font-black">
            {t("補電片刻，探索下一站", "Recharge. Discover your next stop.")}
          </h1>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {t(
          "在商場或旅宿休息時，選個城市和興趣，收藏想去的地方。",
          "While resting at a mall or hotel, choose a city and an interest to save places for later.",
        )}
      </p>
      {en && (
        <p className="mt-2 text-xs text-muted-foreground">
          Official attraction names and descriptions are available in Traditional Chinese.
        </p>
      )}
      <div className="mt-5 flex gap-2" aria-label={t("探索與收藏", "Explore and favorites")}>
        <button
          type="button"
          aria-pressed={tab === "explore"}
          onClick={() => setTab("explore")}
          className={`min-h-11 flex-1 rounded-xl px-3 text-sm font-bold ${tab === "explore" ? "bg-primary text-white" : "bg-secondary"}`}
        >
          {t("景點推薦", "Recommendations")}
        </button>
        <button
          type="button"
          aria-pressed={tab === "favorites"}
          onClick={() => setTab("favorites")}
          className={`min-h-11 flex-1 rounded-xl px-3 text-sm font-bold ${tab === "favorites" ? "bg-primary text-white" : "bg-secondary"}`}
        >
          {t("收藏清單", "Favorites")} ({saved.favorites.length})
        </button>
      </div>
      <button
        type="button"
        aria-pressed={tab === "badges"}
        onClick={() => setTab("badges")}
        className={`mt-2 min-h-11 w-full rounded-xl border border-emerald-200 px-3 text-sm font-bold ${tab === "badges" ? "bg-emerald-700 text-white" : "bg-emerald-50 text-emerald-800"}`}
      >
        {t("知識探索徽章", "Knowledge exploration badges")}
      </button>
      {tab === "badges" && <TourismQuiz />}
      {warning && (
        <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          {t(
            "儲存資料無法完整讀取或寫入；本次仍可收藏，重整後可能無法保留。",
            "Storage could not be fully read or written. Favorites still work for this visit but may not survive a reload.",
          )}
        </p>
      )}
      <p role="status" className="sr-only">
        {notice}
      </p>
      {tab === "explore" && (
        <>
          <fieldset className="mt-6">
            <legend className="text-sm font-bold">
              {t("1. 想探索哪個城市？", "1. Which city?")}
            </legend>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {cities.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={city === value}
                  onClick={() => setCity(value)}
                  className={`min-h-12 rounded-xl border-2 px-2 text-sm font-bold ${city === value ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-border"}`}
                >
                  {cityNames[value][en ? 1 : 0]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-5">
            <legend className="text-sm font-bold">
              {t("2. 你喜歡哪種探索？", "2. What interests you?")}
            </legend>
            <div className="mt-3 space-y-2">
              {interests.map((value) => {
                const Icon = icons[value];
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={interest === value}
                    onClick={() => setInterest(value)}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl border-2 px-4 text-sm font-semibold ${interest === value ? "border-primary bg-primary/5 text-primary" : "border-border"}`}
                  >
                    <Icon className="h-5 w-5" />
                    {labels[value][en ? 1 : 0]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {interest && (
            <div className="mt-6 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold">
                {t("為你推薦", "Your recommendations")} · {results.length}
              </h2>
              <button
                type="button"
                onClick={() => setInterest(null)}
                className="min-h-11 text-sm text-primary"
              >
                {t("重選偏好", "Reset interest")}
              </button>
            </div>
          )}
          {!interest && (
            <p className="mt-5 text-sm text-muted-foreground">
              {t(
                "選擇一項興趣，即可查看最多三個景點。",
                "Choose an interest to see up to three places.",
              )}
            </p>
          )}
          {interest && results.length < 3 && (
            <p className="mt-2 text-xs text-muted-foreground">
              {t(
                "此快照符合偏好的景點不足三筆，僅顯示實際相符資料。",
                "Fewer than three matches are available in this snapshot.",
              )}
            </p>
          )}
        </>
      )}
      {tab === "favorites" && (
        <h2 className="mt-6 text-base font-bold">{t("我的收藏", "My saved places")}</h2>
      )}
      {tab === "favorites" && results.length === 0 && (
        <p className="mt-3 rounded-xl bg-secondary p-5 text-sm text-muted-foreground">
          {t(
            "還沒有收藏。從景點推薦加入你的下一站。",
            "No saved places yet. Add one from recommendations.",
          )}
        </p>
      )}
      <div className="mt-3 space-y-4">
        {results.map((item) => {
          const map = mapLink(item);
          const website = safeExternalUrl(item.websiteUrl);
          return (
            <article key={item.id} className="overflow-hidden rounded-2xl border border-border">
              <div className="flex items-center gap-3 bg-emerald-50 px-4 py-3 text-emerald-800">
                <MapPin className="h-5 w-5 shrink-0" />
                <span className="text-xs font-semibold" lang="zh-Hant">
                  {item.city} · {t("官方資料景點", "Official dataset")}
                </span>
              </div>
              <div className="p-4">
                <h3 lang="zh-Hant" className="text-lg font-bold leading-snug">
                  {item.name}
                </h3>
                <p lang="zh-Hant" className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.summary || t("官方未提供簡介。", "No description provided.")}
                </p>
                {tab === "explore" && interest && (
                  <p className="mt-3 rounded-xl bg-secondary p-3 text-xs leading-relaxed">
                    <strong>{t("推薦理由：", "Why this matches: ")}</strong>
                    {labels[interest][en ? 1 : 0]} ·{" "}
                    {t("官方介紹提及", "The official record mentions")}「
                    <span lang="zh-Hant">{item.tagEvidence[interest]}</span>」。
                    {t("依團隊整理標籤推薦。", "Matched using team-derived tags.")}
                  </p>
                )}
                <details className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  <summary className="cursor-pointer py-2">
                    {t("官方完整介紹與紀錄", "Full official description & record")}
                  </summary>
                  <p lang="zh-Hant" className="mt-2 whitespace-pre-line">
                    {item.description || t("未提供", "Not provided")}
                  </p>
                  <p className="mt-2 break-all">ID: {item.id}</p>
                  <p>
                    {t("官方分類代碼", "Official class codes")}:{" "}
                    {item.officialClasses.join(", ") || "—"}
                  </p>
                </details>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  {t("官方紀錄更新：", "Record updated: ")}
                  {item.updatedAt ? item.updatedAt.slice(0, 10) : t("未提供", "Not provided")}
                </p>
                <a
                  href={snapshot.metadata.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1 text-xs text-primary"
                >
                  {t("觀光署資料集 7777", "Tourism dataset 7777")}{" "}
                  <ExternalLink className="h-3 w-3" />
                </a>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={saved.favorites.includes(item.id)}
                    onClick={() => favorite(item)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border px-3 text-sm font-semibold"
                  >
                    <Bookmark
                      className={`h-4 w-4 ${saved.favorites.includes(item.id) ? "fill-primary text-primary" : ""}`}
                    />
                    {saved.favorites.includes(item.id)
                      ? t("取消收藏", "Remove favorite")
                      : t("收藏", "Save")}
                  </button>
                  {map ? (
                    <a
                      href={map}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-primary px-3 text-sm font-semibold text-white"
                    >
                      {t("開啟地圖", "Open map")} <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="py-3 text-xs text-muted-foreground">
                      {t("未提供地圖或有效座標", "No map or valid coordinates")}
                    </span>
                  )}
                  {website && (
                    <a
                      href={website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center text-xs text-primary"
                    >
                      {t("景點網站", "Attraction website")}
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <footer className="mt-6 border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
        <p>
          {t(
            "來源：交通部觀光署｜政府資料開放授權條款第1版",
            "Source: Taiwan Tourism Administration | Open Government Data License v1.0",
          )}
        </p>
        <p>
          {t("團隊下載日期：", "Downloaded: ")}
          {snapshot.metadata.downloadedAt} ·{" "}
          {t("三城各 8 筆，共 24 筆快照", "24-record snapshot, 8 per city")}
        </p>
        <p className="mt-2">
          {t(
            "分類依官方文字整理，屬偏好式推薦。資料非即時，出發前請確認開放資訊；本頁不估算行程時間。收藏僅保存在此瀏覽器。",
            "Rule-based preference recommendations. This is a snapshot; check current opening information before visiting. No travel-time estimates. Favorites are stored only in this browser.",
          )}
        </p>
      </footer>
    </section>
  );
}
