import { test, expect } from "@playwright/test";

test("standalone mobile: nine city/interests, favorites, reload, links, English, no API", async ({
  page,
}) => {
  const apiRequests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/")) apiRequests.push(request.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./#/tourism");
  await expect(page.getByRole("heading", { name: "補電片刻，探索下一站" })).toBeVisible();
  for (const city of ["台北", "新北", "台中"]) {
    await page.getByRole("button", { name: city, exact: true }).click();
    for (const interest of ["歷史文化", "自然景觀", "休閒遊憩"]) {
      await page.getByRole("button", { name: interest, exact: true }).click();
      await expect(page.locator("article")).toHaveCount(3);
      for (const card of await page.locator("article").all())
        await expect(card).toContainText(city.replace("台", "臺") + "市");
    }
  }
  const title = await page.locator("article h3").first().innerText();
  await page.getByRole("button", { name: "收藏", exact: true }).first().click();
  await page.getByRole("button", { name: "收藏清單 (1)" }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.reload();
  await page.getByRole("button", { name: "收藏清單 (1)" }).click();
  await expect(page.locator("article h3")).toHaveText(title);
  const map = page.getByRole("link", { name: "開啟地圖" });
  await expect(map).toHaveAttribute("href", /^https:\/\/www.google.com\/maps\/search/);
  await expect(map).toHaveAttribute("rel", "noopener noreferrer");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: "test-results/tourism-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "取消收藏" }).click();
  await expect(page.locator("article")).toHaveCount(0);
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(
    page.getByText(
      "Official attraction names and descriptions are available in Traditional Chinese.",
    ),
  ).toBeVisible();
  expect(apiRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test("standalone remains usable with corrupt and blocked storage", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("flowcharge-tourism-v1", "broken"));
  await page.goto("./#/tourism");
  await expect(page.getByText("儲存資料無法完整讀取或寫入", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "歷史文化", exact: true }).click();
  await page.getByRole("button", { name: "收藏", exact: true }).first().click();
  await page.getByRole("button", { name: "收藏清單 (1)" }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new Error("blocked");
      },
    }),
  );
  await page.reload();
  await page.getByRole("button", { name: "歷史文化", exact: true }).click();
  await page.getByRole("button", { name: "收藏", exact: true }).first().click();
  await page.getByRole("button", { name: "收藏清單 (1)" }).click();
  await expect(page.locator("article")).toHaveCount(1);
});

for (const location of ["A1", "E1", "F1"]) {
  test(`Demo ${location} QR context survives exploration, reload and return without orders`, async ({
    page,
  }) => {
    const writes: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "GET") writes.push(request.url());
    });
    await page.goto(`./#/call?location=${location}&demo=true`);
    await expect(page.getByText("DEMO", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /旅遊探索／景點推薦/ }).click();
    await expect(page).toHaveURL(new RegExp(`location=${location}.*demo=true.*tourism=true`));
    await page.getByRole("button", { name: "自然景觀", exact: true }).click();
    await expect(page.locator("article")).toHaveCount(3);
    await page.reload();
    await expect(page.getByRole("heading", { name: "補電片刻，探索下一站" })).toBeVisible();
    await page.getByRole("button", { name: "回到原服務", exact: true }).click();
    await expect(page.getByRole("heading", { name: "您好，需要什麼服務？" })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`location=${location}.*demo=true`));
    expect(writes).toEqual([]);
  });
}

test("knowledge badges: wrong answer, retry, three cities, reload, cancel and confirm reset", async ({
  page,
}) => {
  await page.goto("./#/tourism");
  await page.getByRole("button", { name: "歷史文化", exact: true }).click();
  await page.getByRole("button", { name: "收藏", exact: true }).first().click();
  await page.getByRole("button", { name: "知識探索徽章", exact: true }).click();
  await page.getByRole("button", { name: "臺灣黑熊", exact: true }).click();
  await expect(page.getByText("再試一次，可展開官方介紹找線索。")).toBeVisible();
  await expect(page.getByText("已獲知識徽章", { exact: true })).toHaveCount(0);
  for (const answer of ["梅花鹿", "女王頭", "三座"])
    await page.getByRole("button", { name: answer, exact: true }).click();
  await expect(page.getByText("已獲知識徽章", { exact: true })).toHaveCount(3);
  await expect(page.getByRole("heading", { name: "三城知識探索完成！" })).toBeVisible();
  await page.screenshot({ path: "test-results/tourism-badges.png", fullPage: true });
  await page.reload();
  await page.getByRole("button", { name: "知識探索徽章", exact: true }).click();
  await expect(page.getByText("已獲知識徽章", { exact: true })).toHaveCount(3);
  await page.getByRole("button", { name: "重置知識徽章", exact: true }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "保留徽章", exact: true }).click();
  await expect(page.getByText("已獲知識徽章", { exact: true })).toHaveCount(3);
  await page.getByRole("button", { name: "重置知識徽章", exact: true }).click();
  await page.getByRole("button", { name: "確認重置", exact: true }).click();
  await expect(page.getByText("已獲知識徽章", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "收藏清單 (1)" }).click();
  await expect(page.locator("article")).toHaveCount(1);
});

