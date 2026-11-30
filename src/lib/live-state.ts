import type { ApiRobotSlotStatus, ApiTask } from "./api";

export function usableSlot(slot: ApiRobotSlotStatus) {
  return slot.enabled && slot.sensor_ok && !["unknown", "disabled"].includes(slot.status);
}

export function slotChargeLabel(slot: ApiRobotSlotStatus): string {
  if (!usableSlot(slot)) return "不可用";
  if (slot.status === "low") return "充電中";
  if (slot.status === "empty") return "空槽";
  return slot.status === "full" ? "推估已充飽" : "推估可租借";
}

export function isTerminal(status: string) {
  return ["done", "failed", "cancelled"].includes(status);
}

export function deadlineSeconds(deadline: string | null | undefined, now = Date.now()) {
  if (!deadline) return null;
  const timestamp = Date.parse(deadline);
  return Number.isFinite(timestamp) ? Math.max(0, Math.ceil((timestamp - now) / 1000)) : null;
}

export function powerBankAction(
  task: Pick<ApiTask, "status" | "action_ready" | "unverified_slots"> &
    Partial<Pick<ApiTask, "progress_state" | "cancel_requested_at" | "expected_slot">>,
) {
  if (task.status !== "in_progress" || task.cancel_requested_at) return null;
  if (task.progress_state === "arrived") return "preparing";
  if (!["waiting_action", "wrong_slot", "verifying_action"].includes(task.progress_state ?? "")) {
    return null;
  }
  if (
    task.action_ready === false ||
    (task.expected_slot != null && task.unverified_slots?.includes(task.expected_slot))
  ) {
    return "paused";
  }
  if (task.progress_state === "verifying_action") return "verifying";
  if (task.progress_state === "wrong_slot") return "restore";
  return task.expected_slot == null ? "preparing" : "operate";
}

export function taskProgressLabel(
  task: Pick<ApiTask, "status" | "progress_state" | "cancel_requested_at">,
) {
  if (task.status === "done") return "任務完成";
  if (task.status === "failed") return "任務失敗";
  if (task.status === "cancelled") return "任務已取消";
  if (task.cancel_requested_at) return "等待機器人安全停止";
  const labels: Record<string, string> = {
    queued_on_robot: "已由機器人接單，等待執行",
    task_accepted: "機器人已接受任務",
    precheck: "執行前檢查",
    navigating: "機器人前往中",
    arrived: "機器人已抵達",
    waiting_action: "等待取走／放入行動電源",
    wrong_slot: "操作槽位錯誤",
    verifying_action: "正在確認實體操作",
    result_pending: "正在同步訂單結果",
    result_acked: "正在確認訂單結果",
    recovery_required: "任務需要安全復原",
  };
  return (
    labels[task.progress_state ?? ""] ??
    (task.status === "in_progress" ? labels.queued_on_robot : "等待接單")
  );
}

// Offer manual intervention only after a safety-stop request has waited a full minute.
export const FORCE_FINALIZE_WAIT_MS = 60_000;
export function canOfferForceFinalize(
  task: Pick<ApiTask, "status" | "cancel_requested_at">,
  now = Date.now(),
) {
  if (task.status !== "in_progress" || !task.cancel_requested_at) return false;
  const requested = Date.parse(task.cancel_requested_at);
  return Number.isFinite(requested) && now - requested >= FORCE_FINALIZE_WAIT_MS;
}
