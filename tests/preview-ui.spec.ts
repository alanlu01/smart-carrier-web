import { test, expect, type Page } from "@playwright/test";

// All live HTTP traffic in this suite is intercepted; no physical task can be submitted.
test.beforeEach(async ({ context }) => {
  await context.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/v1/admin/login" && route.request().method() === "POST")
      return route.fulfill({
        json: { access_token: "qa-admin-session", token_type: "bearer", expires_in: 1800 },
      });
    if (route.request().method() !== "GET") return route.abort();
    if (path === "/api/v1/admin/orders") return route.fulfill({ json: [] });
    if (path === "/api/v1/locations")
      return route.fulfill({
        json: [
          { code: "E1", name: "正式測試位置", floor: "3F", x: 1, y: 2, yaw: 0, description: null },
        ],
      });
    if (path === "/api/v1/robots/R1/status")
      return route.fulfill({
        json: {
          id: "R1",
          online: true,
          mode: "idle",
          battery: 80,
          location_code: "E1",
          x: 1,
          y: 2,
          yaw: 0,
          last_seen_at: new Date().toISOString(),
          current_task_id: null,
          claimed_task_ids: [],
          slots: ["full", "ready", "empty"].map((status, index) => ({
            slot: index + 1,
            bank_id: `REAL-${index + 1}`,
            enabled: true,
            sensor_ok: true,
            status,
            charge: index === 2 ? 0 : 100,
            voltage: 5,
            current: 0.1,
            updated_at: new Date().toISOString(),
          })),
        },
      });
    return route.abort();
  });
});

async function unlockAdmin(page: Page) {
  await expect(page.getByRole("heading", { name: "管理員登入", exact: true })).toBeVisible();
  await page.getByLabel("管理員密碼", { exact: true }).fill("test-only-password");
  await page.getByRole("button", { name: "登入管理後台", exact: true }).click();
  await expect(page.getByRole("button", { name: "鎖定後台", exact: true })).toBeVisible();
}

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
    await expect(page.getByTestId("slot-number")).toContainText("3");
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
        page.getByText("Service point reached and slot 1 action confirmed", {
          exact: false,
        }),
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
  await page.goto("./#/call?location=E1&demo=true");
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
    await page
      .locator("#experience .fc-section-title > p")
      .evaluate((e) => e.getBoundingClientRect().height),
  ).toBeLessThan(36);
  await expect(page.getByRole("link", { name: "操作體驗", exact: true })).toHaveCount(2);
  await expect(page.getByRole("link", { name: "體驗後台", exact: true })).toHaveAttribute(
    "href",
    /#\/admin\?demo=true$/,
  );
  for (const link of await page.getByRole("link", { name: "管理後台", exact: true }).all())
    await expect(link).toHaveAttribute("href", /#\/admin\?demo=false$/);
  await page.route("https://alanlu01.github.io/smart-carrier-web/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>Existing management application</h1>",
    }),
  );
  await page.goto("./#/admin?demo=true");
  await page.reload();
  await expect(page.getByRole("button", { name: "重設 Demo", exact: true })).toHaveCount(0);
  await unlockAdmin(page);
  await expect(page.getByRole("button", { name: "重設 Demo", exact: true })).toBeVisible();
});

