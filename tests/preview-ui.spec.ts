import { test, expect } from "@playwright/test";

test("landing: real image, isolated links, bilingual and click-to-load film", async ({ page }) => {
  const errors: string[] = [];
  const api: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/")) api.push(r.url());
  });
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("./");
  await expect(page.locator(".fc-robot-image")).toBeVisible();
  await expect
    .poll(
      () =>
        page
          .locator(".fc-robot-image")
          .evaluate((im: HTMLImageElement) => im.complete && im.naturalWidth > 0),
      { timeout: 45_000 },
    )
    .toBe(true);
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "邊緣感知", exact: true }).click();
  await expect(page.locator(".fc-feature-caption")).toContainText("整合相機");
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Need a hand");
  await page.getByRole("button", { name: "切換成中文" }).click();
  await page.route("https://www.youtube.com/embed/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<p>Player frame</p>" }),
  );
  await page.getByRole("button", { name: "播放 FlowCharge 專案介紹影片" }).click();
  await expect(page.locator("iframe")).toHaveAttribute("src", /io4fjYA4KwA.*playsinline=1/);
  await page.screenshot({
    path: "test-results/preview-landing-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  expect(errors).toEqual([]);
  expect(api).toEqual([]);
});

for (const [width, height] of [
  [320, 640],
  [375, 667],
  [390, 844],
  [402, 746],
  [430, 932],
]) {
  test(`mobile ${width}x${height}: home and handling fit without horizontal scroll`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("./");
    await expect(page.locator(".fc-robot-image")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.getByRole("link", { name: "體驗服務", exact: true }).click();
    await expect(page.getByRole("button", { name: /租借行動電源/ })).toBeVisible();
    expect(await page.locator(".fc-service-tile").count()).toBe(6);
    const last = await page.locator(".fc-service-tile").last().boundingBox();
    expect(last!.y + last!.height).toBeLessThanOrEqual(height);
    const entry = page.locator(".fc-knowledge-entry");
    await expect(entry.getByRole("button")).toHaveCount(3);
    let entryBox = await entry.boundingBox();
    expect(entryBox!.y + entryBox!.height).toBeLessThanOrEqual(height);
    await page.getByRole("button", { name: "Switch to English" }).click();
    await expect(page.locator(".fc-connection")).toContainText("Service available");
    entryBox = await entry.boundingBox();
    expect(entryBox!.y + entryBox!.height).toBeLessThanOrEqual(height);
    expect(
      await page
        .locator(".fc-service-tile strong")
        .first()
        .evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
    ).toBe(14);
    await page.screenshot({
      path: `test-results/preview-home-en-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page.getByRole("button", { name: "切換成中文" }).click();
    await page.screenshot({
      path: `test-results/preview-home-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page.goto("./#/preview?scenario=serving");
    await page.reload();
    await expect(page.getByTestId("slot-number")).toContainText("1");
    await expect(page.getByTestId("action-countdown")).toBeVisible();
    const history = await page.locator(".fc-task-history summary").boundingBox();
    expect(history!.y + history!.height).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    expect(
      await page
        .getByTestId("slot-number")
        .evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
    ).toBeGreaterThanOrEqual(36);
    await page.screenshot({
      path: `test-results/preview-handling-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
  });
}

for (const scenario of [
  "moving",
  "preparing",
  "wrong",
  "paused",
  "verifying",
  "syncing",
  "done",
  "offline",
  "failed",
  "cancelled",
]) {
  test(`${scenario}: safe state-specific instructions and no production API`, async ({ page }) => {
    const api: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/v1/")) api.push(r.url());
    });
    await page.goto(`./#/preview?scenario=${scenario}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("slot-instruction")).toHaveCount(0);
    if (scenario === "moving") await expect(page.locator(".fc-travel")).toBeVisible();
    else await expect(page.locator(".fc-travel")).toHaveCount(0);
    if (scenario === "done") {
      await expect(page.getByRole("heading", { name: "歸還完成" })).toBeVisible();
      await expect(page.getByRole("button", { name: "返回首頁", exact: true })).toBeInViewport();
      await expect(
        page.getByText("Service point reached and slot 1 action confirmed", { exact: false }),
      ).not.toBeVisible();
    }
    if (scenario === "wrong") await expect(page.getByRole("alert")).toContainText("2 號槽恢復原狀");
    if (scenario === "offline") await expect(page.getByRole("alert")).toContainText("連線中斷");
    if (scenario === "preparing")
      await expect(page.getByRole("heading", { level: 1 })).toContainText("準備槽位");
    if (scenario === "paused")
      await expect(page.getByRole("heading", { level: 1 })).toContainText("暫停");
    await page.screenshot({
      path: `test-results/preview-${scenario}.png`,
      fullPage: true,
      animations: "disabled",
    });
    expect(api).toEqual([]);
  });
}

test("zero countdown never completes a task or continues slot instructions", async ({ page }) => {
  await page.clock.install();
  await page.goto("./#/preview?scenario=serving");
  await expect(page.getByTestId("slot-instruction")).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page.getByTestId("slot-instruction")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "歸還完成" })).toHaveCount(0);
  await expect(
    page.getByText("等待時間已到，正在等待機器人回報結果。", { exact: true }),
  ).toBeVisible();
});

test("direct customer links cannot contact the live API; storage stays separate", async ({
  page,
}) => {
  const api: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/")) api.push(r.url());
  });
  await page.goto("./#/call?location=E1&demo=false");
  await expect(page.locator(".fc-service-tile")).toHaveCount(6);
  await page.waitForTimeout(500);
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys).toContain("flowcharge-ui-preview:flowcharge-demo-state-v2");
  expect(keys).not.toContain("flowcharge-demo-state-v2");
  expect(api).toEqual([]);
});

