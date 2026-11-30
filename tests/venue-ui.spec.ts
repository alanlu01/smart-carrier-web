import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
const venue = JSON.parse(
  readFileSync(new URL("../src/data/venue/palace.json", import.meta.url), "utf8"),
);
const snippetCount = venue.snippets.length;

test("standalone knowledge: all content, official sources, mobile, English and no API", async ({
  page,
}) => {
  const apiRequests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/")) apiRequests.push(request.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date(`${venue.checkedAt}T12:00:00+08:00`));
  await page.goto("./#/knowledge");
  await expect(page.getByRole("heading", { name: "場域知識庫", exact: true })).toBeVisible();
  await expect(page.getByText("展演資訊查核日期：", { exact: false })).toContainText("2026-10-03");
  await expect(page.locator("article")).toHaveCount(venue.events.length);
  await expect(page.getByRole("link", { name: "官方當期活動" })).toHaveAttribute(
    "rel",
    "noopener noreferrer",
  );
  for (const tab of ["文物介紹", "冷知識"]) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    await expect(page.locator("article")).toHaveCount(6);
    for (const link of await page.getByRole("link", { name: "官方資料介紹" }).all()) {
      await expect(link).toHaveAttribute(
        "href",
        /^https:\/\/(digitalarchive.npm.gov.tw|media.taiwan.net.tw)\//,
      );
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    const count = venue.snippets.filter(
      (item: { kind: string }) => item.kind === (tab === "文物介紹" ? "artifact" : "fact"),
    ).length;
    await expect(page.getByRole("status")).toContainText(`共 ${count} 項`);
    while (await page.getByRole("button", { name: "載入更多", exact: true }).count())
      await page.getByRole("button", { name: "載入更多", exact: true }).click();
    await expect(page.locator("article")).toHaveCount(count);
    const headings = await page.locator("article h2").allTextContents();
    expect(new Set(headings).size).toBe(count);
    if (tab === "文物介紹") {
      const meat = page
        .locator("article")
        .filter({ has: page.getByRole("heading", { name: /肉形石｜/ }) });
      await meat.getByText("資料來源與日期", { exact: true }).click();
      await expect(meat.getByText("國立故宮博物院雜項類文物", { exact: true })).toBeVisible();
      await expect(meat.getByRole("link", { name: "開放資料來源", exact: true })).toHaveAttribute(
        "href",
        "https://data.gov.tw/dataset/169555",
      );
    } else {
      await page.getByRole("searchbox", { name: "搜尋知識內容" }).fill("720°");
      await expect(page.locator("article")).toHaveCount(1);
      await expect(page.locator("article")).toContainText("用VR探索故宮");
      await page.getByText("資料來源與日期", { exact: true }).click();
      await expect(page.getByText("景點－觀光資訊資料庫", { exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "開放資料來源", exact: true })).toHaveAttribute(
        "href",
        "https://data.gov.tw/dataset/7777",
      );
      await page.screenshot({
        animations: "disabled",
        path: "test-results/venue-tourism-source.png",
        fullPage: true,
      });
    }
    await page.getByRole("searchbox", { name: "搜尋知識內容" }).fill("不存在的文物xyz");
    await expect(page.locator("article")).toHaveCount(0);
    await expect(page.getByText("沒有符合的內容，請試試其他關鍵字。")).toBeVisible();
    await page.getByRole("searchbox", { name: "搜尋知識內容" }).fill("白菜");
    await expect(page.locator("article").first()).toContainText("白菜");
    await page.getByRole("searchbox", { name: "搜尋知識內容" }).fill("");
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    animations: "disabled",
    path: "test-results/venue-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(
    page.getByText("The curated venue content is in Traditional Chinese."),
  ).toBeVisible();
  expect(apiRequests).toEqual([]);
  expect(errors).toEqual([]);
});