test("neutral glass tiles color only counts, including orange zero values", async ({ page }) => {
  await page.goto("./#/call?location=E1&demo=true");
  const rent = page.getByTestId("availability-rent");
  const returned = page.getByTestId("availability-return");
  await expect(rent).toContainText("可租借");
  await expect(returned).toContainText("可歸還槽");
  const styles = await page.evaluate(() =>
    [".fc-stat-rent", ".fc-stat-return"].map((s) => {
      const element = document.querySelector(s)!;
      return {
        color: getComputedStyle(element).color,
        background: getComputedStyle(element).backgroundColor,
        value: getComputedStyle(element.querySelector("b")!).color.match(/\d+/g)!.map(Number),
      };
    }),
  );
  expect(styles[0].color).toBe(styles[1].color);
  expect(styles[0].background).toBe(styles[1].background);
  expect(styles[0].value[1]).toBeGreaterThan(styles[0].value[0]);
  expect(styles[1].value[2]).toBeGreaterThan(styles[1].value[0]);
  expect(await rent.evaluate((e) => getComputedStyle(e).backdropFilter)).toContain("blur");
  expect(
    await page
      .locator(".fc-service-tile")
      .first()
      .evaluate((e) => getComputedStyle(e).backgroundImage),
  ).toContain("116, 84, 216");
  await expect(page.getByText("DEMO", { exact: true })).toHaveCount(0);
  await expect(page.getByText("車況", { exact: true })).toHaveCount(0);
  await expect(page.getByText("讓服務來找您", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.locator(".fc-connection")).toHaveText("Service available");
  await expect(rent).toContainText("Available");
  await expect(returned).toContainText("Return slots");
  for (const status of ["empty", "available"]) {
    await page.evaluate((status) => {
      const key = "flowcharge-ui-preview:flowcharge-demo-state-v2";
      const data = JSON.parse(localStorage.getItem(key)!);
      data.slots.forEach((slot: { status: string }) => {
        slot.status = status;
      });
      localStorage.setItem(key, JSON.stringify(data));
    }, status);
    await page.reload();
    const zero = status === "empty" ? rent.locator("b") : returned.locator("b");
    await expect(zero).toHaveText("0");
    expect(await zero.evaluate((e) => getComputedStyle(e).color)).toBe("rgb(166, 80, 13)");
  }
});

test("hero responds to hover, keyboard, pointer depth and reversible scroll reveals", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("./");
  const visual = page.locator(".fc-hero-visual");
  await expect(page.locator(".fc-landing")).toHaveClass(/fc-motion-ready/);
  const perception = page.getByRole("button", {
    name: "邊緣感知",
    exact: true,
  });
  await perception.hover();
  await expect(perception).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".fc-feature-caption strong")).toHaveText("邊緣感知");
  await expect.poll(() => perception.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
  expect(
    await page
      .locator(".fc-hotspot")
      .first()
      .evaluate((e) => Number(getComputedStyle(e).opacity)),
  ).toBeLessThan(0.7);
  const navigation = page.getByRole("button", {
    name: "自主移動",
    exact: true,
  });
  await navigation.focus();
  await expect(navigation).toHaveAttribute("aria-pressed", "true");
  const box = (await visual.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.2);
  await expect
    .poll(() =>
      visual.evaluate((e) =>
        parseFloat((e as HTMLElement).style.getPropertyValue("--fc-pointer-x")),
      ),
    )
    .toBeGreaterThan(1);
  await page.mouse.move(15, 15);
  await expect
    .poll(() => visual.evaluate((e) => (e as HTMLElement).style.getPropertyValue("--fc-pointer-x")))
    .toBe("0px");
  await page.locator(".fc-confidence").scrollIntoViewIfNeeded();
  await expect(page.locator(".fc-confidence article").first()).toHaveClass(/is-revealed/);
  expect(
    await page
      .locator(".fc-landing")
      .evaluate((e) => parseFloat((e as HTMLElement).style.getPropertyValue("--fc-hero-scroll"))),
  ).toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator(".fc-confidence article").first()).not.toHaveClass(/is-revealed/);
  await page.locator(".fc-confidence").scrollIntoViewIfNeeded();
  await expect(page.locator(".fc-confidence article").first()).toHaveClass(/is-revealed/);
  await page.locator(".fc-site-footer").scrollIntoViewIfNeeded();
  const consoleLink = page.getByRole("link", { name: "體驗後台", exact: true });
  expect(await consoleLink.evaluate((e) => getComputedStyle(e).backdropFilter)).toContain("blur");
  await page.screenshot({
    path: "test-results/preview-footer.png",
    animations: "disabled",
  });
});

test("rental and return tracking keep the same panel height across phases", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("./#/preview?scenario=moving");
  await page.locator(".fc-scenario-controls summary").click();
  for (const kind of ["歸還", "租借"]) {
    await page.getByRole("button", { name: kind, exact: true }).click();
    const heights: number[] = [];
    for (const name of [
      "前往中",
      "準備槽位",
      "到站取放",
      "錯槽",
      "供電待確認",
      "驗證中",
      "同步中",
      "完成",
      "斷線",
      "失敗",
      "取消",
    ]) {
      await page.getByRole("button", { name, exact: true }).click();
      heights.push((await page.locator(".fc-task").boundingBox())!.height);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
  }
});

