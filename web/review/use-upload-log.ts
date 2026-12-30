import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { add, getRaw, list, remove } from "./log-store.ts";
import { errorMessage, parseLog, postLog } from "./review-api.ts";
import type { ReviewData, SavedLog } from "./types.ts";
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
  setSaved: Dispatch<SetStateAction<SavedLog[]>>;
  setNotice: Dispatch<SetStateAction<string>>;
}

export interface UploadLog {
  file: File | null;
  text: string;
  error: string;
  notice: string;
  busy: boolean;
  open: boolean;
  saved: SavedLog[];
  handleToggle: () => void;
  handleSetFile: (file: File | null) => void;
  handleSetText: (text: string) => void;
  handleSendFile: () => void;
  handleSendText: () => void;
  handleOpenSaved: (id: string) => void;
  handleDeleteSaved: (id: string) => void;
}

const applyUpload = (query: ReviewQuery, log: LogSource, result: ReviewData, closeUpload = true): void => {
  log.setData(result);
  log.setLoadError("");
  const { source } = result;
  void query.setLog(source !== undefined && source !== "" ? source : null, { history: "push" });
  void query.setHero(result.hero, { history: "replace" });
  void query.setStep(1, { history: "replace" });
  void query.setView(null, { history: "replace" });
  void query.setMode(null, { history: "replace" });
  if (closeUpload) {
    void query.setUploadOpen(false, { history: "replace" });
  }
};

const storeUpload = (ctx: UploadContext, payload: unknown): boolean => {
  const result = add(payload, "uploaded");
  if (!result.ok) {
    ctx.setError(translateCurrent("review.logs.saveError"));
    return false;
  }
  ctx.setSaved(result.entries);
  if (result.duplicate) {
    ctx.setNotice(translateCurrent("review.upload.duplicate"));
  }
  return true;
};

const uploadPayload = async (ctx: UploadContext, payload: unknown): Promise<void> => {
  ctx.setBusy(true);
  ctx.setError("");
  ctx.setNotice("");
  try {
    const result = await postLog(payload);
    const stored = storeUpload(ctx, payload);
    applyUpload(ctx.query, ctx.log, result, stored);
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

const handleOpenSaved = async (ctx: UploadContext, id: string): Promise<void> => {
  ctx.setBusy(true);
  ctx.setError("");
  ctx.setNotice("");
  try {
    const raw = getRaw(id);
    if (raw === undefined) {
      ctx.setSaved(list());
      throw new Error(translateCurrent("review.logs.missing"));
    }
    const result = await postLog(raw);
    applyUpload(ctx.query, ctx.log, result);
  } catch (error) {
    ctx.setError(errorMessage(error));
  } finally {
    ctx.setBusy(false);
  }
};

const handleDeleteSaved = (ctx: UploadContext, id: string): void => {
  ctx.setSaved(remove(id));
};

const toggleUpload = (query: ReviewQuery): void => {
  void query.setUploadOpen(!query.uploadOpen, { history: "replace" });
};

const useUploadState = () => {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<SavedLog[]>(() => list());
  return { file, setFile, text, setText, error, setError, notice, setNotice, busy, setBusy, saved, setSaved };
};

interface UploadHandlers {
  handleToggle: () => void;
  handleSetFile: UploadLog["handleSetFile"];
  handleSetText: UploadLog["handleSetText"];
  handleSendFile: () => void;
  handleSendText: () => void;
  handleOpenSaved: (id: string) => void;
  handleDeleteSaved: (id: string) => void;
}

const buildHandlers = (ctx: UploadContext, query: ReviewQuery): UploadHandlers => ({
  handleToggle: () => {
    toggleUpload(query);
  },
  handleSetFile: ctx.setFile,
  handleSetText: ctx.setText,
  handleSendFile: () => {
    void handleSendFile(ctx);
  },
  handleSendText: () => {
    handleSendText(ctx);
  },
  handleOpenSaved: (id) => {
    void handleOpenSaved(ctx, id);
  },
  handleDeleteSaved: (id) => {
    handleDeleteSaved(ctx, id);
  },
});

export const useUploadLog = (query: ReviewQuery, log: LogSource): UploadLog => {
  const state = useUploadState();
  const { file, text, error, notice, busy, saved } = state;
  const ctx: UploadContext = { query, log, ...state };
  return {
    file,
    text,
    error,
    notice,
    busy,
    saved,
    open: query.uploadOpen,
    ...buildHandlers(ctx, query),
  };
};
