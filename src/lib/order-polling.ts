import type { ApiTask } from "./api";

export const ORDER_POLL_INTERVAL_MS = 1000;

/** One request at a time; retry connectivity failures, stop at an API terminal state. */
export function pollOrder({
  fetchOrder,
  onTask,
  onError,
}: {
  fetchOrder: (signal: AbortSignal) => Promise<ApiTask>;
  onTask: (task: ApiTask) => void;
  onError: () => void;
}) {
  let active = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  const refresh = async () => {
    controller = new AbortController();
    const timeout = setTimeout(() => controller?.abort(), 5000);
    let terminal = false;
    try {
      const task = await fetchOrder(controller.signal);
      if (!active) return;
      terminal = ["done", "failed", "cancelled"].includes(task.status);
      onTask(task);
    } catch {
      if (active) onError();
    } finally {
      clearTimeout(timeout);
      if (active && !terminal) timer = setTimeout(refresh, ORDER_POLL_INTERVAL_MS);
    }
  };
  void refresh();
  return () => {
    active = false;
    clearTimeout(timer);
    controller?.abort();
  };
}