for (const location of ["A1", "E1", "F1"]) {
  test(`Demo ${location} preserves location, topic and mode across reload and return`, async ({
    page,
  }) => {
    const writes: string[] = [];
    page.on("request", (request) => {
      if (request.method() !== "GET") writes.push(request.url());
    });
    await page.goto(`./#/call?location=${location}&demo=true`);
    await expect(page.getByText("智慧場域服務", { exact: true })).toBeVisible();
    await expect(page.getByText("智慧商場服務", { exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "冷知識", exact: true }).click();
    await expect(page).toHaveURL(
      new RegExp(`location=${location}.*demo=true.*knowledge=true.*topic=fact`),
    );
    await expect(page.locator("article")).toHaveCount(6);
    await page.reload();
    await expect(page.getByRole("button", { name: "冷知識", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "回到原服務", exact: true }).click();
    await expect(page.getByRole("heading", { name: "您好，需要什麼服務？" })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`location=${location}.*demo=true`));
    expect(writes).toEqual([]);
  });
}

test("rental and return rotation: full shuffled cycle, eight-second interval, pause and reduced motion", async ({
  page,
}) => {
  const time = new Date("2026-10-03T02:00:00Z");
  await page.clock.install({ time });
  await page.clock.pauseAt(time);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#/call?location=A1&demo=true");
  await page.getByRole("button", { name: /租借行動電源/ }).click();
  const tip = page.getByTestId("venue-tip");
  await expect(tip).toBeVisible();
  const ids: string[] = [];
  for (let i = 0; i < snippetCount; i++) {
    ids.push((await tip.getAttribute("data-tip-id"))!);
    if (i < snippetCount - 1)
      await page.getByRole("button", { name: "下一則", exact: true }).click();
  }
  expect(new Set(ids).size).toBe(snippetCount);
  expect(await tip.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  await page.clock.runFor(7999);
  await expect(tip).toHaveAttribute("data-tip-id", ids[snippetCount - 1]);
  await page.clock.runFor(1);
  await expect(tip).not.toHaveAttribute("data-tip-id", ids[snippetCount - 1]);
  const pausedId = await tip.getAttribute("data-tip-id");
  await page.getByRole("button", { name: "暫停輪播", exact: true }).click();
  await page.clock.runFor(16000);
  await expect(tip).toHaveAttribute("data-tip-id", pausedId!);
  await page.getByRole("button", { name: "繼續輪播", exact: true }).click();
  await page.clock.runFor(8000);
  await expect(tip).not.toHaveAttribute("data-tip-id", pausedId!);
  const hiddenId = await tip.getAttribute("data-tip-id");
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.runFor(16000);
  await expect(tip).toHaveAttribute("data-tip-id", hiddenId!);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.runFor(8000);
  await expect(tip).not.toHaveAttribute("data-tip-id", hiddenId!);
  await page.screenshot({
    animations: "disabled",
    path: "test-results/venue-rental.png",
    fullPage: true,
  });
  await expect(page.getByRole("button", { name: "到知識庫看更多" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "場域知識庫入口" })).toHaveCount(0);
  await page.getByRole("button", { name: "選擇租借方案", exact: true }).click();
  await expect(page.getByRole("heading", { name: "選擇租借方案", exact: true })).toBeVisible();
  await expect(tip).toBeVisible();
  await page.getByRole("button", { name: "返回首頁", exact: true }).click();
  await page.getByRole("button", { name: /歸還行動電源/ }).click();
  await expect(tip).toBeVisible();
  await expect(page.getByRole("button", { name: "呼叫機器人前來收回", exact: true })).toBeEnabled();
});

test("knowledge preserves the shopping cart and legacy tourism links open the library", async ({
  page,
}) => {
  await page.goto("./#/call?location=A1&demo=true");
  await page.getByRole("button", { name: /飲料與零食/ }).click();
  await page.getByRole("button", { name: "加入購物車", exact: true }).first().click();
  await expect(page.getByRole("button", { name: "前往結帳", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "場域知識庫入口" })).toHaveCount(0);
  await page.getByRole("button", { name: "返回首頁", exact: true }).click();
  await page.getByRole("button", { name: "近期展演", exact: true }).click();
  await expect(page.getByRole("button", { name: "前往結帳", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "回到原服務", exact: true }).click();
  await page.getByRole("button", { name: /飲料與零食/ }).click();
  await expect(page.getByRole("button", { name: "前往結帳", exact: true })).toBeVisible();
  await page.goto("./#/tourism");
  await expect(page.getByRole("heading", { name: "場域知識庫", exact: true })).toBeVisible();
});

test("navigation and FlowCharge rotate facts with knowledge entry only on home", async ({
  page,
}) => {
  const time = new Date("2026-10-03T02:00:00Z");
  await page.clock.install({ time });
  await page.clock.pauseAt(time);
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.url());
  });
  await page.goto("./#/call?location=A1&demo=true");
  const entry = page.getByRole("region", { name: "場域知識庫入口" });
  const tip = page.getByTestId("venue-tip");
  await expect(entry).toBeVisible();
  await expect(tip).toHaveCount(0);
  await expect(page.getByRole("button", { name: /商場導航/ })).toHaveCount(0);
  for (const [button, screenshot] of [
    [/場域導航/, "venue-navigation"],
    [/呼叫 FlowCharge/, "venue-flowcharge"],
  ] as const) {
    await page.getByRole("button", { name: button }).click();
    await expect(tip).toBeVisible();
    await expect(entry).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "場域知識庫", exact: true })).toHaveCount(0);
    const id = await tip.getAttribute("data-tip-id");
    await page.clock.runFor(8000);
    await expect(tip).not.toHaveAttribute("data-tip-id", id!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      animations: "disabled",
      path: `test-results/${screenshot}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "返回首頁", exact: true }).click();
    await expect(entry).toBeVisible();
    await expect(tip).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.getByRole("button", { name: /Venue navigation/ })).toBeVisible();
  expect(writes).toEqual([]);
});

test("mock navigation and call orders keep facts under task tracker", async ({ page, request }) => {
  test.skip(Boolean(process.env.QA_BASE_URL), "Local mock only");
  const api = `http://127.0.0.1:${process.env.MOCK_API_PORT ?? 8765}`;
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.url());
  });
  for (const kind of ["nav", "callbot"]) {
    const created = await request.post(`${api}/api/v1/orders`, {
      data: { location_code: "E1", task_type: kind === "nav" ? "navigation" : "call" },
    });
    const order = await created.json();
    await request.post(`${api}/qa/progress`, {
      data: { status: "in_progress", progress_state: "navigating" },
    });
    await page.goto("./#/call?location=E1");
    await page.evaluate(
      ({ order, kind }) => {
        sessionStorage.setItem(
          "carrier-active-order",
          JSON.stringify({ db: order, kind, summary: "local QA" }),
        );
      },
      { order, kind },
    );
    await page.reload();
    await expect(page.getByRole("heading", { name: "機器人前往中" })).toBeVisible();
    await expect(page.getByTestId("venue-tip")).toBeVisible();
    await expect(page.getByRole("region", { name: "場域知識庫入口" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "下一則", exact: true })).toBeEnabled();
    await request.post(`${api}/qa/progress`, { data: { status: "done" } });
    await expect(page.getByRole("heading", { name: "任務完成" })).toBeVisible();
    await page.evaluate(() => sessionStorage.removeItem("carrier-active-order"));
  }
  expect(writes).toEqual([]);
});

