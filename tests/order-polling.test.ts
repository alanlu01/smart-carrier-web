import assert from "node:assert/strict";
import test from "node:test";
import { pollOrder } from "../src/lib/order-polling.ts";
import type { ApiTask } from "../src/lib/api.ts";

const task = (status: ApiTask["status"], state = "waiting_action") =>
  ({ id: "order-1", status, progress_state: state }) as ApiTask;
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

for (const status of ["done", "failed", "cancelled"] as const) {
  test(`poll every second and stop immediately on ${status}`, async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    let calls = 0;
    const seen: string[] = [];
    const stop = pollOrder({
      fetchOrder: async () => task(++calls === 1 ? "in_progress" : status),
      onTask: (order) => seen.push(order.status),
      onError: () => assert.fail("unexpected error"),
    });
    await flush();
    t.mock.timers.tick(999);
    await flush();
    assert.equal(calls, 1);
    t.mock.timers.tick(1);
    await flush();
    assert.equal(calls, 2);
    t.mock.timers.tick(10_000);
    await flush();
    assert.equal(calls, 2);
    assert.deepEqual(seen, ["in_progress", status]);
    stop();
  });
}

test("network failure preserves last order and recovers; wrong-slot clearing reaches UI", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0;
  let errors = 0;
  const seen: string[] = [];
  const stop = pollOrder({
    fetchOrder: async () => {
      calls++;
      if (calls === 2) throw new Error("hotspot disconnected");
      return task("in_progress", calls === 1 ? "wrong_slot" : "waiting_action");
    },
    onTask: (order) => seen.push(order.progress_state!),
    onError: () => errors++,
  });
  await flush();
  t.mock.timers.tick(1000);
  await flush();
  assert.deepEqual(seen, ["wrong_slot"]);
  assert.equal(errors, 1);
  t.mock.timers.tick(1000);
  await flush();
  assert.deepEqual(seen, ["wrong_slot", "waiting_action"]);
  stop();
  t.mock.timers.tick(10_000);
  await flush();
  assert.equal(calls, 3);
});

test("hung requests time out and do not overlap; disposal ignores stale results", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0;
  let errors = 0;
  const stop = pollOrder({
    fetchOrder: (signal) => {
      calls++;
      return new Promise((_resolve, reject) =>
        signal.addEventListener("abort", () => reject(new Error("aborted"))),
      );
    },
    onTask: () => assert.fail("unexpected task"),
    onError: () => errors++,
  });
  t.mock.timers.tick(4999);
  await flush();
  assert.equal(calls, 1);
  t.mock.timers.tick(1);
  await flush();
  assert.equal(errors, 1);
  t.mock.timers.tick(1000);
  await flush();
  assert.equal(calls, 2);
  stop();
  await flush();
  assert.equal(errors, 1);
});