test("rental form steps and return form share a stable frame in both languages", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("./#/call?location=E1&demo=true");
  for (const language of ["zh", "en"]) {
    if (language === "en") await page.getByRole("button", { name: "Switch to English" }).click();
    await page.locator(".fc-service-tile").first().click();
    const heights: number[] = [];
    for (let step = 0; step < 4; step++) {
      const box = (await page.locator(".fc-flow-card").boundingBox())!;
      heights.push(box.height);
      const story = (await page.locator(".fc-venue-ticker").boundingBox())!;
      expect(story.y - (box.y + box.height)).toBe(10);
      if (step < 3) await page.locator(".fc-flow-step").getByRole("button").first().click();
    }
    await page.locator(".fc-flow-card > button").click();
    await page.locator(".fc-service-tile").nth(1).click();
    heights.push((await page.locator(".fc-flow-card").boundingBox())!.height);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
    await page.locator(".fc-flow-card > button").click();
  }
});

test("live and Demo use the same customer shell with distinct data and controls", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/")) calls.push(r.url());
  });
  await page.goto("./#/call?location=E1&demo=false");
  await expect(page.locator(".fc-service-page")).toHaveAttribute("data-mode", "live");
  await expect(page.locator(".fc-compact-location")).toContainText("正式測試位置");
  await expect(page.locator(".fc-service-tile")).toHaveCount(6);
  await expect(page.getByTestId("demo-controls")).toHaveCount(0);
  expect(calls.some((url) => url.endsWith("/robots/R1/status"))).toBe(true);
  const liveBackground = await page.locator(".fc-service-page > div").first().getAttribute("style");
  const before = calls.length;
  await page.goto("./#/call?location=E1&demo=true");
  await page.reload();
  await expect(page.locator(".fc-service-page")).toHaveAttribute("data-mode", "demo");
  await expect(page.locator(".fc-service-tile")).toHaveCount(6);
  await expect(page.locator(".fc-compact-location")).toContainText("電梯旁");
  await expect(page.getByTestId("demo-controls")).toBeVisible();
  expect(await page.locator(".fc-service-page > div").first().getAttribute("style")).toBe(
    liveBackground,
  );
  expect(calls.length).toBe(before);
});

test("Demo backend configures slots and resets the customer in another tab without API calls", async ({
  page,
  context,
}) => {
  const calls: string[] = [];
  context.on("request", (r) => {
    if (r.url().includes("/api/v1/")) calls.push(r.url());
  });
  await page.goto("./#/call?location=E1&demo=true&scenario=serving");
  await expect(page.getByTestId("slot-instruction")).toBeVisible();
  const admin = await context.newPage();
  await admin.goto(new URL("#/admin?demo=true", page.url()).href);
  await unlockAdmin(admin);
  await expect(admin.getByRole("button", { name: "重設 Demo", exact: true })).toBeVisible();
  await expect(admin.getByText(/· 歸還行動電源/)).toBeVisible();
  admin.once("dialog", (d) => d.accept());
  await admin.getByRole("button", { name: "重設 Demo", exact: true }).click();
  await expect(page.locator(".fc-service-tile")).toHaveCount(6);
  await expect(page).not.toHaveURL(/scenario=/);
  await page.reload();
  await expect(page.locator(".fc-service-tile")).toHaveCount(6);
  await expect(page.getByTestId("slot-instruction")).toHaveCount(0);
  await admin.getByLabel("槽位 1", { exact: true }).selectOption("empty");
  await expect(page.getByTestId("availability-rent").locator("b")).toHaveText("0");
  await expect(page.getByTestId("availability-return").locator("b")).toHaveText("2");
  expect(calls.filter((url) => !url.endsWith("/api/v1/admin/login"))).toEqual([]);
  expect(calls.filter((url) => url.endsWith("/api/v1/admin/login"))).toHaveLength(1);
});

