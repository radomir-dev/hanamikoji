import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { errorMessage, parseLog, postLog } from "./review-api.ts";
import type { ReviewData } from "./types.ts";
import type { LogSource } from "./use-log-source.ts";
import type { ReviewQuery } from "./use-review-query.ts";

interface UploadContext {
  query: ReviewQuery;
  log: LogSource;
  file: File | null;
  text: string;
  setFile: Dispatch<SetStateAction<File | null>>;
  setText: Dispatch<SetStateAction<string>>;
  setError: Dispatch<SetStateAction<string>>;
  setBusy: Dispatch<SetStateAction<boolean>>;
}

export interface UploadLog {
  file: File | null;
  text: string;
  error: string;
  busy: boolean;
  open: boolean;
  handleToggle: () => void;
  handleSetFile: (file: File | null) => void;
  handleSetText: (text: string) => void;
  handleSendFile: () => void;
  handleSendText: () => void;
}

const applyUpload = (query: ReviewQuery, log: LogSource, result: ReviewData): void => {
  log.setData(result);
  log.setLoadError("");
  const { source } = result;
  void query.setLog(source !== undefined && source !== "" ? source : null, { history: "push" });
  void query.setHero(result.hero, { history: "replace" });
  void query.setStep(1, { history: "replace" });
  void query.setView(null, { history: "replace" });
  void query.setMode(null, { history: "replace" });
  void query.setUploadOpen(false, { history: "replace" });
};

const uploadPayload = async (ctx: UploadContext, payload: unknown): Promise<void> => {
  ctx.setBusy(true);
  ctx.setError("");
  try {
    const result = await postLog(payload);
    applyUpload(ctx.query, ctx.log, result);
    ctx.setFile(null);
    ctx.setText("");
  } catch (error) {
    ctx.setError(errorMessage(error));
  } finally {
    ctx.setBusy(false);
  }
};

const handleSendFile = async (ctx: UploadContext): Promise<void> => {
  if (!ctx.file) {
    return;
  }
  try {
    await uploadPayload(ctx, parseLog(await ctx.file.text()));
  } catch (error) {
    ctx.setError(errorMessage(error));
  }
};

const handleSendText = (ctx: UploadContext): void => {
  try {
    void uploadPayload(ctx, parseLog(ctx.text));
  } catch (error) {
    ctx.setError(errorMessage(error));
  }
};

export const useUploadLog = (query: ReviewQuery, log: LogSource): UploadLog => {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ctx: UploadContext = { query, log, file, text, setFile, setText, setError, setBusy };
  return {
    file,
    text,
    error,
    busy,
    open: query.uploadOpen,
    handleToggle: () => {
      void query.setUploadOpen(!query.uploadOpen, { history: "replace" });
    },
    handleSetFile: setFile,
    handleSetText: setText,
    handleSendFile: () => {
      void handleSendFile(ctx);
    },
    handleSendText: () => {
      handleSendText(ctx);
    },
  };
};
