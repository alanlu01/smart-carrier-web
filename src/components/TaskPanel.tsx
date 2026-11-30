import { useState } from "react";
import {
  BatteryCharging,
  Bot,
  CloudUpload,
  LoaderCircle,
  ScanLine,
  WifiOff,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Copy,
  MapPin,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { tr, useLanguage } from "@/lib/i18n";

export type TaskPanelProps = {
  kind: "powerbank" | "return" | "shop" | "nav" | "callbot";
  orderNo: string;
  heading: string;
  detail: string;
  stage: number;
  progressState?: string | null;
  finished: boolean;
  failed: boolean;
  action: "operate" | "restore" | null;
  slot?: number | null;
  countdown: number | null;
  connectionLost: boolean;
  warning: boolean;
  unverifiedSlots?: number[];
  location: string;
  destination?: string;
  total?: number;
  resultNote?: string | null;
  bankId?: string;
  plan?: string;
  canCancel: boolean;
  onCancel: () => void;
  onDone: () => void;
};

export function TaskPanel(p: TaskPanelProps) {
  const { language } = useLanguage();
  const t = (zh: string, en: string) => (language === "en" ? en : zh);
  const [copied, setCopied] = useState(false);
  const stages = [
    "已送出需求",
    "已分配機器人",
    "機器人前往中",
    "機器人已抵達",
    "服務進行中",
    "任務完成",
  ];
  const kind = {
    powerbank: "行動電源租借",
    return: "歸還行動電源",
    shop: "商品訂單",
    nav: "場域導航",
    callbot: "呼叫機器人",
  }[p.kind];
  const showSlot = p.action === "operate" && p.slot != null && !p.connectionLost && !p.finished;
  const alert = p.failed || p.action === "restore" || p.connectionLost || p.warning;
  const success = p.finished && !p.failed;
  const motion = p.connectionLost
    ? "offline"
    : p.failed
      ? "failed"
      : success
        ? "complete"
        : p.action === "restore"
          ? "restore"
          : showSlot
            ? p.kind === "return"
              ? "insert"
              : "take"
            : alert
              ? "paused"
              : p.progressState === "verifying_action"
                ? "verify"
                : ["result_pending", "result_acked"].includes(p.progressState ?? "")
                  ? "sync"
                  : p.stage === 2
                    ? "travel"
                    : p.stage >= 3
                      ? "prepare"
                      : "wait";
  const MotionIcon =
    motion === "offline"
      ? WifiOff
      : success
        ? CheckCircle2
        : alert
          ? TriangleAlert
          : motion === "verify"
            ? ScanLine
            : motion === "sync"
              ? CloudUpload
              : motion === "prepare"
                ? LoaderCircle
                : motion === "wait"
                  ? Clock3
                  : Bot;
  const time =
    p.countdown == null
      ? "—"
      : `${Math.floor(p.countdown / 60)
          .toString()
          .padStart(2, "0")}:${(p.countdown % 60).toString().padStart(2, "0")}`;
  const completeTitle =
    p.kind === "return"
      ? t("歸還完成", "Return complete")
      : p.kind === "powerbank"
        ? t("租借完成", "Rental complete")
        : tr("任務完成");
  const copyOrder = async () => {
    try {
      await navigator.clipboard.writeText(p.orderNo);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section
      className={`fc-task ${alert ? "fc-task-alert" : ""}`}
      aria-label={t("任務追蹤", "Task tracking")}
      data-motion={motion}
    >
      <header className="fc-task-meta">
        <span className="fc-service-tag">{tr(kind)}</span>
        <button
          type="button"
          className="fc-order"
          onClick={copyOrder}
          aria-label={t("複製訂單編號", "Copy order number")}
        >
          #{p.orderNo} {copied ? <Check size={16} /> : <Copy size={16} />}
          <span className="sr-only" role="status">
            {copied ? t("已複製", "Copied") : ""}
          </span>
        </button>
      </header>

      <div className="fc-task-main" key={`${motion}-${p.stage}`}>
        {p.connectionLost && (
          <div role="alert" className="fc-notice">
            <TriangleAlert size={20} />
            {t(
              "連線中斷，保留最後狀態。請暫勿取還，恢復連線後將自動更新。",
              "Connection lost. Last known state is retained. Do not handle a slot until the connection returns.",
            )}
          </div>
        )}
        <div
          className={`fc-status-icon ${success ? "is-success" : alert ? "is-alert" : ""}`}
          aria-hidden="true"
        >
          <MotionIcon />
        </div>
        <div className="fc-task-copy" aria-live="polite" aria-atomic="true">
          <p className="fc-eyebrow">
            {success
              ? t("服務已完成", "ALL SET")
              : p.failed
                ? t("請確認任務狀態", "SERVICE UPDATE")
                : t("您的服務進度", "YOUR SERVICE")}
          </p>
          <h1>
            {success
              ? completeTitle
              : showSlot
                ? p.kind === "return"
                  ? t("請放入行動電源", "Insert your power bank")
                  : t("請取走行動電源", "Take your power bank")
                : tr(p.heading)}
          </h1>
          {p.detail && p.action !== "restore" && <p className="fc-task-detail">{tr(p.detail)}</p>}
          {success && (
            <p className="fc-task-detail">
              {p.kind === "return"
                ? t(
                    "行動電源已歸還，謝謝您的使用。",
                    "Your power bank has been returned. Thank you.",
                  )
                : t(
                    "本次服務已完成，可以返回服務首頁。",
                    "Your service is complete. You can return to the service home.",
                  )}
            </p>
          )}
        </div>

        {showSlot && (
          <div className="fc-operation" data-testid="slot-instruction">
            <div className="fc-operation-numbers">
              <div>
                <span>{t("指定槽位", "USE SLOT")}</span>
                <strong data-testid="slot-number">
                  <span className="fc-slot-motion" aria-hidden="true">
                    <BatteryCharging />
                    <i />
                  </span>
                  {p.slot}
                  <small>{t("號槽", "")}</small>
                </strong>
              </div>
              <div
                className={
                  p.countdown != null && p.countdown <= 30 ? "fc-clock is-urgent" : "fc-clock"
                }
              >
                <span>
                  <Clock3 size={16} />
                  {t("操作剩餘", "TIME LEFT")}
                </span>
                <strong data-testid="action-countdown">{time}</strong>
              </div>
            </div>
            <div className="fc-slot-row" aria-label={t("槽位編號", "Slot numbers")}>
              {[1, 2, 3].map((slot) => (
                <div key={slot} className={slot === p.slot ? "fc-slot is-selected" : "fc-slot"}>
                  <span>{slot}</span>
                  {slot === p.slot && <Check size={18} />}
                </div>
              ))}
            </div>
            <p className="fc-operation-note">
              {t("操作完成後，系統會自動確認。", "The system confirms your action automatically.")}
            </p>
          </div>
        )}

        {p.action === "restore" && (
          <div className="fc-notice fc-restore" role="alert">
            <TriangleAlert size={24} />
            <span>
              {p.detail
                ? tr(p.detail)
                : t(
                    "請先恢復誤動槽位，等候機器人確認後再依指示取還。",
                    "Restore the incorrectly handled slots first. Wait for confirmation before continuing.",
                  )}
            </span>
          </div>
        )}
        {p.warning && showSlot && (
          <p role="alert" className="fc-warning-text">
            {t(
              "操作即將逾時，請依指定槽位完成操作。",
              "Time is running out. Follow the slot instruction.",
            )}
          </p>
        )}
        {!!p.unverifiedSlots?.length && !p.finished && (
          <div role="status" className="fc-notice">
            {t("部分槽位狀態待確認", "Slots awaiting verification")} ·{" "}
            {p.unverifiedSlots.join("、")}
          </div>
        )}
        {!p.finished && p.stage === 2 && !p.action && !p.connectionLost && (
          <div className="fc-travel" aria-hidden="true">
            <span className="fc-route-dot" />
            <span className="fc-route-line" />
            <Bot size={32} />
            <span className="fc-route-line" />
            <MapPin size={24} />
          </div>
        )}

        {success && p.kind === "powerbank" && (
          <div className="fc-rental-receipt">
            <ShieldCheck size={22} />
            <span>
              {p.bankId ?? t("行動電源", "Power bank")}
              {p.plan ? ` · ${tr(p.plan)}` : ""}
              <br />
              {t(
                "歸還時請由首頁選擇「歸還行動電源」。",
                "To return, choose Return power bank on the service home.",
              )}
            </span>
          </div>
        )}
      </div>

      <footer className="fc-task-footer">
        {!p.finished && (
          <div
            className="fc-progress"
            aria-label={t(`第 ${p.stage + 1}／6 階段`, `Stage ${p.stage + 1} of 6`)}
          >
            <div className="fc-progress-bars" aria-hidden="true">
              {stages.map((_, i) => (
                <span key={i} className={i <= p.stage ? "is-complete" : ""} />
              ))}
            </div>
            <span>
              {t(`第 ${p.stage + 1}／6 階段`, `Stage ${p.stage + 1} of 6`)} · {tr(stages[p.stage])}
            </span>
          </div>
        )}
        {(p.finished || p.destination) && (
          <div className="fc-task-location">
            <MapPin size={18} />
            <span>{p.destination ?? p.location}</span>
            {success && (
              <span className="fc-confirmed">
                <Check size={16} />
                {t("已完成", "Confirmed")}
              </span>
            )}
          </div>
        )}
        {p.finished ? (
          <button type="button" className="fc-button fc-button-primary fc-full" onClick={p.onDone}>
            {tr("返回首頁")}
          </button>
        ) : p.canCancel ? (
          <button
            type="button"
            className="fc-button fc-button-outline fc-full"
            onClick={p.onCancel}
          >
            {tr("取消任務")}
          </button>
        ) : null}
        <details className="fc-task-history">
          <summary>
            {t("查看任務詳情與歷程", "Task details and history")}
            <ChevronDown size={18} />
          </summary>
          <ol>
            {stages.map((stage, i) => (
              <li key={stage} aria-current={!p.finished && i === p.stage ? "step" : undefined}>
                <span>{i < p.stage || success ? "✓" : i + 1}</span>
                {tr(stage)}
              </li>
            ))}
          </ol>
          <p>
            {tr("服務位置")}：{p.location}
          </p>
          {p.total != null && (
            <p>
              {tr("訂單金額")}：NT$ {p.total}
            </p>
          )}
          {p.resultNote && (
            <p className="fc-raw-note">
              {t("系統紀錄", "System record")}：{p.resultNote}
            </p>
          )}
        </details>
      </footer>
    </section>
  );
}
