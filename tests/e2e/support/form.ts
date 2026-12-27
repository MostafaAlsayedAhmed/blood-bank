import { expect, type Page } from "@playwright/test";

/** Picks an ISO date in the custom date picker (English UI) opened from the field labelled `label`. */
export async function pickDate(page: Page, label: string, iso: string): Promise<void> {
  const [year, month, day] = iso.split("-").map(Number) as [number, number, number];
  await page.getByRole("button", { name: label, exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: /year/i }).selectOption(String(year));
  await dialog.getByRole("combobox", { name: /month/i }).selectOption(String(month - 1));
  const monthName = new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
  await dialog.getByRole("button", { name: new RegExp(`${monthName} ${day}(st|nd|rd|th), ${year}`) }).click();
  await expect(dialog).toBeHidden();
}

/** When Turnstile is configured, waits until the widget has written its token into the form. */
export async function waitForTurnstile(page: Page): Promise<void> {
  if ((await page.getByTestId("turnstile").count()) === 0) return;
  await expect(page.locator('input[name="cf-turnstile-response"]')).toHaveValue(/.+/, { timeout: 20_000 });
}
