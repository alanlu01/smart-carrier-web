import { test, expect, type Page } from "@playwright/test";

const initial = {
  code: "A1",
  name: "右樓梯口",
  description: null,
  floor: "3F",
  x: 7.8,
  y: -6.6,
  yaw: 0,
};

async function setup(page: Page) {
  const locations = [{ ...initial }];
  const writes: { method: string; code: string; body: Record<string, unknown> | null }[] = [];
  const config = { error: 0 };
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    const send = (body: unknown, status = 200) => route.fulfill({ status, json: body });
    if (path === "/api/v1/admin/login")
      return send({ access_token: "qa-session", expires_in: 1800 });
    if (path === "/api/v1/admin/orders") return send([]);
    if (path === "/api/v1/robots/R1/status")
      return send({
        id: "R1",
        online: false,
        mode: "idle",
        battery: null,
        x: null,
        y: null,
        yaw: null,
        location_code: null,
        current_task_id: null,
        last_seen_at: "2026-10-12T05:00:00Z",
        slots: [],
        claimed_task_ids: [],
      });
    if (path === "/api/v1/locations") return send(locations);
    if (path.startsWith("/api/v1/admin/locations")) {
      expect(request.headers().authorization).toBe("Bearer qa-session");
      const body = method === "DELETE" ? null : request.postDataJSON();
      const code = method === "POST" ? body.code : path.split("/").at(-1);
      writes.push({ method, code, body });
      if (config.error === -1) return route.abort();
      if (config.error)
        return send({ detail: "此地點有待處理或執行中的訂單，暫時無法修改或刪除。" }, config.error);
      if (method === "POST") {
        if (locations.some((item) => item.code === code))
          return send({ detail: "地點代碼已使用，請選擇其他代碼。" }, 409);
        locations.push(body);
        return send(body, 201);
      }
      const index = locations.findIndex((item) => item.code === code);
      if (index < 0) return send({ detail: "找不到地點。" }, 404);
      if (method === "PATCH") {
        locations[index] = { code, ...body };
        return send(locations[index]);
      }
      locations.splice(index, 1);
      return send({ ok: true });
    }
    return send({}, 404);
  });
  await page.goto("./#/admin");
  await page.getByLabel("管理員密碼").fill("qa-password");
  await page.getByRole("button", { name: "登入管理後台", exact: true }).click();
  await page.getByRole("button", { name: "地點管理", exact: true }).click();
  await expect(page.locator('[data-location-code="A1"]')).toBeVisible();
  return { locations, writes, config };
}

async function fillLocation(page: Page, code = "t1") {
  await page.getByLabel("代碼（英數字）").fill(code);
  await page.getByLabel("名稱", { exact: true }).fill("測試服務點");
  await page.getByLabel("樓層", { exact: true }).fill("3F");
  await page.getByLabel("X", { exact: true }).fill("-1.25");
  await page.getByLabel("Y", { exact: true }).fill("5.18");
  await page.getByLabel("朝向 yaw（弧度）").fill("1.57");
}

test("authenticated add, edit, delete, QR refresh and mobile layout", async ({ page }) => {
  const { locations, writes } = await setup(page);
  await fillLocation(page);
  await page.getByRole("button", { name: "新增", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("地點已新增。");
  await expect(page.locator('[data-location-code="T1"]')).toContainText(
    "X: -1.25 · Y: 5.18 · yaw: 1.57",
  );
  expect(writes[0].body).toMatchObject({ code: "T1", x: -1.25, y: 5.18, yaw: 1.57 });
  await page.getByRole("button", { name: "QR Code", exact: true }).click();
  await expect(page.getByText("測試服務點", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "地點管理", exact: true }).click();
  await page.getByRole("button", { name: "編輯地點 T1", exact: true }).click();
  await expect(page.getByLabel("代碼（英數字）")).toBeDisabled();
  await page.getByLabel("名稱", { exact: true }).fill("修改後服務點");
  await page.getByLabel("Y", { exact: true }).fill("-0.3");
  await page.getByRole("button", { name: "儲存變更", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("地點已更新。");
  expect(writes[1].body).toMatchObject({ name: "修改後服務點", y: -0.3 });
  expect(writes[1].body).not.toHaveProperty("code");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/admin-locations-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: "test-results/admin-locations-desktop.png", fullPage: true });
  await page.getByRole("button", { name: "刪除地點 T1", exact: true }).click();
  expect(writes).toHaveLength(2);
  await page.getByRole("dialog").getByRole("button", { name: "取消", exact: true }).click();
  expect(writes).toHaveLength(2);
  await page.getByRole("button", { name: "刪除地點 T1", exact: true }).click();
  await page.getByRole("button", { name: "確認刪除", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("地點已刪除。");
  await expect(page.locator('[data-location-code="T1"]')).toHaveCount(0);
  expect(locations).toEqual([initial]);
  expect(writes.map((item) => item.method)).toEqual(["POST", "PATCH", "DELETE"]);
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.getByRole("heading", { name: "Add location", exact: true })).toBeVisible();
});

test("duplicate code, active orders, failed connection and expiry preserve saved data", async ({
  page,
}) => {
  const { config, writes } = await setup(page);
  await fillLocation(page, "a1");
  await page.getByRole("button", { name: "新增", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("地點代碼已使用，請選擇其他代碼。");
  await expect(page.getByLabel("名稱", { exact: true })).toHaveValue("測試服務點");
  await page.getByRole("button", { name: "編輯地點 A1", exact: true }).click();
  await page.getByLabel("名稱", { exact: true }).fill("不應儲存");
  config.error = 409;
  await page.getByRole("button", { name: "儲存變更", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("此地點有待處理或執行中的訂單");
  await expect(page.locator('[data-location-code="A1"]')).toContainText("右樓梯口");
  await page.getByRole("button", { name: "刪除地點 A1", exact: true }).click();
  await page.getByRole("button", { name: "確認刪除", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("此地點有待處理或執行中的訂單");
  await expect(page.locator('[data-location-code="A1"]')).toBeVisible();
  config.error = -1;
  await page.getByRole("button", { name: "儲存變更", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("無法確認操作結果，請重新載入地點確認後再試。");
  await expect(page.getByLabel("名稱", { exact: true })).toHaveValue("不應儲存");
  expect(writes).toHaveLength(4);
  config.error = 401;
  await page.getByRole("button", { name: "儲存變更", exact: true }).click();
  await expect(page.getByRole("heading", { name: "管理員登入", exact: true })).toBeVisible();
});
