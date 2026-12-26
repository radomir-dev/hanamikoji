import { readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

export const fixtureLogPath = path.resolve(import.meta.dirname, "../../tests/fixtures/bga-rematch.logs");

export const uploadText = (): string => readFileSync(fixtureLogPath, "utf-8").trim();

export const reviewerToken = (): string => {
  const raw: unknown = JSON.parse(uploadText());
  const compact = Buffer.from(JSON.stringify(raw), "utf-8");
  return gzipSync(compact, { level: 9 }).toString("base64url");
};
