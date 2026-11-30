import assert from "node:assert/strict";
import test from "node:test";
import {
  deadlineSeconds,
  isTerminal,
  powerBankAction,
  slotChargeLabel,
  taskProgressLabel,
  usableSlot,
} from "../src/lib/live-state.ts";
import type { ApiRobotSlotStatus } from "../src/lib/api.ts";

const slot = (overrides: Partial<ApiRobotSlotStatus>): ApiRobotSlotStatus => ({
  slot: 3,
  bank_id: "PB-03",
  status: "full",
  enabled: true,
  sensor_ok: true,
  charge: null,
  voltage: null,
  current: null,
  updated_at: null,
  ...overrides,
});

test("all three slots follow heartbeat availability and unknown charge is never zero", () => {
  assert.equal(usableSlot(slot({})), true);
  assert.equal(usableSlot(slot({ enabled: false })), false);
  assert.equal(usableSlot(slot({ sensor_ok: false })), false);
  assert.equal(slotChargeLabel(slot({})), "推估已充飽");
  assert.equal(slotChargeLabel(slot({ status: "empty" })), "空槽");
  assert.equal(slotChargeLabel(slot({ status: "low", charge: 42 })), "充電中");
  assert.equal(slotChargeLabel(slot({ status: "ready", charge: 90 })), "推估可租借");
  assert.equal(slotChargeLabel(slot({ status: "unknown" })), "不可用");
});

test("deadline countdown does not decide terminal status", () => {
  assert.equal(deadlineSeconds("2026-09-08T00:01:00Z", Date.parse("2026-09-08T00:00:30Z")), 30);
  assert.equal(deadlineSeconds("2026-09-08T00:01:00Z", Date.parse("2026-09-08T00:01:01Z")), 0);
  assert.equal(deadlineSeconds("invalid"), null);
  assert.equal(isTerminal("in_progress"), false);
  for (const status of ["done", "failed", "cancelled"]) assert.equal(isTerminal(status), true);
});

test("queue, sync and safe cancellation stay distinct from completion", () => {
  const task = {
    status: "in_progress" as const,
    progress_state: "queued_on_robot",
    cancel_requested_at: null,
  };
  assert.equal(taskProgressLabel(task), "已由機器人接單，等待執行");
  assert.equal(
    taskProgressLabel({ ...task, progress_state: "result_pending" }),
    "正在同步訂單結果",
  );
  assert.equal(
    taskProgressLabel({ ...task, cancel_requested_at: "2026-09-08T00:00:00Z" }),
    "等待機器人安全停止",
  );
  assert.equal(taskProgressLabel({ ...task, status: "done" }), "任務完成");
});

test("slot guidance obeys the current progress, readiness and target health", () => {
  const waiting = {
    status: "in_progress" as const,
    progress_state: "waiting_action",
    expected_slot: 1,
  };
  assert.equal(powerBankAction(waiting), "operate");
  assert.equal(powerBankAction({ ...waiting, action_ready: false }), "paused");
  const ready = { ...waiting, action_ready: true };
  assert.equal(powerBankAction({ ...ready, unverified_slots: [2, 3] }), "operate");
  assert.equal(powerBankAction({ ...ready, unverified_slots: [1] }), "paused");
  assert.equal(powerBankAction({ ...ready, expected_slot: null }), "preparing");
  assert.equal(powerBankAction({ ...ready, progress_state: "arrived" }), "preparing");
  assert.equal(powerBankAction({ ...ready, progress_state: "wrong_slot" }), "restore");
  assert.equal(powerBankAction({ ...ready, progress_state: "verifying_action" }), "verifying");
  assert.equal(powerBankAction({ ...ready, progress_state: "result_acked" }), null);
  assert.equal(powerBankAction({ ...ready, cancel_requested_at: "2026-11-30T08:00:00Z" }), null);
  for (const status of ["pending", "failed", "cancelled", "done"] as const) {
    assert.equal(powerBankAction({ ...ready, status }), null);
  }
});

test("manual finalize appears only after a minute of waiting for safe stop", async () => {
  const { canOfferForceFinalize } = await import("../src/lib/live-state.ts");
  const now = Date.parse("2026-09-15T00:01:00Z");
  assert.equal(
    canOfferForceFinalize(
      { status: "in_progress", cancel_requested_at: "2026-09-15T00:00:00Z" },
      now,
    ),
    true,
  );
  assert.equal(
    canOfferForceFinalize(
      { status: "in_progress", cancel_requested_at: "2026-09-15T00:00:01Z" },
      now,
    ),
    false,
  );
  assert.equal(
    canOfferForceFinalize({ status: "in_progress", cancel_requested_at: null }, now),
    false,
  );
  assert.equal(
    canOfferForceFinalize({ status: "in_progress", cancel_requested_at: "invalid" }, now),
    false,
  );
  for (const status of ["done", "failed", "cancelled", "pending"] as const) {
    assert.equal(
      canOfferForceFinalize({ status, cancel_requested_at: "2026-09-15T00:00:00Z" }, now),
      false,
    );
  }
});