test("touch dragging tilts the robot and releases it; hero glass returns after scrolling", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(baseURL!);
  const visual = page.locator(".fc-hero-visual");
  await visual.scrollIntoViewIfNeeded();
  await expect(page.locator(".fc-touch-hint")).toBeVisible();
  const box = (await visual.boundingBox())!;
  const point = {
    clientX: box.x + box.width / 2,
    clientY: box.y + box.height / 2,
    pointerId: 1,
    pointerType: "touch",
    bubbles: true,
  };
  await visual.dispatchEvent("pointerdown", point);
  await visual.dispatchEvent("pointercancel", point);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: point.clientX, y: point.clientY }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: point.clientX + 65, y: point.clientY }],
  });
  await expect
    .poll(() =>
      visual.evaluate((e) =>
        parseFloat((e as HTMLElement).style.getPropertyValue("--fc-pointer-x")),
      ),
    )
    .toBeGreaterThan(8);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect
    .poll(() => visual.evaluate((e) => (e as HTMLElement).style.getPropertyValue("--fc-pointer-x")))
    .toBe("0px");
  await page.evaluate(() => window.scrollTo(0, 0));
  const copy = page.locator(".fc-hero-copy");
  await expect.poll(() => copy.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
  expect(await copy.evaluate((e) => getComputedStyle(e).backdropFilter)).toContain("blur");
  await page.evaluate(() => window.scrollTo(0, 350));
  await expect
    .poll(() => copy.evaluate((e) => Number(getComputedStyle(e).opacity)))
    .toBeLessThan(0.9);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => copy.evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
  await context.close();
});

test("live connection failure stays live and offers the existing service entry", async ({
  page,
}) => {
  await page.route("**/api/v1/**", (route) => route.abort());
  await page.goto("./#/call?location=E1&demo=false");
  await expect(page.locator(".fc-service-page")).toHaveAttribute("data-mode", "live");
  await expect(page.getByRole("alert")).toContainText("服務暫時無法連線");
  await expect(page.getByRole("link", { name: "開啟正式服務" })).toHaveAttribute(
    "href",
    "https://alanlu01.github.io/smart-carrier-web/#/call?location=E1",
  );
  await expect(page.getByTestId("demo-controls")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("flowcharge-ui-preview:flowcharge-demo-state-v2"),
    ),
  ).toBeNull();
});

test("normal rental creates a shared local task and backend completion updates the customer", async ({
  page,
  context,
}) => {
  const calls: string[] = [];
  context.on("request", (r) => {
    if (r.url().includes("/api/v1/")) calls.push(r.url());
  });
  // Freeze both tabs so hosted navigation cannot advance the Demo before manual dispatch.
  const time = new Date();
  const pausedTime = new Date(time.getTime() + 1000);
  await page.clock.install({ time });
  await page.clock.pauseAt(pausedTime);
  await page.goto("./#/call?location=E1&demo=true");
  await page.locator(".fc-service-tile").first().click();
  for (let i = 0; i < 3; i++)
    await page.locator(".fc-flow-step").getByRole("button").first().click();
  await page.getByRole("button", { name: "確認付款並租借", exact: true }).click();
  await page.clock.runFor(1000);
  await expect(page.locator(".fc-task")).toBeVisible();
  const admin = await context.newPage();
  await admin.clock.install({ time });
  await admin.clock.pauseAt(pausedTime);
  await admin.goto(new URL("#/admin?demo=true", page.url()).href);
  await unlockAdmin(admin);
  await expect(admin.getByRole("button", { name: "手動派發", exact: true })).toBeVisible();
  await admin.getByRole("button", { name: "手動派發", exact: true }).click();
  await expect(admin.getByRole("button", { name: "標記完成", exact: true })).toBeVisible();
  await admin.getByRole("button", { name: "標記完成", exact: true }).click();
  await expect(page.getByRole("heading", { name: "租借完成", exact: true })).toBeVisible();
  expect(calls.filter((url) => !url.endsWith("/api/v1/admin/login"))).toEqual([]);
  expect(calls.filter((url) => url.endsWith("/api/v1/admin/login"))).toHaveLength(1);
});

test("second production site defaults to live and preserves the isolated local Demo", async ({
  page,
}) => {
  await page.goto("./#/call?location=E1&demo=true");
  await expect(page.getByTestId("demo-controls")).toBeVisible();
  const demo = await page.evaluate(() =>
    localStorage.getItem("flowcharge-ui-preview:flowcharge-demo-state-v2"),
  );
  await page.goto("./#/call?location=E1");
  await page.reload();
  await expect(page.locator(".fc-service-page")).toHaveAttribute("data-mode", "live");
  await expect(page.locator(".fc-compact-location")).toContainText("正式測試位置");
  await expect(page.getByTestId("demo-controls")).toHaveCount(0);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("flowcharge-ui-preview:flowcharge-demo-state-v2"),
    ),
  ).toBe(demo);
  expect(await page.evaluate(() => localStorage.getItem("flowcharge-demo-state-v2"))).toBeNull();
});

