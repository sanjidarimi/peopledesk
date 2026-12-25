import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const EMPLOYEE_EMAIL = process.env.E2E_EMPLOYEE_EMAIL;
const EMPLOYEE_PASSWORD = process.env.E2E_EMPLOYEE_PASSWORD;

test.describe("PeopleDesk E2E Smoke Suite", () => {
  test("public website routes render cleanly", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    for (const path of ["/about", "/features", "/contact", "/faq", "/privacy", "/terms"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });

  test("login screen renders responsively", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
  });

  test("admin can navigate core HRMS & task views", async ({ page }) => {
    test.skip(
      !ADMIN_EMAIL || !ADMIN_PASSWORD,
      "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run authenticated admin smoke test",
    );

    await page.goto("/login");
    await page.getByLabel(/email/i).fill(ADMIN_EMAIL!);
    await page.getByLabel(/password/i).fill(ADMIN_PASSWORD!);
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: /dashboard/i })).toBeVisible();

    await page.goto("/employees");
    await expect(page.getByRole("heading", { name: /employees/i })).toBeVisible();

    await page.goto("/projects");
    await expect(page.getByRole("heading", { name: /projects/i })).toBeVisible();

    await page.goto("/tasks");
    await expect(page.getByRole("heading", { name: /tasks/i })).toBeVisible();
  });

  test("employee is blocked from /employees and can open My Tasks", async ({ page }) => {
    test.skip(
      !EMPLOYEE_EMAIL || !EMPLOYEE_PASSWORD,
      "Set E2E_EMPLOYEE_EMAIL and E2E_EMPLOYEE_PASSWORD to run authenticated employee smoke test",
    );

    await page.goto("/login");
    await page.getByLabel(/email/i).fill(EMPLOYEE_EMAIL!);
    await page.getByLabel(/password/i).fill(EMPLOYEE_PASSWORD!);
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: /welcome/i })).toBeVisible();

    await page.goto("/employees");
    await expect(page.getByText(/access denied/i)).toBeVisible();

    await page.goto("/my-tasks");
    await expect(page.getByRole("heading", { name: /my tasks/i })).toBeVisible();
  });
});
