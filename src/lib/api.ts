import { liveRequestsAllowed } from "./preview";
export type TaskStatus = "pending" | "in_progress" | "done" | "cancelled" | "failed";
export type TaskType = "borrow" | "return" | "delivery" | "navigation" | "callbot";

export type ApiLocation = {
  code: string;
  name: string;
  description: string | null;
  floor: string | null;
  x: number | null;
  y: number | null;
  yaw: number | null;
};

export type ApiTask = {
  id: string;
  location_code: string;
  task_type: TaskType;
  status: TaskStatus;
  note: string | null;
  result_note: string | null;
  power_bank_id: string | null;
  required_charge: number | null;
  quantity: number;
  robot_id: string | null;
  created_at: string;
  updated_at: string | null;
  assigned_at: string | null;
  completed_at: string | null;
  cancel_requested_at: string | null;
  cancel_reason: string | null;
  warning: boolean;
  progress_state: string | null;
  progress_message: string | null;
  expected_slot: number | null;
  changed_slot: number | null;
  changed_slots: number[];
  action_ready?: boolean | null;
  unverified_slots?: number[] | null;
  action_deadline: string | null;
  progress_event_id: string | null;
  progress_updated_at: string | null;
};

export type ApiRobotSlotStatus = {
  slot: number;
  bank_id: string | null;
  status: "empty" | "low" | "ready" | "full" | "unknown" | "disabled";
  enabled: boolean;
  voltage: number | null;
  current: number | null;
  charge: number | null;
  sensor_ok: boolean;
  updated_at: string | null;
};

export type ApiRobotStatus = {
  id: string;
  online: boolean;
  mode: string;
  battery: number | null;
  location_code: string | null;
  x: number | null;
  y: number | null;
  yaw: number | null;
  last_seen_at: string;
  current_task_id: string | null;
  claimed_task_ids: string[];
  slots: ApiRobotSlotStatus[];
};

export type CreateOrderInput = {
  location_code: string;
  task_type: TaskType;
  note?: string;
  power_bank_id?: string;
  required_charge?: number;
  quantity?: number;
};

const DEFAULT_API_BASE_URL = "https://api.138-2-34-203.sslip.io";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!liveRequestsAllowed(path, init?.method ?? "GET", headers.has("Authorization")))
    throw new ApiError("Demo routes only allow administrator authentication", 0);
  headers.set("Accept", "application/json");
  if (init?.body) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
      signal: init?.signal ?? AbortSignal.timeout(10000),
    });
  } catch (error) {
    throw new ApiError(error instanceof Error ? error.message : "Unable to reach the service", 0);
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { detail?: string } | null;
    const retryAfterHeader = response.headers.get("Retry-After");
    const retryAfter = retryAfterHeader ? Number.parseInt(retryAfterHeader, 10) : null;
    throw new ApiError(
      body?.detail || `Request failed (${response.status})`,
      response.status,
      Number.isFinite(retryAfter) ? retryAfter : null,
    );
  }

  return (await response.json()) as T;
}

export function listLocations(): Promise<ApiLocation[]> {
  return request("/api/v1/locations");
}

export type LocationInput = {
  name: string;
  description: string | null;
  floor: string;
  x: number;
  y: number;
  yaw: number;
};

export function createLocation(
  input: LocationInput & { code: string },
  adminToken: string,
): Promise<ApiLocation> {
  return request("/api/v1/admin/locations", {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify(input),
  });
}

export function editLocation(
  code: string,
  input: LocationInput,
  adminToken: string,
): Promise<ApiLocation> {
  return request(`/api/v1/admin/locations/${encodeURIComponent(code)}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify(input),
  });
}

export function deleteLocation(code: string, adminToken: string): Promise<{ ok: boolean }> {
  return request(`/api/v1/admin/locations/${encodeURIComponent(code)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
}

export function getRobotStatus(robotId = "R1"): Promise<ApiRobotStatus> {
  return request(`/api/v1/robots/${encodeURIComponent(robotId)}/status`);
}

export function loginAdmin(password: string): Promise<{
  access_token: string;
  token_type: "bearer";
  expires_in: number;
}> {
  return request("/api/v1/admin/login", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export function listOrders(adminToken: string, limit = 200): Promise<ApiTask[]> {
  return request(`/api/v1/admin/orders?limit=${limit}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
}

export function getOrder(taskId: string, signal?: AbortSignal): Promise<ApiTask> {
  return request(`/api/v1/orders/${encodeURIComponent(taskId)}`, { signal });
}

export function subscribeToOrder(
  taskId: string,
  onTask: (task: ApiTask) => void,
  onError: () => void,
) {
  if (!liveRequestsAllowed()) {
    queueMicrotask(onError);
    return () => undefined;
  }
  const source = new EventSource(
    `${API_BASE_URL}/api/v1/orders/${encodeURIComponent(taskId)}/events`,
  );
  let timer: ReturnType<typeof setTimeout>;
  const close = () => {
    clearTimeout(timer);
    source.close();
  };
  const fail = () => {
    close();
    onError();
  };
  const resetTimeout = () => {
    clearTimeout(timer);
    timer = setTimeout(fail, 5000);
  };
  source.onmessage = (event) => {
    let task: ApiTask;
    try {
      task = JSON.parse(event.data);
    } catch {
      fail();
      return;
    }
    resetTimeout();
    if (["done", "failed", "cancelled"].includes(task.status)) close();
    onTask(task);
  };
  source.addEventListener("keepalive", resetTimeout);
  source.onerror = fail;
  resetTimeout();
  return close;
}

export function createOrder(input: CreateOrderInput): Promise<ApiTask> {
  return request("/api/v1/orders", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function cancelOrder(taskId: string): Promise<{ ok: boolean }> {
  return request(`/api/v1/orders/${encodeURIComponent(taskId)}/cancel`, { method: "POST" });
}

export function forceCancelOrder(
  taskId: string,
  adminToken: string,
): Promise<{ ok: boolean; outcome: "cancelled" | "cancellation_requested" }> {
  return request(`/api/v1/admin/orders/${encodeURIComponent(taskId)}/force-cancel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ reason: "Cancelled from admin console" }),
  });
}

export function forceFinalizeOrder(
  taskId: string,
  adminToken: string,
  operatorConfirmedStopped: boolean,
): Promise<{ ok: boolean; outcome: "cancelled" }> {
  if (operatorConfirmedStopped !== true) {
    return Promise.reject(new Error("Operator must visually confirm the robot has stopped"));
  }
  return request(`/api/v1/admin/orders/${encodeURIComponent(taskId)}/force-finalize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      reason: "Operator confirmed robot stopped",
      operator_confirmed_stopped: true,
    }),
  });
}