test("phone tilt is opt-in, calibrates and stops while the robot floats independently", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.addInitScript(
    `window.__tiltRequests = 0; DeviceOrientationEvent.requestPermission = async () => {window.__tiltRequests++; return 'granted';};`,
  );
  await page.goto(baseURL!);
  const visual = page.locator(".fc-hero-visual");
  expect(
    await page.evaluate(() => (window as unknown as { __tiltRequests: number }).__tiltRequests),
  ).toBe(0);
  await page.evaluate(() =>
    window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { beta: 45, gamma: 15 })),
  );
  expect(
    await visual.evaluate((e) => (e as HTMLElement).style.getPropertyValue("--fc-pointer-x")),
  ).toBe("0px");
  await page.getByRole("button", { name: "啟用手機傾斜", exact: true }).click();
  await expect(visual).toHaveAttribute("data-tilt", "waiting");
  await page.evaluate(() =>
    window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { beta: 45, gamma: 0 })),
  );
  await expect(visual).toHaveAttribute("data-tilt", "on");
  await page.evaluate(() => {
    for (let i = 0; i < 8; i++)
      window.dispatchEvent(
        new DeviceOrientationEvent("deviceorientation", { beta: 50, gamma: 15 }),
      );
  });
  await expect
    .poll(() =>
      visual.evaluate((e) =>
        parseFloat((e as HTMLElement).style.getPropertyValue("--fc-pointer-x")),
      ),
    )
    .toBeGreaterThan(8);
  expect(
    await page.locator(".fc-robot-float").evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("fc-robot-hover");
  expect(
    await page
      .locator(".fc-orbit-one")
      .evaluate((e) => getComputedStyle(e, "::before").animationName),
  ).toBe("fc-orbit-arc");
  await page.getByRole("button", { name: "關閉手機傾斜", exact: true }).click();
  await expect
    .poll(() => visual.evaluate((e) => (e as HTMLElement).style.getPropertyValue("--fc-pointer-x")))
    .toBe("0px");
  expect(
    await page.evaluate(() => (window as unknown as { __tiltRequests: number }).__tiltRequests),
  ).toBe(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page.locator(".fc-robot-float").evaluate((e) => getComputedStyle(e).animationName),
  ).toBe("none");
  await expect(page.getByRole("button", { name: "啟用手機傾斜", exact: true })).not.toBeVisible();
  await context.close();
});

test("declined sensor permission keeps touch dragging available", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.addInitScript(`DeviceOrientationEvent.requestPermission = async () => 'denied';`);
  await page.goto(baseURL!);
  await page.getByRole("button", { name: "啟用手機傾斜", exact: true }).click();
  await expect(page.locator(".fc-touch-hint")).toContainText("未授權");
  const visual = page.locator(".fc-hero-visual");
  await visual.scrollIntoViewIfNeeded();
  const box = (await visual.boundingBox())!;
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: box.x + box.width / 2 + 65, y: box.y + box.height / 2 }],
  });
  await expect
    .poll(() =>
      visual.evaluate((e) =>
        parseFloat((e as HTMLElement).style.getPropertyValue("--fc-pointer-x")),
      ),
    )
    .toBeGreaterThan(8);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await context.close();
});

test("permission without sensor data falls back cleanly", async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.clock.install();
  await page.addInitScript(`DeviceOrientationEvent.requestPermission = async () => 'granted';`);
  await page.goto(baseURL!);
  await page.getByRole("button", { name: "啟用手機傾斜", exact: true }).click();
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "waiting");
  await page.clock.fastForward(5100);
  await expect(page.locator(".fc-touch-hint")).toContainText("未收到感應");
  await expect(page.getByRole("button", { name: "啟用手機傾斜", exact: true })).toBeEnabled();
  await context.close();
});

