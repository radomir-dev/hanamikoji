import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

const BOT = "random";
const SETUP_HAND = "012345";
const MAX_STEPS = 250;
const ATTEMPTS = 8;

const tokenOf = (page: Page): string => new URL(page.url()).searchParams.get("h") ?? "";

const targetVisible = async (page: Page, target: string): Promise<boolean> => {
  if (target === "human_choice") {
    return await page.locator(".offer-row").isVisible();
  }
  if (target === "setup") {
    return await page.locator(".card-picker").isVisible();
  }
  return false;
};

const clickHandCards = async (page: Page, left: number): Promise<void> => {
  if (left === 0) {
    return;
  }
  const card = page.locator(".card-picker .card-choice:not([disabled])").first();
  if ((await card.count()) === 0) {
    return;
  }
  await card.click();
  await clickHandCards(page, left - 1);
};

const startSetupRound = async (page: Page): Promise<void> => {
  await clickHandCards(page, 6);
  await page.getByRole("button", { name: /Zacznij rundę|Start round/u }).click();
  await page.waitForTimeout(150);
};

const tryPoolCards = async (page: Page, left: number): Promise<boolean> => {
  const submit = page.locator(".prompt .mt-auto button:not([disabled])").last();
  if ((await submit.count()) > 0) {
    await submit.click();
    await page.waitForTimeout(150);
    return true;
  }
  if (left === 0) {
    return false;
  }
  const card = page.locator(".pool-card:not([disabled])").first();
  if ((await card.count()) === 0) {
    return false;
  }
  await card.click();
  await page.waitForTimeout(20);
  return await tryPoolCards(page, left - 1);
};

const playActionTile = async (page: Page, index: number, total: number): Promise<boolean> => {
  if (index >= total) {
    throw new Error("could not submit a human action");
  }
  const tiles = page.locator(".action-tabs button:not([disabled])");
  await tiles.nth(index).click();
  await page.waitForTimeout(20);
  if (await tryPoolCards(page, 4)) {
    return true;
  }
  return await playActionTile(page, index + 1, total);
};

const playHumanAction = async (page: Page): Promise<void> => {
  const total = await page.locator(".action-tabs button:not([disabled])").count();
  await playActionTile(page, 0, total);
};

const clickPromptButton = async (page: Page, selector: string, waitMs: number): Promise<boolean> => {
  const button = page.locator(selector).first();
  if (!(await button.isVisible().catch(() => false))) {
    return false;
  }
  await button.click();
  await page.waitForTimeout(waitMs);
  return true;
};

const clickFooterButton = async (page: Page): Promise<boolean> => {
  const button = page.locator(".prompt .mt-auto button:not([disabled])").last();
  if ((await button.count()) === 0) {
    return false;
  }
  await button.click();
  await page.waitForTimeout(200);
  return true;
};

const driveStep = async (page: Page): Promise<void> => {
  if (await clickPromptButton(page, ".offer-row .pick-card", 150)) {
    return;
  }
  if (await page.locator(".card-picker").isVisible()) {
    await startSetupRound(page);
    return;
  }
  if (await page.locator(".action-tabs").isVisible()) {
    await playHumanAction(page);
    return;
  }
  if (await clickPromptButton(page, ".prompt .pick-card", 200)) {
    return;
  }
  if (await clickFooterButton(page)) {
    return;
  }
  await page.waitForTimeout(100);
};

const waitForToken = async (page: Page): Promise<string> => {
  let token = tokenOf(page);
  await expect.poll(() => tokenOf(page)).not.toBe("");
  token = tokenOf(page);
  return token;
};

const driveUntil = async (page: Page, target: string, step: number): Promise<string | null> => {
  if (await targetVisible(page, target)) {
    return await waitForToken(page);
  }
  if (step >= MAX_STEPS) {
    return null;
  }
  if (
    await page
      .getByRole("heading", { name: /Koniec gry|Game over/u })
      .isVisible()
      .catch(() => false)
  ) {
    return null;
  }
  await driveStep(page);
  return await driveUntil(page, target, step + 1);
};

const attemptAt = async (page: Page, target: string): Promise<string | null> => {
  await page.goto(`/debugger?bot=${BOT}&setupHand=${SETUP_HAND}&first=0&lang=pl`);
  await page.getByRole("button", { name: /Rozpocznij grę|Start game/u }).click();
  await page.waitForTimeout(200);
  return await driveUntil(page, target, 0);
};

const retryAt = async (page: Page, target: string, left: number): Promise<string> => {
  const state = await attemptAt(page, target);
  if (state !== null) {
    return state;
  }
  if (left <= 1) {
    throw new Error(`could not reach ${target}`);
  }
  return await retryAt(page, target, left - 1);
};

export const debuggerStateAt = async (page: Page, target: string): Promise<string> =>
  await retryAt(page, target, ATTEMPTS);
