import { test, expect, type Page } from "@playwright/test";

const TEST_EMAIL = "playwright@test.com";
const TEST_PASSWORD = "testpass123";
const TEST_NAME = "Test User";

// Helper: fill & submit login form
async function doLogin(page: Page, email = TEST_EMAIL, password = TEST_PASSWORD) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.locator("button.auth-submit").click();
}

test.describe("Auth flow", () => {
  test("redirect / → /login khi chưa đăng nhập", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);
  });

  test("redirect /chat → /login khi chưa đăng nhập", async ({ page }) => {
    await page.goto("/chat");
    await expect(page).toHaveURL(/\/login/);
  });

  test("trang login hiển thị đúng", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /schoolshine/i })).toBeVisible();
    await expect(page.locator(".auth-tabs button").first()).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator("button.auth-submit")).toBeVisible();
  });

  test("login thất bại với sai mật khẩu → hiện lỗi", async ({ page }) => {
    await doLogin(page, TEST_EMAIL, "wrongpass123");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator(".auth-error")).toBeVisible({ timeout: 6000 });
  });

  test("login thành công → redirect /chat", async ({ page }) => {
    await doLogin(page);
    await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });
  });

  test("đã login → vào /login redirect sang /chat", async ({ page }) => {
    await doLogin(page);
    await expect(page).toHaveURL(/\/chat/, { timeout: 10000 });

    await page.goto("/login");
    await expect(page).toHaveURL(/\/chat/);
  });
});

test.describe("Register flow", () => {
  test("switch sang tab Tạo tài khoản", async ({ page }) => {
    await page.goto("/login");
    // Click the register tab (second tab)
    await page.locator(".auth-tabs button").nth(1).click();
    // Name field should appear
    await expect(page.locator('input[placeholder="Nguyễn Văn A"]')).toBeVisible({ timeout: 4000 });
    await expect(page.locator("button.auth-submit")).toContainText(/tạo tài khoản/i);
  });

  test("đăng ký với email đã tồn tại → lỗi", async ({ page }) => {
    await page.goto("/login");
    await page.locator(".auth-tabs button").nth(1).click();
    await page.locator('input[placeholder="Nguyễn Văn A"]').fill(TEST_NAME);
    await page.locator('input[type="email"]').fill(TEST_EMAIL);
    await page.locator('input[type="password"]').fill(TEST_PASSWORD);
    await page.locator("button.auth-submit").click();
    await expect(page.locator(".auth-error")).toBeVisible({ timeout: 8000 });
  });
});