test("both consoles require backend authentication, lock on reload and expire", async ({
  page,
}) => {
  await page.clock.install();
  for (const demo of [true, false]) {
    await page.goto(`./#/admin?demo=${demo}`);
    await page.reload();
    await expect(page.getByRole("button", { name: "任務佇列", exact: true })).toHaveCount(0);
    await unlockAdmin(page);
    if (demo)
      await expect(page.getByRole("button", { name: "重設 Demo", exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "管理員登入", exact: true })).toBeVisible();
    await unlockAdmin(page);
    await page.clock.fastForward(1_801_000);
    await expect(page.getByRole("heading", { name: "管理員登入", exact: true })).toBeVisible();
  }
});

test("invalid credentials stay locked and cannot reset Demo", async ({ page }) => {
  await page.route("**/api/v1/admin/login", (route) =>
    route.fulfill({ status: 401, json: { detail: "Invalid password" } }),
  );
  await page.goto("./#/admin?demo=true");
  await page.getByLabel("管理員密碼", { exact: true }).fill("test-only-invalid");
  await page.getByRole("button", { name: "登入管理後台", exact: true }).click();
  await expect(page.getByText("管理員密碼錯誤。", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "重設 Demo", exact: true })).toHaveCount(0);
});

test("QR destinations distinguish both live sites and keep Demo local", async ({ page }) => {
  await page.goto("./#/admin?demo=false");
  await unlockAdmin(page);
  await page.getByRole("button", { name: "QR Code", exact: true }).click();
  const links = page.locator('main a[href*="/call?location="]');
  await expect(links).toHaveCount(1);
  const current = await links.first().getAttribute("href");
  expect(current).toContain("demo=false");
  expect(current).not.toContain("alanlu01.github.io");
  await page.getByLabel("QR Code 連接網站", { exact: true }).selectOption("first");
  await expect(links.first()).toHaveAttribute(
    "href",
    "https://alanlu01.github.io/smart-carrier-web/#/call?location=E1&demo=false",
  );
  await page.getByLabel("QR Code 連接網站", { exact: true }).selectOption("current");
  await expect(links.first()).toHaveAttribute("href", current!);
  await page.goto("./#/admin?demo=true");
  await unlockAdmin(page);
  await page.getByRole("button", { name: "QR Code", exact: true }).click();
  await expect(page.getByLabel("QR Code 連接網站", { exact: true })).toHaveCount(0);
  await expect(links).toHaveCount(4);
  for (const link of await links.all()) {
    expect(await link.getAttribute("href")).toContain("demo=true");
    expect(await link.getAttribute("href")).not.toContain("alanlu01.github.io");
  }
});

test("rentable labels match customer and console without changing slot eligibility", async ({
  page,
}) => {
  await page.goto("./#/call?location=E1&demo=false");
  await page.locator(".fc-service-tile").first().click();
  await page.getByRole("button", { name: "選擇租借方案", exact: true }).click();
  await page.locator(".fc-flow-step").getByRole("button").first().click();
  await expect(page.getByText("可租借", { exact: true })).toHaveCount(3);
  expect(await page.locator("body").innerText()).not.toContain("推估已充飽");
  await page.goto("./#/admin?demo=false");
  await unlockAdmin(page);
  await expect(page.getByText("可租借", { exact: true })).toHaveCount(3);
  await expect(page.getByText("空槽", { exact: true })).toBeVisible();
  expect(await page.locator("body").innerText()).not.toContain("推估已充飽");
});

