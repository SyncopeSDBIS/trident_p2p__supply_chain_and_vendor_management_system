import { expect, test } from "@playwright/test";

test.describe("TRIDENT ERP — Built SPA Smoke Tests", () => {
  test("redirects unauthenticated root navigation to /login without runtime errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });

    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Keep me signed in")).toBeChecked();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
    expect(pageErrors).toEqual([]);
  });

  test("validates empty login credentials via Zod schema", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.getByText("Username is required")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();
  });

  test("toggles between light and dark theme on the login page", async ({ page }) => {
    await page.goto("/login");

    const initialDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    await page.getByRole("button", { name: /Switch to (dark|light) mode/i }).click();

    const toggledDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    expect(toggledDark).toBe(!initialDark);
  });

  test("protects authenticated ERP routes from anonymous access", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/system/data-rest");
    await expect(page).toHaveURL(/\/login$/);
  });
});
