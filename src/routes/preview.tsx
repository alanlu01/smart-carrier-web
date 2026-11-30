import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { z } from "zod";
import { LanguageToggle, useLanguage } from "@/lib/i18n";
import { ScenarioTask } from "@/components/ScenarioTask";

export const Route = createFileRoute("/preview")({
  validateSearch: z.object({ scenario: z.string().optional() }),
  component: Preview,
  head: () => ({
    meta: [{ title: "FlowCharge 新版操作情境預覽" }, { name: "robots", content: "noindex" }],
  }),
});

const scenarios = [
  ["moving", "前往中", "On the way"],
  ["preparing", "準備槽位", "Preparing"],
  ["serving", "到站取放", "Handle slot"],
  ["wrong", "錯槽", "Wrong slot"],
  ["paused", "供電待確認", "Slot paused"],
  ["verifying", "驗證中", "Verifying"],
  ["syncing", "同步中", "Syncing"],
  ["done", "完成", "Complete"],
  ["offline", "斷線", "Offline"],
  ["failed", "失敗", "Failed"],
  ["cancelled", "取消", "Cancelled"],
] as const;

function Preview() {
  const { scenario: query } = Route.useSearch();
  const { language } = useLanguage();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  const [scenario, setScenario] = useState(
    scenarios.some((s) => s[0] === query) ? query! : "serving",
  );
  const [kind, setKind] = useState<"return" | "powerbank">("return");
  const [generation, setGeneration] = useState(0);
  return (
    <main className="fc-scenario-page">
      <div className="fc-phone-shell">
        <header className="fc-phone-top">
          <Link to="/">
            <ArrowLeft size={18} />
            FlowCharge
          </Link>
          <LanguageToggle />
        </header>
        <div className="fc-preview-label">
          {t("新版介面預覽・模擬情境", "UI PREVIEW · SIMULATED")}
        </div>
        <div className="fc-compact-location">
          {t("E1 左樓梯口", "E1 Staircase")}
          <span>{t("僅供預覽", "Preview only")}</span>
        </div>
        <ScenarioTask
          key={`${scenario}-${kind}-${generation}`}
          scenario={scenario}
          kind={kind}
          onHome={() => setScenario("done")}
        />
        <details className="fc-scenario-controls">
          <summary>{t("切換預覽情境", "Choose a preview scenario")}</summary>
          <div className="fc-segmented">
            <button
              type="button"
              aria-pressed={kind === "return"}
              onClick={() => setKind("return")}
            >
              {t("歸還", "Return")}
            </button>
            <button
              type="button"
              aria-pressed={kind === "powerbank"}
              onClick={() => setKind("powerbank")}
            >
              {t("租借", "Rent")}
            </button>
          </div>
          <div className="fc-scenario-options">
            {scenarios.map(([id, zh, en]) => (
              <button
                type="button"
                key={id}
                aria-pressed={id === scenario}
                onClick={() => setScenario(id)}
              >
                {t(zh, en)}
              </button>
            ))}
          </div>
          <button type="button" className="fc-reset" onClick={() => setGeneration((n) => n + 1)}>
            <RotateCcw size={16} />
            {t("重設倒數", "Reset timer")}
          </button>
        </details>
        <p className="fc-preview-disclaimer">
          {t(
            "所有情境皆為模擬，不會控制實體機器人。",
            "All scenarios are simulated. No physical robot is controlled.",
          )}
        </p>
      </div>
    </main>
  );
}
