import { TaskTracker } from "@/routes/call";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";

/** Uses the actual task presenter and its action_ready / freshness safety gates. */
export function ScenarioTask({
  scenario,
  kind,
  onHome,
}: {
  scenario: string;
  kind: "return" | "powerbank";
  onHome: () => void;
}) {
  const navigate = useNavigate();
  const [started] = useState(() => new Date().toISOString());
  const [deadline] = useState(() => new Date(Date.now() + 60_000).toISOString());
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
  const rich = {
    db: {
      id: "preview-DED76C7A",
      status:
        scenario === "done"
          ? ("done" as const)
          : scenario === "failed"
            ? ("failed" as const)
            : scenario === "cancelled"
              ? ("cancelled" as const)
              : ("in_progress" as const),
      location_code: "E1",
      created_at: started,
      progress_state: states[scenario] ?? "navigating",
      expected_slot: 1,
      changed_slots: scenario === "wrong" ? [2] : [],
      unverified_slots: scenario === "paused" ? [1] : [],
      action_ready: !["preparing", "paused"].includes(scenario),
      action_deadline: ["serving", "wrong", "paused", "offline"].includes(scenario)
        ? deadline
        : null,
      result_note: scenario === "done" ? "Service point reached and slot 1 action confirmed" : null,
    },
    kind,
    summary: "Preview",
    extras: { orderNo: "DED76C7A", powerBankId: "PB-01" },
  };
  return (
    <TaskTracker
      rich={rich}
      loc={{ code: "E1", name: "左樓梯口", description: "預覽服務點" }}
      progressSynced={scenario !== "offline"}
      connectionLost={scenario === "offline"}
      onCancel={onHome}
      onDone={() => void navigate({ to: "/call", search: { location: "E1", demo: true } })}
    />
  );
}