test("mobile landing, reduced motion and enlarged text remain readable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.locator(".fc-robot-image")).toBeVisible();
  expect(
    await page.locator(".fc-robot-image").evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("none");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: "test-results/preview-landing-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.goto("./#/preview?scenario=serving");
  await page.reload();
  await page.addStyleTag({ content: "html { font-size: 24px; }" });
  await expect(page.getByTestId("slot-number")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("in-page navigation preserves hash routing; rental and English handling stay clear", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", { name: /觀看介紹/ }).click();
  await expect(page.locator("#film")).toBeInViewport();
  expect(page.url()).not.toMatch(/#film$/);
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.goto("./#/preview?scenario=serving");
  await page.reload();
  await page.locator(".fc-scenario-controls summary").click();
  await page.getByRole("button", { name: "租借", exact: true }).click();
  await expect(page.getByRole("heading", { name: "請取走行動電源" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.getByRole("heading", { name: "Take your power bank" })).toBeVisible();
  await expect(page.getByTestId("slot-number")).toContainText("1");
});

test("completed preview returns to the six-service menu", async ({ page }) => {
  await page.goto("./#/preview?scenario=done");
  await page.getByRole("button", { name: "返回首頁", exact: true }).click();
  await expect(page.locator(".fc-service-tile")).toHaveCount(6);
  await expect(page).toHaveURL(/#\/call\?location=E1&demo=true/);
});

test("product copy, exploration guide and existing management destinations", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "讓行程，少一點奔波。" })).toBeVisible();
  await expect(page.getByText("觀看完整功能介紹。", { exact: true })).toBeVisible();
  const copy = await page.locator("body").innerText();
  expect(copy).not.toMatch(
    /讓服務來到您附近|2:47|02:47|2 分 47|僅供預覽|新版獨立預覽|不控制實體|設計示意|Demo 管理/,
  );
  await expect(page.getByText(/掃描服務點，讓服務來找您/)).toBeVisible();
  const explore = page.getByRole("button", { name: "探索 FlowCharge" });
  expect(
    await explore.evaluate((e) => parseFloat(getComputedStyle(e).fontSize)),
  ).toBeGreaterThanOrEqual(16);
  expect(
    await page.locator(".fc-section-title > p").evaluate((e) => e.getBoundingClientRect().height),
  ).toBeLessThan(36);
  await expect(page.getByRole("link", { name: "操作體驗", exact: true })).toHaveCount(2);
  await expect(page.getByRole("link", { name: "管理體驗", exact: true })).toHaveAttribute(
    "href",
    "https://alanlu01.github.io/smart-carrier-web/#/admin?demo=true",
  );
  for (const link of await page.getByRole("link", { name: "管理後台", exact: true }).all())
    await expect(link).toHaveAttribute(
      "href",
      "https://alanlu01.github.io/smart-carrier-web/#/admin",
    );
  await page.route("https://alanlu01.github.io/smart-carrier-web/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Existing management application</h1>" }),
  );
  await page.goto("./#/admin?demo=true");
  await page.reload();
  await expect(page).toHaveURL("https://alanlu01.github.io/smart-carrier-web/#/admin?demo=true");
});

test("green rental and orange return glass tiles, no vehicle dropdown or demo badge", async ({
  page,
}) => {
  await page.goto("./#/call?location=E1");
  const rent = page.getByTestId("availability-rent");
  const returned = page.getByTestId("availability-return");
  await expect(rent).toContainText("可租借");
  await expect(returned).toContainText("可歸還槽");
  const colors = await page.evaluate(() =>
    [".fc-stat-rent", ".fc-stat-return"].map((s) =>
      getComputedStyle(document.querySelector(s)!).color.match(/\d+/g)!.map(Number),
    ),
  );
  expect(colors[0][1]).toBeGreaterThan(colors[0][0]);
  expect(colors[1][0]).toBeGreaterThan(colors[1][1]);
  expect(await rent.evaluate((e) => getComputedStyle(e).backdropFilter)).toContain("blur");
  await expect(page.getByText("DEMO", { exact: true })).toHaveCount(0);
  await expect(page.getByText("車況", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.locator(".fc-connection")).toHaveText("Service available");
  await expect(rent).toContainText("Available");
  await expect(returned).toContainText("Return slots");
  expect(await page.locator("body").innerText()).not.toContain("服務可用");
});
