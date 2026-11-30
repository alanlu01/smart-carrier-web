import { test, expect } from "@playwright/test";

test("redesigned tracker follows streamed readiness, wrong-slot recovery and cloud confirmation", async ({
  page,
  request,
}) => {
  const api = "http://127.0.0.1:8766";
  const created = await request.post(`${api}/api/v1/orders`, {
    data: { location_code: "E1", task_type: "return" },
  });
  const order = await created.json();
  await request.post(`${api}/qa/config`, { data: { order_stream: true } });
  const progress = (data: Record<string, unknown>) => request.post(`${api}/qa/progress`, { data });
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/") && r.method() === "POST") writes.push(r.url());
  });
  await progress({
    status: "in_progress",
    progress_state: "navigating",
    expected_slot: 1,
    action_ready: true,
  });
  await page.addInitScript(
    (order) =>
      sessionStorage.setItem(
        "carrier-active-order",
        JSON.stringify({
          db: order,
          kind: "return",
          summary: "Local mock regression",
          extras: { orderNo: order.id.slice(0, 8) },
        }),
      ),
    order,
  );
  await page.goto("./#/call?location=E1");
  const guide = page.getByTestId("slot-instruction");
  await expect(page.locator(".fc-travel")).toBeVisible();
  const card = page.locator(".fc-tracker-card");
  const initialFrame = (await card.boundingBox())!;
  const story = page.locator(".fc-venue-ticker");
  await expect(story).toBeVisible();
  const storyBox = (await story.boundingBox())!;
  expect(storyBox.y - initialFrame.y - initialFrame.height).toBe(16);
  await page.screenshot({ path: "test-results/preview-live-travel.png", animations: "disabled" });
  await progress({ progress_state: "arrived" });
  await expect(page.getByRole("heading", { name: "已抵達，準備槽位中，請暫勿取還" })).toBeVisible();
  await expect(guide).toHaveCount(0);
  await progress({
    progress_state: "waiting_action",
    expected_slot: 1,
    action_ready: true,
    unverified_slots: [],
    seconds: 45,
  });
  await expect(guide).toBeVisible();
  expect((await card.boundingBox())!.height).toBe(initialFrame.height);
  await expect(page.getByTestId("action-countdown")).toBeVisible();
  await progress({ action_ready: false, progress_message: "目標槽供電異常，請暫勿操作" });
  await expect(guide).toHaveCount(0);
  await expect(page.getByText("目標槽供電異常，請暫勿操作")).toBeVisible();
  await progress({ action_ready: true, unverified_slots: [1] });
  await expect(page.getByText("部分槽位狀態待確認", { exact: false })).toBeVisible();
  await expect(guide).toHaveCount(0);
  await progress({ action_ready: true, unverified_slots: [] });
  await expect(guide).toBeVisible();
  await progress({ progress_state: "wrong_slot", changed_slots: [2, 3], unverified_slots: [3] });
  await expect(page.getByRole("alert")).toContainText("2 號槽恢復原狀");
  await expect(guide).toHaveCount(0);
  await progress({ progress_state: "verifying_action", action_ready: true, unverified_slots: [] });
  await expect(page.getByRole("heading", { name: "正在確認實體操作" })).toBeVisible();
  await expect(guide).toHaveCount(0);
  await progress({ progress_state: "result_pending" });
  await expect(page.getByRole("heading", { name: "正在同步訂單結果" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "歸還完成" })).toHaveCount(0);
  await progress({ progress_state: "result_acked" });
  await expect(page.getByRole("heading", { name: "正在確認訂單結果" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "歸還完成" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "正在確認訂單結果" })).toBeVisible();
  await progress({
    status: "done",
    result_note: "Service point reached and slot 1 action confirmed",
  });
  await expect(page.getByRole("heading", { name: "歸還完成" })).toBeVisible();
  expect((await card.boundingBox())!.height).toBe(initialFrame.height);
  await expect(story).toBeVisible();
  await expect(page.getByRole("button", { name: "返回首頁", exact: true })).toBeInViewport();
  expect(writes).toEqual([]);
  await request.post(`${api}/qa/config`, { data: { order_stream: false } });
});