test("landing journey, knowledge categories and keyboard FAQ work in both languages", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("./");
  await expect(page.locator("#journey li")).toHaveCount(4);
  const preview = page.locator(".fc-service-phone img");
  await preview.scrollIntoViewIfNeeded();
  await expect
    .poll(
      () => preview.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
      { timeout: 45_000 },
    )
    .toBe(true);
  await expect(page.locator(".fc-discovery-card")).toHaveCount(3);
  const faq = page.locator(".fc-faq-item").first();
  await faq.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(faq).toHaveAttribute("open", "");
  await expect(faq.locator("p")).toContainText("透過網頁");
  await page.keyboard.press("Enter");
  await expect(faq).not.toHaveAttribute("open");
  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(preview).toHaveAttribute("src", /flowcharge-services-en.png$/);
  await expect
    .poll(
      () => preview.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
      { timeout: 45_000 },
    )
    .toBe(true);
  await expect(faq.locator("summary")).toContainText("Do I need to download an app?");
  await faq.locator("summary").click();
  await expect(faq.locator("p")).toContainText("browser");
  await page.getByRole("button", { name: "切換成中文" }).click();
  for (const [topic, label] of [
    ["artifact", "文物介紹"],
    ["fact", "冷知識"],
    ["events", "近期展演"],
  ]) {
    await page.locator(`.fc-discovery-${topic} a`).click();
    await expect(page.getByRole("button", { name: label, exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.goto("./");
  }
});

test("all six service icons have colored bases while the rental keeps its glass and gradient", async ({
  page,
}) => {
  await page.goto("./#/call?location=E1&demo=true");
  const icons = page.locator(".fc-service-icon");
  await expect(icons).toHaveCount(6);
  const styles = await icons.evaluateAll((elements) =>
    elements.map((element) => ({
      background: getComputedStyle(element).backgroundColor,
      width: element.getBoundingClientRect().width,
    })),
  );
  expect(
    styles.every((style) => style.background !== "rgba(0, 0, 0, 0)" && style.width >= 28),
  ).toBe(true);
  expect(new Set(styles.map((style) => style.background)).size).toBe(6);
  expect(
    await page
      .locator(".fc-service-tile")
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundImage),
  ).toContain("linear-gradient");
});

for (const [width, height] of [
  [1024, 720],
  [1180, 760],
  [1366, 900],
  [768, 1024],
]) {
  test(`touch tablet ${width}x${height}: controls and complete caption stay separate`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto(baseURL!);
    for (const language of ["zh", "en"]) {
      if (language === "en") await page.getByRole("button", { name: "Switch to English" }).click();
      await expect(
        page.getByRole("button", {
          name: language === "zh" ? "啟用手機傾斜" : "Enable phone tilt",
          exact: true,
        }),
      ).toBeVisible();
      const controls = (await page.locator(".fc-motion-controls").boundingBox())!;
      const caption = (await page.locator(".fc-feature-caption").boundingBox())!;
      const ribbon = (await page.locator(".fc-hero-ribbon").boundingBox())!;
      expect(controls.y + controls.height).toBeLessThanOrEqual(caption.y);
      expect(caption.y + caption.height).toBeLessThanOrEqual(ribbon.y);
      if (width > height) expect(ribbon.y + ribbon.height).toBeLessThanOrEqual(height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      for (const feature of await page.locator(".fc-hotspot").all()) {
        await feature.click();
        const fits = await page
          .locator(".fc-feature-caption")
          .evaluate((element) => element.scrollHeight <= element.clientHeight);
        expect(fits).toBe(true);
      }
    }
    await page.screenshot({
      path: `test-results/tablet-${width}-${height}.png`,
      fullPage: false,
      animations: "disabled",
    });
    await context.close();
  });
}

test("denied tilt can retry after reload and recover when the browser grants permission", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 720 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.addInitScript(
    `window.__tiltRequests = 0; DeviceOrientationEvent.requestPermission = async () => { window.__tiltRequests++; return sessionStorage.getItem('qa-tilt-allowed') === 'true' ? 'granted' : 'denied'; };`,
  );
  await page.goto(baseURL!);
  await page.getByRole("button", { name: "啟用手機傾斜", exact: true }).click();
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "denied");
  await page.getByRole("button", { name: "傾斜開啟說明", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Safari");
  await expect(dialog.getByLabel("網站網址", { exact: true })).toHaveValue(page.url());
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "重新申請傾斜", exact: true }).click();
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "denied");
  expect(
    await page.evaluate(() => (window as unknown as { __tiltRequests: number }).__tiltRequests),
  ).toBe(2);
  await page.reload();
  await expect(page.getByRole("button", { name: "啟用手機傾斜", exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { __tiltRequests: number }).__tiltRequests),
  ).toBe(0);
  await page.getByRole("button", { name: "啟用手機傾斜", exact: true }).click();
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "denied");
  await page.evaluate(() => sessionStorage.setItem("qa-tilt-allowed", "true"));
  await page.getByRole("button", { name: "重新申請傾斜", exact: true }).click();
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "waiting");
  await page.evaluate(() =>
    window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { beta: 30, gamma: 0 })),
  );
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "on");
  await context.close();
});

