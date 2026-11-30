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
    meta: [{ title: "FlowCharge 操作體驗" }, { name: "robots", content: "noindex" }],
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
        <div className="fc-compact-location">
          {t("E1 左樓梯口", "E1 Staircase")}
          <span>{t("服務可用", "Service available")}</span>
        </div>
        <ScenarioTask
          key={`${scenario}-${kind}-${generation}`}
          scenario={scenario}
          kind={kind}
          onHome={() => setScenario("done")}
        />
        <details className="fc-scenario-controls">
          <summary>{t("切換操作情境", "Choose an interaction")}</summary>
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
      </div>
    </main>
  );
}
