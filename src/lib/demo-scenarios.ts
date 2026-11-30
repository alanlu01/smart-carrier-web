import { createDemoTask, getDemoState, updateDemoState, type DemoTask } from "./demo-mode";

export const demoScenarios = [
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

export function demoProgress(task: DemoTask) {
  const scenario = task.scenario;
  const states: Record<string, string> = {
    moving: "navigating",
    preparing: "arrived",
    serving: "waiting_action",
    wrong: "wrong_slot",
    paused: "waiting_action",
    verifying: "verifying_action",
    syncing: "result_pending",
    done: "result_acked",
    offline: "waiting_action",
    failed: "navigating",
    cancelled: "navigating",
  };
  return {
    id: task.id,
    status: task.status,
    location_code: task.locationCode,
    created_at: task.createdAt,
    progress_state: scenario ? states[scenario] : undefined,
    expected_slot: task.expectedSlot ?? 1,
    changed_slots: scenario === "wrong" ? [task.expectedSlot === 2 ? 1 : 2] : [],
    unverified_slots: scenario === "paused" ? [task.expectedSlot ?? 1] : [],
    action_ready: !["preparing", "paused"].includes(scenario ?? ""),
    action_deadline:
      scenario && ["serving", "wrong", "paused", "offline"].includes(scenario)
        ? task.actionDeadline
        : undefined,
    result_note:
      scenario === "done"
        ? `Service point reached and slot ${task.expectedSlot ?? 1} action confirmed`
        : undefined,
  };
}

export function selectDemoScenario(
  id: string | null,
  scenario: string,
  kind: "return" | "powerbank",
  locationCode: string,
) {
  if (!demoScenarios.some((item) => item[0] === scenario)) return null;
  const existing = getDemoState().tasks.find((task) => task.id === id && task.kind === kind);
  const task =
    existing ??
    createDemoTask({
      kind,
      locationCode,
      summary: kind === "return" ? "歸還行動電源" : "行動電源租借",
    });
  const state = updateDemoState((state) => {
    const current = state.tasks.find((item) => item.id === task.id)!;
    current.scenario = scenario;
    const slotIndex = state.slots.findIndex(
      (slot) => slot.status === (kind === "return" ? "empty" : "available"),
    );
    current.expectedSlot = slotIndex >= 0 ? slotIndex + 1 : (current.expectedSlot ?? 1);
    current.actionDeadline = new Date(Date.now() + 60_000).toISOString();
    current.status =
      scenario === "done"
        ? "done"
        : scenario === "failed"
          ? "failed"
          : scenario === "cancelled"
            ? "cancelled"
            : "in_progress";
    current.stage =
      scenario === "done"
        ? "completed"
        : scenario === "moving"
          ? "moving"
          : scenario === "preparing"
            ? "arrived"
            : "serving";
    current.robotId = state.robot.id;
    current.updatedAt = new Date().toISOString();
    state.robot.mode =
      scenario === "done" ? "idle" : scenario === "moving" ? "dispatching" : "arrived";
    state.robot.targetCode = current.status === "in_progress" ? locationCode : null;
    state.robot.lastEvent = demoScenarios.find((item) => item[0] === scenario)![1];
  });
  return state.tasks.find((item) => item.id === task.id)!;
}