test("desktop knowledge and direct topic routes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("./#/knowledge?topic=artifact");
  await expect(page.locator("article")).toHaveCount(6);
  await expect(page.getByRole("button", { name: "文物介紹", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.screenshot({
    animations: "disabled",
    path: "test-results/venue-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "回到原服務", exact: true }).click();
  await expect(page.getByRole("heading", { name: /掃碼即刻/ })).toBeVisible();
});

test("mock live order polls during exploration, pauses for actions/sync, survives outage and reload", async ({
  page,
  request,
}) => {
  test.skip(Boolean(process.env.QA_BASE_URL), "Local mock only");
  const api = `http://127.0.0.1:${process.env.MOCK_API_PORT ?? 8765}`;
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
  await page.goto("./#/call?location=E1&knowledge=true&topic=artifact");
  await expect(page.getByRole("heading", { name: "機器人前往中" })).toBeVisible();
  await expect(page.getByTestId("venue-tip")).toBeVisible();
  await expect(page.getByRole("heading", { name: "場域知識庫", exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "場域知識庫入口" })).toHaveCount(0);
  await expect.poll(() => polls.length).toBeGreaterThan(2);
  await request.post(`${api}/qa/progress`, {
    data: { progress_state: "waiting_action", seconds: 45 },
  });
  await expect(page.getByRole("button", { name: "下一則", exact: true })).toBeDisabled();
  const tipId = await page.getByTestId("venue-tip").getAttribute("data-tip-id");
  await page.waitForTimeout(8100);
  await expect(page.getByTestId("venue-tip")).toHaveAttribute("data-tip-id", tipId!);
  await expect(page.getByRole("heading", { name: "場域知識庫" })).toBeHidden();
  await expect(page.getByText("請從 1 號槽取走行動電源", { exact: true })).toBeVisible();
  await request.post(`${api}/qa/progress`, {
    data: { progress_state: "wrong_slot", changed_slots: [2] },
  });
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "我知道了" }).click();
  await request.post(`${api}/qa/progress`, { data: { progress_state: "result_pending" } });
  await expect(page.getByText("請勿重複操作，正在等待雲端確認結果。")).toBeVisible();
  await request.post(`${api}/qa/config`, { data: { orders_offline: true } });
  await expect(page.getByText("連線暫時中斷", { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "正在同步訂單結果" })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("carrier-active-order"))).toContain(
    order.id,
  );
  await request.post(`${api}/qa/config`, { data: { orders_offline: false } });
  await request.post(`${api}/qa/progress`, { data: { status: "done" } });
  await expect(page.getByRole("heading", { name: "任務完成" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "場域知識庫", exact: true })).toHaveCount(0);
  await expect(page.getByTestId("venue-tip")).toBeVisible();
  await expect(page).toHaveURL(/location=E1/);
  expect(writes).toEqual([]);
});

test("streamed slot readiness gates return instructions and waits for a cloud result", async ({
  page,
  request,
}) => {
  test.skip(Boolean(process.env.QA_BASE_URL), "Local mock only");
  const api = `http://127.0.0.1:${process.env.MOCK_API_PORT ?? 8765}`;
  const progress = (data: Record<string, unknown>) => request.post(`${api}/qa/progress`, { data });
  const created = await request.post(`${api}/api/v1/orders`, {
    data: { location_code: "E1", task_type: "return" },
  });
  const order = await created.json();
  const polling: string[] = [];
  page.on("request", (req) => {
    if (req.url().endsWith(`/orders/${order.id}`)) polling.push(req.url());
  });
  await request.post(`${api}/qa/config`, { data: { order_stream: true } });
  try {
    await progress({
      status: "in_progress",
      progress_state: "arrived",
      action_ready: true,
      expected_slot: 1,
      progress_message: "請將行動電源放入 1 號槽",
    });
    await page.addInitScript((order) => {
      sessionStorage.setItem(
        "carrier-active-order",
        JSON.stringify({ db: order, kind: "return", summary: "stream QA" }),
      );
    }, order);
    await page.goto("./#/call?location=E1");
    const guide = page.getByText("請將行動電源放入 1 號槽", { exact: true });
    await expect(
      page.getByRole("heading", { name: "已抵達，準備槽位中，請暫勿取還" }),
    ).toBeVisible();
    await expect(guide).toBeHidden();

    await progress({
      progress_state: "waiting_action",
      action_ready: true,
      unverified_slots: [3],
      seconds: 45,
    });
    await expect(guide).toBeVisible();
    await expect(page.getByText("部分槽位狀態待確認", { exact: false })).toBeVisible();
    await expect(page.getByText(/操作期限剩餘/)).toBeVisible();

    await progress({
      progress_state: "waiting_action",
      action_ready: false,
      progress_message: "目標槽供電異常，請暫勿操作",
    });
    await expect(page.getByText("目標槽供電異常，請暫勿操作")).toBeVisible();
    await expect(guide).toBeHidden();
    await expect(page.getByText(/操作期限剩餘/)).toBeHidden();
    await expect(page.getByText("部分槽位狀態待確認", { exact: false })).toBeHidden();

    await progress({ progress_state: "waiting_action", action_ready: true, unverified_slots: [1] });
    await expect(page.getByText("部分槽位狀態待確認", { exact: false })).toBeVisible();
    await expect(guide).toBeHidden();

    await progress({ progress_state: "waiting_action", action_ready: true, unverified_slots: [] });
    await expect(guide).toBeVisible();
    await progress({
      progress_state: "wrong_slot",
      action_ready: true,
      changed_slots: [2, 3],
      unverified_slots: [3],
    });
    const wrongSlot = page.getByRole("alertdialog");
    await expect(wrongSlot.getByText("請先將 2 號槽恢復原狀，等候機器人確認。")).toBeVisible();
    await expect(guide).toBeHidden();
    await page.getByRole("button", { name: "我知道了" }).click();

    await progress({ progress_state: "verifying_action", action_ready: true });
    await expect(page.getByRole("heading", { name: "正在確認實體操作" })).toBeVisible();
    await expect(guide).toBeHidden();
    const complete = page.getByRole("heading", { name: "任務完成" });
    await expect(complete).toBeHidden();
    await progress({ progress_state: "result_acked", action_ready: true });
    await expect(page.getByRole("heading", { name: "正在確認訂單結果" })).toBeVisible();
    await expect(complete).toBeHidden();
    await progress({ status: "done" });
    await expect(complete).toBeVisible();
    expect(polling).toEqual([]);
  } finally {
    await request.post(`${api}/qa/config`, { data: { order_stream: false } });
  }
});

test("call can explore when rental API is unavailable without switching to Demo", async ({
  page,
}) => {
  await page.route("**/api/v1/**", (route) => route.abort());
  await page.goto("./#/call?location=F1&knowledge=true&topic=fact");
  await expect(page.getByRole("heading", { name: "場域知識庫" })).toBeVisible();
  await expect(page.locator("article")).toHaveCount(6);
  await expect(page.getByText("DEMO", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "回到原服務", exact: true }).click();
  await expect(page).toHaveURL(/location=F1/);
});
