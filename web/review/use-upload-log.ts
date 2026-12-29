import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { errorMessage, fetchSavedLogs, parseLog, postLog } from "./review-api.ts";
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
}

const loadSaved = async (): Promise<SavedLog[] | null> => {
  try {
    return await fetchSavedLogs();
  } catch {
    return null;
  }
};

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

const refreshSaved = async (ctx: UploadContext): Promise<void> => {
  const fresh = await loadSaved();
  if (fresh !== null) {
    ctx.setSaved(fresh);
  }
};

const uploadPayload = async (ctx: UploadContext, payload: unknown): Promise<void> => {
  ctx.setBusy(true);
  ctx.setError("");
  ctx.setNotice("");
  try {
    const result = await postLog(payload);
    applyUpload(ctx.query, ctx.log, result);
    if (result.stored?.duplicate === true) {
      ctx.setNotice(translateCurrent("review.upload.duplicate"));
    }
    ctx.setFile(null);
    ctx.setText("");
    await refreshSaved(ctx);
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
    const result = await postLog({ id });
    applyUpload(ctx.query, ctx.log, result);
  } catch (error) {
    ctx.setError(errorMessage(error));
  } finally {
    ctx.setBusy(false);
  }
};

const useInitialSaved = (setSaved: Dispatch<SetStateAction<SavedLog[]>>): void => {
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const fresh = await loadSaved();
      if (!cancelled && fresh !== null) {
        setSaved(fresh);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);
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
  const [saved, setSaved] = useState<SavedLog[]>([]);
  useInitialSaved(setSaved);
  return { file, setFile, text, setText, error, setError, notice, setNotice, busy, setBusy, saved, setSaved };
};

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
    handleToggle: () => {
      toggleUpload(query);
    },
    handleSetFile: state.setFile,
    handleSetText: state.setText,
    handleSendFile: () => {
      void handleSendFile(ctx);
    },
    handleSendText: () => {
      handleSendText(ctx);
    },
    handleOpenSaved: (id) => {
      void handleOpenSaved(ctx, id);
    },
  };
};