test("both home Demo entries reset to one rental and one return while refresh and the console preserve changes", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("./#/call?location=E1&demo=true");
  const rent = page.getByTestId("availability-rent").locator("b");
  const returned = page.getByTestId("availability-return").locator("b");
  await expect(rent).toHaveText("1");
  await expect(returned).toHaveText("1");
  const admin = await context.newPage();
  await admin.goto(new URL("#/admin?demo=true", page.url()).href);
  await unlockAdmin(admin);
  for (const entry of [0, 1]) {
    await admin.getByLabel("槽位 1", { exact: true }).selectOption("charging");
    await admin.getByLabel("槽位 3", { exact: true }).selectOption("charging");
    await expect(rent).toHaveText("0");
    await expect(returned).toHaveText("0");
    await page.reload();
    await expect(rent).toHaveText("0");
    await expect(returned).toHaveText("0");
    await page.goto("./");
    const link = page.getByRole("link", { name: "操作體驗", exact: true }).nth(entry);
    await link.hover();
    await expect(admin.getByLabel("槽位 1", { exact: true })).toHaveValue("charging");
    await link.click();
    await expect(rent).toHaveText("1");
    await expect(returned).toHaveText("1");
    await expect(page).not.toHaveURL(/preview/);
    await expect(admin.getByLabel("槽位 1", { exact: true })).toHaveValue("available");
    await expect(admin.getByLabel("槽位 2", { exact: true })).toHaveValue("charging");
    await expect(admin.getByLabel("槽位 3", { exact: true })).toHaveValue("empty");
  }
});

for (const [width, height] of [
  [1440, 960],
  [390, 844],
  [1024, 720],
]) {
  test(`stable upper-edge animation ${width}x${height}: no repeated toggling at rest and both directions reveal`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: width !== 1440,
      isMobile: width !== 1440,
    });
    const page = await context.newPage();
    await page.goto(baseURL!);
    await expect(page.locator(".fc-landing")).toHaveClass(/fc-motion-ready/);
    await expect(page.locator(".fc-scroll-progress")).toHaveCSS("height", "5px");
    for (const selector of [".fc-story", ".fc-journey-step", ".fc-discovery-card"]) {
      const element = page.locator(selector).first();
      await element.scrollIntoViewIfNeeded();
      await expect(element).toHaveClass(/is-revealed/);
      const stable = await element.evaluate(async (element) => {
        let top = 0;
        for (
          let current: HTMLElement | null = element as HTMLElement;
          current;
          current = current.offsetParent as HTMLElement | null
        )
          top += current.offsetTop;
        const bottom = top + (element as HTMLElement).offsetHeight;
        scrollTo(0, bottom + 8);
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
        );
        let changes = 0;
        const observer = new MutationObserver(() => changes++);
        observer.observe(element, { attributes: true, attributeFilter: ["class"] });
        await new Promise<void>((resolve) => {
          let frames = 0;
          const sample = () => {
            if (++frames === 75) resolve();
            else requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        });
        observer.disconnect();
        return { changes, top, bottom };
      });
      expect(stable.changes).toBe(0);
      await expect(element).not.toHaveClass(/is-revealed/);
      await expect(element).toHaveClass(/is-above/);
      await page.evaluate((bottom) => scrollTo(0, bottom - 40), stable.bottom);
      await expect(element).toHaveClass(/is-revealed/);
      await page.evaluate(() => scrollTo(0, 0));
      await expect(element).not.toHaveClass(/is-revealed/);
    }
    await context.close();
  });
}

test("a rejected native permission request leaves retry available", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.addInitScript(
    `let attempts=0; DeviceOrientationEvent.requestPermission = async () => { if (++attempts === 1) throw new DOMException('Permission denied', 'NotAllowedError'); return 'granted'; };`,
  );
  await page.goto(baseURL!);
  await page.getByRole("button", { name: "啟用手機傾斜", exact: true }).click();
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "denied");
  await page.getByRole("button", { name: "重新申請傾斜", exact: true }).click();
  await expect(page.locator(".fc-hero-visual")).toHaveAttribute("data-tilt", "waiting");
  await context.close();
});
