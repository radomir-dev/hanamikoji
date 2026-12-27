import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { createClsTracker } from "./cls-tracker.ts";
import type { ClsTracker } from "./cls-tracker.ts";
import { installLayoutShiftObserver } from "./layout-shift.ts";
import { fixtureLogPath, reviewerToken } from "./reviewer-fixture.ts";

test.beforeEach(async ({ page }) => {
  await installLayoutShiftObserver(page);
});

const loadBoard = async (page: Page, tracker: ClsTracker): Promise<void> => {
  const token = reviewerToken();
  await tracker.measure("load deep link", {}, async () => {
    await page.goto(`/reviewer?log=${token}`);
    await expect(page.locator(".step-list")).toBeVisible();
    await expect(page.locator(".table-scene")).toBeVisible();
  });
};

interface NavigateOptions {
  label: string;
  button: string;
  step: number;
}

const navigateTo = async (page: Page, tracker: ClsTracker, options: NavigateOptions): Promise<void> => {
  await tracker.measure(options.label, {}, async () => {
    await page.getByRole("button", { name: options.button }).click();
    await expect(page.locator(".topbar-info")).toContainText(`krok ${options.step} /`);
  });
};

const clickSidebarStep = async (page: Page, tracker: ClsTracker, index: number, step: number): Promise<void> => {
  await tracker.measure(`sidebar step ${step}`, {}, async () => {
    await page.locator(".step-item").nth(index).click();
    await expect(page.locator(".topbar-info")).toContainText(`krok ${step} /`);
  });
};

const click = async (tracker: ClsTracker, label: string, target: Locator): Promise<void> => {
  await tracker.measure(label, {}, async () => {
    await target.click();
  });
};

const switchToOpenCards = async (page: Page, tracker: ClsTracker): Promise<void> => {
  const open = page.getByRole("button", { name: "Otwarte karty" });
  await click(tracker, "view switch to open cards", open);
  await expect(open).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Karta nieznana")).toHaveCount(0);
};

test("deep link load, step navigation and view toggle", async ({ page }) => {
  const tracker = createClsTracker(page, "reviewer board");
  await loadBoard(page, tracker);
  await navigateTo(page, tracker, { label: "next step 1", button: "Następny", step: 2 });
  await navigateTo(page, tracker, { label: "next step 2", button: "Następny", step: 3 });
  await navigateTo(page, tracker, { label: "next step 3", button: "Następny", step: 4 });
  await navigateTo(page, tracker, { label: "previous step", button: "Poprzedni", step: 3 });
  await clickSidebarStep(page, tracker, 7, 8);
  const other = page.locator("[data-view]").nth(1);
  await click(tracker, "view switch to opponent", other);
  await expect(other).toHaveAttribute("aria-pressed", "true");
  await click(tracker, "view switch to hero", page.locator("[data-view]").first());
  await expect(other).toHaveAttribute("aria-pressed", "false");
  await switchToOpenCards(page, tracker);
  tracker.assertClean();
});

test("upload drawer open and close", async ({ page }) => {
  const tracker = createClsTracker(page, "reviewer drawer");
  await loadBoard(page, tracker);
  await tracker.measure("open upload drawer", {}, async () => {
    await page.getByRole("button", { name: "Wczytaj log" }).click();
    await expect(page.locator(".upload-drawer")).toBeVisible();
  });
  await tracker.measure("close upload drawer", {}, async () => {
    await page.getByRole("button", { name: "Ukryj wczytywanie" }).click();
    await expect(page.locator(".upload-drawer")).toHaveCount(0);
  });
  tracker.assertClean();
});

test("invalid token upload screen and uploaded log file", async ({ page }) => {
  const tracker = createClsTracker(page, "reviewer upload");
  await tracker.measure("invalid token load", {}, async () => {
    await page.goto("/reviewer?log=not-a-token");
    await expect(page.locator(".log-upload")).toBeVisible();
    await expect(page.getByRole("alert")).toBeVisible();
  });
  await tracker.measure("upload log file", {}, async () => {
    await page.locator('input[type="file"]').setInputFiles(fixtureLogPath);
    await page.getByRole("button", { name: "Wyślij plik" }).click();
    await expect(page.locator(".step-list")).toBeVisible();
    await expect(page.locator(".table-scene")).toBeVisible();
  });
  tracker.assertClean();
});
