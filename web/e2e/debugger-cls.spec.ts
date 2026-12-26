import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

import { createClsTracker } from "./cls-tracker.ts";
import type { ClsTracker } from "./cls-tracker.ts";
import { debuggerStateAt } from "./debugger-api.ts";
import { installLayoutShiftObserver } from "./layout-shift.ts";

test.beforeEach(async ({ page }) => {
  await installLayoutShiftObserver(page);
});

const startGame = async (page: Page, tracker: ClsTracker): Promise<void> => {
  await tracker.measure("setup load", {}, async () => {
    await page.goto("/debugger?bot=random&setupHand=012345&first=0");
    await expect(page.getByRole("button", { name: "Rozpocznij grę" })).toBeEnabled();
  });
  await tracker.measure("start game", {}, async () => {
    await page.getByRole("button", { name: "Rozpocznij grę" }).click();
    await expect(page.locator(".action-tabs")).toBeVisible();
  });
};

const playOpponentAction = async (page: Page, tracker: ClsTracker): Promise<void> => {
  await tracker.measure("pick elimination", {}, async () => {
    await page.getByRole("button", { name: "Eliminacja", exact: true }).click();
    await expect(page.getByRole("button", { name: "Wykonaj: Eliminacja" })).toBeEnabled();
  });
  const poolCards = page.locator(".action-deck .pool-card:not([disabled])");
  await tracker.measure("pick first card", {}, async () => {
    await poolCards.first().click();
    await expect(page.getByRole("button", { name: "Wykonaj: Eliminacja" })).toBeDisabled();
  });
  await tracker.measure("pick second card", {}, async () => {
    await poolCards.first().click();
    await expect(page.getByRole("button", { name: "Wykonaj: Eliminacja" })).toBeEnabled();
  });
  await tracker.measure("submit elimination", {}, async () => {
    await page.getByRole("button", { name: "Wykonaj: Eliminacja" }).click();
    await expect(page.getByRole("heading", { name: "Dobierz kartę" })).toBeVisible();
  });
};

const playBotTurn = async (page: Page, tracker: ClsTracker): Promise<void> => {
  await tracker.measure("pick draw card", {}, async () => {
    await page.locator(".draw-card").first().click();
    await expect(page.getByRole("button", { name: "Zatwierdź" })).toBeEnabled();
  });
  await tracker.measure("confirm draw", {}, async () => {
    await page.getByRole("button", { name: "Zatwierdź" }).click();
    await expect(page.getByRole("heading", { name: "Bot gotowy do policzenia ruchu" })).toBeVisible();
  });
  await tracker.measure("calculate bot action", {}, async () => {
    await page.getByRole("button", { name: "Policz ruch bota" }).click();
    await expect(page.getByRole("button", { name: "Policz ruch bota" })).toHaveCount(0);
    await expect(page.locator(".prompt:not(.busy)")).toBeVisible();
  });
};

const pickHandCards = async (page: Page, tracker: ClsTracker, index: number): Promise<void> => {
  if (index > 6) {
    return;
  }
  await tracker.measure(`pick hand card ${index}`, {}, async () => {
    await page.locator(".card-picker .card-choice:not([disabled])").first().click();
  });
  await pickHandCards(page, tracker, index + 1);
};

test("setup screen, game start, opponent action and bot turn", async ({ page }) => {
  const tracker = createClsTracker(page, "debugger game");
  await startGame(page, tracker);
  await playOpponentAction(page, tracker);
  await playBotTurn(page, tracker);
  tracker.assertClean();
});

test("restored offer choice", async ({ page, request }) => {
  const token = await debuggerStateAt(request, "human_choice");
  const tracker = createClsTracker(page, "debugger restore");
  await tracker.measure("restore offer", {}, async () => {
    await page.goto(`/debugger?h=${encodeURIComponent(token)}`);
    await expect(page.locator(".offer-row")).toBeVisible();
  });
  await tracker.measure("pick offer", {}, async () => {
    await page.locator(".offer-button").first().click();
    await expect(page.getByRole("button", { name: "Zatwierdź" })).toBeEnabled();
  });
  await tracker.measure("confirm offer", {}, async () => {
    await page.getByRole("button", { name: "Zatwierdź" }).click();
    await expect(page.locator(".offer-row")).toHaveCount(0);
    await expect(page.locator(".prompt:not(.busy)")).toBeVisible();
  });
  tracker.assertClean();
});

test("new round setup modal", async ({ page, request }) => {
  const token = await debuggerStateAt(request, "setup");
  const tracker = createClsTracker(page, "debugger round");
  await tracker.measure("restore round setup", {}, async () => {
    await page.goto(`/debugger?h=${encodeURIComponent(token)}`);
    await expect(page.getByRole("heading", { name: /Ustaw rękę bota na rundę/u })).toBeVisible();
  });
  await pickHandCards(page, tracker, 1);
  await expect(page.getByRole("button", { name: "Zacznij rundę" })).toBeEnabled();
  await tracker.measure("start round", {}, async () => {
    await page.getByRole("button", { name: "Zacznij rundę" }).click();
    await expect(page.getByRole("heading", { name: /Ustaw rękę bota na rundę/u })).toHaveCount(0);
    await expect(page.locator(".prompt:not(.busy)")).toBeVisible();
  });
  tracker.assertClean();
});
