import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

const boardOverflowAt = async (page: Page, board: Locator, width: number): Promise<number> => {
  await page.setViewportSize({ width, height: 900 });
  return await board.evaluate((el) => el.scrollWidth - el.clientWidth);
};

test("board does not show a horizontal scrollbar on desktop", async ({ page }) => {
  await page.goto("/debugger?bot=random&setupHand=012345&first=0&lang=pl");
  await page.getByRole("button", { name: "Zacznij rundę" }).click();
  const board = page.locator("[data-board-wrap]");
  await expect(page.locator("section.table-scene article")).toHaveCount(7);
  expect(await boardOverflowAt(page, board, 1280)).toBe(0);
  expect(await boardOverflowAt(page, board, 1700)).toBe(0);
});
