import { test, expect, type Page } from "@playwright/test";

const TEST_EMAIL = "playwright@test.com";
const TEST_PASSWORD = "testpass123";
async function login(page: Page) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(TEST_EMAIL);
  await page.locator('input[type="password"]').fill(TEST_PASSWORD);
  await page.locator("button.auth-submit").click();
  await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
}

// Login + create a session via UI and wait for WebSocket
async function loginAndStartSession(page: Page) {
  await login(page);
  const sessionInput = page.locator('input[placeholder*="hội thoại"]');
  await sessionInput.fill("PW Test");
  await page.locator("button:has-text('+')").click();
  // Wait for session to be active and WS connected
  await expect(page.locator(".conn-badge")).toContainText(/trực tuyến/i, { timeout: 15000 });
}

test.describe("Chat interface", () => {
  test("giao diện chat load đúng sau khi login", async ({ page }) => {
    await login(page);
    await expect(page.locator(".app-nav")).toBeVisible();
    await expect(page.locator("textarea.composer-textarea")).toBeVisible();
    await expect(page.locator("button.composer-send")).toBeVisible();
    await expect(page.locator("button.nav-logout")).toBeVisible();
  });

  test("hiển thị empty state khi chưa có tin nhắn", async ({ page }) => {
    await login(page);
    await expect(page.locator(".transcript-empty")).toBeVisible({ timeout: 5000 });
  });

  test("quick action chips hiển thị", async ({ page }) => {
    await login(page);
    await expect(page.locator(".quick-action-chip").first()).toBeVisible({ timeout: 5000 });
  });

  test("gửi tin nhắn qua composer", async ({ page }) => {
    await loginAndStartSession(page);
    const textarea = page.locator("textarea.composer-textarea");
    await textarea.fill("Xin chào");
    await page.locator("button.composer-send").click();
    await expect(page.locator(".msg--user").first()).toBeVisible({ timeout: 8000 });
    await expect(page.locator(".msg--user").first()).toContainText("Xin chào");
    await expect(textarea).toHaveValue("");
  });

  test("Enter gửi tin nhắn, Shift+Enter xuống dòng", async ({ page }) => {
    await loginAndStartSession(page);
    const textarea = page.locator("textarea.composer-textarea");

    // Shift+Enter should NOT send
    await textarea.fill("dòng 1");
    await textarea.press("Shift+Enter");
    await expect(page.locator(".msg--user")).toHaveCount(0);

    // Enter should send
    await textarea.press("Enter");
    await expect(page.locator(".msg--user").first()).toBeVisible({ timeout: 8000 });
  });

  test("nhận phản hồi từ AI", async ({ page }) => {
    await loginAndStartSession(page);
    await page.locator("textarea.composer-textarea").fill("Bạn là ai?");
    await page.locator("button.composer-send").click();
    await expect(page.locator(".msg--ai").first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".msg--ai .msg-body").first()).not.toBeEmpty({ timeout: 30000 });
  });

  test("logout → redirect /login, cookie mất", async ({ page }) => {
    await login(page);
    await page.locator("button.nav-logout").click();
    await expect(page).toHaveURL(/\/login/, { timeout: 8000 });
    await page.goto("/chat");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("Sidebar & Sessions", () => {
  test("sidebar hiển thị với 2 tab", async ({ page }) => {
    await login(page);
    await expect(page.locator(".app-sidebar")).toBeVisible({ timeout: 5000 });
    await expect(page.locator(".sidebar-tabs button").first()).toBeVisible();
  });

  test("tạo session mới từ sidebar", async ({ page }) => {
    await login(page);
    const sessionInput = page.locator('input[placeholder*="hội thoại"]');
    await sessionInput.fill("Hội thoại mới");
    await page.locator("button:has-text('+')").click();
    await expect(page.locator(".session-item").first()).toBeVisible({ timeout: 6000 });
  });

  test("quick action chip gửi được tin nhắn", async ({ page }) => {
    await loginAndStartSession(page);
    const chip = page.locator(".quick-action-chip").first();
    await chip.click();
    await expect(page.locator(".msg--user").first()).toBeVisible({ timeout: 8000 });
  });
});
