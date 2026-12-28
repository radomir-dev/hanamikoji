import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const root = path.resolve(import.meta.dirname, "..");
const source = path.join(root, "web/public/css-art");
const output = path.join(root, "web/public/art");
const filter = process.argv.slice(2);

const FREEZE = "*{animation:none!important;transition:none!important}";
const TOKEN = ".big{width:1000px!important}.big .token{--t:.9!important}body{background:transparent!important;padding:0!important}";
const TILE = ":root{--k:1!important}body,form,section,.set{display:block!important;padding:0!important}";

const scenes = [];
for (const file of readdirSync(source)) {
  const name = file.replace("_css_art.html", "");
  if (name === "kafelki_akcji") {
    scenes.push({ name, file, kind: "tile" });
  } else if (name === "zeton_przychylnosci") {
    scenes.push({ name, file, kind: "token" });
  } else {
    scenes.push({ name, file, kind: "card" });
  }
}

const encode = (png, webp) =>
  execFileSync("cwebp", ["-quiet", "-q", "80", "-alpha_q", "90", "-m", "6", png, "-o", webp]);

const shoot = async (page, selector, png, scale) => {
  const element = await page.$(selector);
  await element.screenshot({ path: png, omitBackground: true, scale: "device" });
  return scale;
};

const open = async (browser, { file, kind }, scale) => {
  const size = kind === "tile" ? { width: 1000, height: 1000 } : { width: 1000, height: kind === "token" ? 1000 : 1500 };
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: scale });
  await page.goto(`file://${path.join(source, file)}`);
  await page.addStyleTag({ content: FREEZE + (kind === "token" ? TOKEN : kind === "tile" ? TILE : "") });
  await page.evaluate(() => document.fonts.ready);
  return page;
};

const render = async (browser, scene, tmp) => {
  const { name, kind } = scene;
  const scale = kind === "tile" ? 1 : 0.75;
  const page = await open(browser, scene, scale);
  const targets = kind === "tile" ? [...Array(8).keys()].map((n) => [`label.tile >> nth=${n}`, `${name}-${n}`]) : [[kind === "token" ? ".big" : ".stage", name]];
  for (const [selector, out] of targets) {
    const png = path.join(tmp, `${out}.png`);
    await shoot(page, selector, png, scale);
    encode(png, path.join(output, `${out}.webp`));
    console.log(out);
  }
  await page.close();
};

mkdirSync(output, { recursive: true });
const tmp = mkdtempSync(path.join(tmpdir(), "render-art-"));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const scene of scenes.filter(({ name }) => filter.length === 0 || filter.includes(name))) {
  await render(browser, scene, tmp);
}
await browser.close();
rmSync(tmp, { recursive: true });
