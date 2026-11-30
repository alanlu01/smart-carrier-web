import { Link } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { demoScenarios } from "@/lib/demo-scenarios";

export function DemoControls(p: {
  kind: "return" | "powerbank";
  scenario?: string;
  onKind: (kind: "return" | "powerbank") => void;
  onScenario: (scenario: string) => void;
  onResetTimer: () => void;
  onHome: () => void;
}) {
  const { language } = useLanguage();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  return (
    <details className="fc-scenario-controls" data-testid="demo-controls">
      <summary>{t("切換操作情境", "Choose an interaction")}</summary>
      <div className="fc-segmented">
        {(["return", "powerbank"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={p.kind === kind}
            onClick={() => p.onKind(kind)}
          >
            {kind === "return" ? t("歸還", "Return") : t("租借", "Rent")}
          </button>
        ))}
      </div>
      <div className="fc-scenario-options">
        {demoScenarios.map(([id, zh, en]) => (
          <button
            key={id}
            type="button"
            aria-pressed={p.scenario === id}
            onClick={() => p.onScenario(id)}
          >
            {t(zh, en)}
          </button>
        ))}
      </div>
      <button type="button" className="fc-reset" disabled={!p.scenario} onClick={p.onResetTimer}>
        <RotateCcw size={16} />
        {t("重設倒數", "Reset timer")}
      </button>
      <div className="fc-demo-links">
        <button type="button" onClick={p.onHome}>
          {t("回到服務選單", "Service menu")}
        </button>
        <Link to="/admin" search={{ demo: true }} target="_blank">
          {t("體驗後台", "Experience console")}
        </Link>
      </div>
    </details>
  );
}