test("desktop explorer supports resetting interests and returning to home", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("./#/tourism");
  await page.getByRole("button", { name: "自然景觀", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(3);
  await page.screenshot({ path: "test-results/tourism-desktop.png" });
  await page.getByRole("button", { name: "重選偏好", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(0);
  await page.getByRole("button", { name: "回到原服務", exact: true }).click();
  await expect(page.getByRole("heading", { name: /掃碼即刻/ })).toBeVisible();
});

test("Demo rental/return views remain available and exploration preserves the shopping cart", async ({
  page,
}) => {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.url());
  });
  await page.goto("./#/call?location=A1&demo=true");
  await page.getByRole("button", { name: /租借行動電源/ }).click();
  await expect(page.getByRole("heading", { name: "租借行動電源", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "選擇租借方案", exact: true }).click();
  await expect(page.getByRole("heading", { name: "選擇租借方案", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "返回首頁", exact: true }).click();
  await page.getByRole("button", { name: /歸還行動電源/ }).click();
  await expect(page.getByRole("heading", { name: "歸還行動電源", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "呼叫機器人前來收回", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "返回首頁", exact: true }).click();
  await page.getByRole("button", { name: /飲料與零食/ }).click();
  await page.getByRole("button", { name: "加入購物車", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "前往結帳", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /旅遊探索／景點推薦/ }).click();
  await expect(page.getByRole("button", { name: "前往結帳", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "回到原服務", exact: true }).click();
  await expect(page.getByRole("button", { name: "前往結帳", exact: true })).toBeVisible();
  expect(writes).toEqual([]);
});

test("mock live order polls during exploration, pauses for actions/sync, survives outage and reload", async ({
  page,
  request,
}) => {
  test.skip(Boolean(process.env.QA_BASE_URL), "Local mock only");
  const api = "http://127.0.0.1:8765";
  const created = await request.post(`${api}/api/v1/orders`, {
    data: { location_code: "E1", task_type: "borrow" },
  });
  const order = await created.json();
  await request.post(`${api}/qa/progress`, {
    data: { status: "in_progress", progress_state: "navigating", expected_slot: 1 },
  });
  await page.addInitScript((order) => {
    if (!sessionStorage.getItem("carrier-active-order"))
      sessionStorage.setItem(
        "carrier-active-order",
        JSON.stringify({ db: order, kind: "powerbank", summary: "local QA" }),
      );
  }, order);
  const polls: string[] = [];
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(`/orders/${order.id}`)) polls.push(request.url());
    if (request.method() !== "GET") writes.push(request.url());
  });
  await page.goto("./#/call?location=E1");
  await expect(page.getByRole("heading", { name: "機器人前往中" })).toBeVisible();
  await page.getByRole("button", { name: /旅遊探索／景點推薦/ }).click();
  await page.getByRole("button", { name: "自然景觀", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(3);
  await expect.poll(() => polls.length).toBeGreaterThan(2);
  await request.post(`${api}/qa/progress`, {
    data: { progress_state: "waiting_action", seconds: 45 },
  });
  await expect(page.getByText("旅遊探索暫停", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "補電片刻，探索下一站" })).toBeHidden();
  await expect(page.getByText("請從 1 號槽取走行動電源", { exact: true })).toBeVisible();
  await request.post(`${api}/qa/progress`, {
    data: { progress_state: "wrong_slot", changed_slots: [2] },
  });
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "我知道了" }).click();
  await request.post(`${api}/qa/progress`, { data: { progress_state: "result_pending" } });
  await expect(page.getByText("操作已完成，正在同步結果，請勿重複操作")).toBeVisible();
  await request.post(`${api}/qa/config`, { data: { orders_offline: true } });
  await expect(page.getByText("連線暫時中斷", { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "操作已完成" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("carrier-active-order"))).toContain(
    order.id,
  );
  await request.post(`${api}/qa/config`, { data: { orders_offline: false } });
  await request.post(`${api}/qa/progress`, { data: { status: "done" } });
  await expect(page.getByRole("heading", { name: "任務完成" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "補電片刻，探索下一站" })).toBeVisible();
  await page.getByRole("button", { name: "回到原服務", exact: true }).click();
  await expect(page).toHaveURL(/location=E1/);
  expect(writes).toEqual([]);
});

test("call can explore when rental API is unavailable without switching to Demo", async ({
  page,
}) => {
  await page.route("**/api/v1/**", (route) => route.abort());
  await page.goto("./#/call?location=F1&tourism=true");
  await expect(page.getByRole("heading", { name: "補電片刻，探索下一站" })).toBeVisible();
  await page.getByRole("button", { name: "休閒遊憩", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(3);
  await expect(page.getByText("DEMO", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "回到原服務", exact: true }).click();
  await expect(page).toHaveURL(/location=F1/);
});
