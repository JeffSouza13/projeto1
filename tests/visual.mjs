import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: "http://localhost:3100" });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    for (const route of [
      "login",
      "signup",
      "forgot-password",
      "reset-password",
    ]) {
      await page.goto("/" + route);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("main img").first()).toHaveJSProperty(
        "complete",
        true,
      );
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (route === "login") {
        await page.getByText("Mostrar", { exact: true }).click();
        await expect(page.locator("input[name=password]")).toHaveAttribute(
          "type",
          "text",
        );
        await page.getByRole("button", { name: "Entrar", exact: true }).click();
        await expect(page.locator("form .text-danger").first()).toBeVisible();
      }
    }
    console.log(width, "OK");
  }
  for (const path of [
    "/dashboard",
    "/profile",
    "/admin/users",
    "/admin/systems",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login/);
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
