import { useState } from "react";
import { Award, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { awardBadge, quizzes, readBadges, writeBadges } from "@/lib/tourism-badges";
import type { City } from "@/lib/tourism";
import snapshot from "@/data/tourism/snapshot.json";

export function TourismQuiz() {
  const { language } = useLanguage();
  const en = language === "en";
  const t = (zh: string, english: string) => (en ? english : zh);
  const [initial] = useState(() => {
    try {
      return readBadges(window.localStorage);
    } catch {
      return { badges: [] as City[], warning: true };
    }
  });
  const [badges, setBadges] = useState(initial.badges);
  const [warning, setWarning] = useState(initial.warning);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [resetOpen, setResetOpen] = useState(false);

  function persist(next: City[]) {
    setBadges(next);
    try {
      if (!writeBadges(window.localStorage, next)) setWarning(true);
    } catch {
      setWarning(true);
    }
  }

  return (
    <section className="mt-6" aria-label={t("知識探索徽章", "Knowledge exploration badges")}>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Award className="h-6 w-6 text-emerald-700" />
        {t("城市知識探索", "City knowledge explorer")} · {badges.length}/3
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {t(
          "每城一題，答對即可獲得知識徽章。這代表閱讀與學習，不代表實際到訪或定位打卡。徽章只存在此瀏覽器。",
          "One question per city earns a knowledge badge. Badges recognize learning, not physical visits or GPS check-ins. Saved only in this browser. Questions use the official Traditional Chinese descriptions.",
        )}
      </p>
      {warning && (
        <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          {t(
            "徽章儲存無法完整讀取或寫入，當次仍可探索，重整後可能無法保留。",
            "Badge storage could not be fully read or written. You can still play, but badges may not survive reload.",
          )}
        </p>
      )}
      {badges.length === 3 && (
        <div role="status" className="mt-4 rounded-2xl bg-emerald-50 p-4 text-emerald-900">
          <CheckCircle2 className="mb-2 h-7 w-7" />
          <h3 className="font-bold">{t("三城知識探索完成！", "All three cities explored!")}</h3>
          <p className="mt-1 text-xs">
            {t("帶著新知識，繼續規劃下一站。", "Take your new knowledge to your next adventure.")}
          </p>
        </div>
      )}
      <div className="mt-4 space-y-4">
        {quizzes.map((quiz) => {
          const earned = badges.includes(quiz.city);
          const answer = answers[quiz.city];
          const attraction = snapshot.attractions.find((item) => item.id === quiz.attractionId)!;
          return (
            <article
              key={quiz.city}
              className="rounded-2xl border border-border p-4"
              aria-label={`${quiz.city}知識題`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 lang="zh-Hant" className="font-bold">
                  {quiz.city}
                </h3>
                {earned && (
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">
                    {t("已獲知識徽章", "Badge earned")}
                  </span>
                )}
              </div>
              <p lang="zh-Hant" className="mt-3 text-sm font-semibold">
                {quiz.question}
              </p>
              {!earned && (
                <div className="mt-3 space-y-2">
                  {quiz.options.map((option, index) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={answer === index}
                      onClick={() => {
                        setAnswers((current) => ({ ...current, [quiz.city]: index }));
                        const next = awardBadge(badges, quiz.city, index);
                        if (next !== badges) persist(next);
                      }}
                      className="block min-h-11 w-full rounded-xl border border-border px-3 text-left text-sm"
                      lang="zh-Hant"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
              {!earned && answer !== undefined && (
                <p role="status" className="mt-3 text-sm text-amber-900">
                  {t(
                    "再試一次，可展開官方介紹找線索。",
                    "Try again. Expand the official description for a clue.",
                  )}
                </p>
              )}
              {earned && (
                <p
                  lang="zh-Hant"
                  className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm leading-relaxed"
                >
                  {quiz.explanation}
                </p>
              )}
              <details className="mt-3 text-xs leading-relaxed text-muted-foreground">
                <summary className="cursor-pointer py-2">
                  {t("題目來源：", "Question source: ")}
                  <span lang="zh-Hant">{attraction.name}</span>
                </summary>
                <p lang="zh-Hant" className="mt-2">
                  {attraction.description}
                </p>
                <p className="mt-2">ID: {quiz.attractionId}</p>
                <p>
                  {t("官方紀錄更新：", "Record updated: ")}
                  {attraction.updatedAt.slice(0, 10)}
                </p>
                <a
                  href={snapshot.metadata.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center text-primary"
                >
                  {t("觀光署資料集 7777", "Tourism dataset 7777")}
                </a>
              </details>
            </article>
          );
        })}
      </div>
      <button
        type="button"
        onClick={() => setResetOpen(true)}
        className="mt-4 min-h-11 text-sm text-muted-foreground"
      >
        {t("重置知識徽章", "Reset badges")}
      </button>
      {resetOpen && (
        <div
          role="alertdialog"
          aria-labelledby="badge-reset-title"
          className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-4"
        >
          <h3 id="badge-reset-title" className="text-sm font-bold">
            {t("清除本機的三城知識徽章？", "Clear this browser's city badges?")}
          </h3>
          <p className="mt-1 text-xs">{t("收藏清單會保留。", "Your favorites will be kept.")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              className="min-h-11 rounded-xl border border-border bg-white px-3 text-sm"
            >
              {t("保留徽章", "Keep badges")}
            </button>
            <button
              type="button"
              onClick={() => {
                persist([]);
                setAnswers({});
                setResetOpen(false);
              }}
              className="min-h-11 rounded-xl bg-primary px-3 text-sm font-semibold text-white"
            >
              {t("確認重置", "Confirm reset")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
