import { useState } from "react";

import { parseLog, postLog } from "./review-api.js";

const applyUpload = (query, log, result) => {
  log.setData(result);
  log.setLoadError("");
  query.setLog(result.source || null, { history: "push" });
  query.setHero(result.hero, { history: "replace" });
  query.setStep(1, { history: "replace" });
  query.setView(null, { history: "replace" });
  query.setMode(null, { history: "replace" });
  query.setUploadOpen(false, { history: "replace" });
};

const uploadPayload = async (ctx, payload) => {
  ctx.setBusy(true);
  ctx.setError("");
  try {
    const result = await postLog(payload);
    applyUpload(ctx.query, ctx.log, result);
    ctx.setFile(null);
    ctx.setText("");
  } catch (error) {
    ctx.setError(error.message);
  } finally {
    ctx.setBusy(false);
  }
};

const handleSendFile = async (ctx) => {
  if (!ctx.file) {
    return;
  }
  try {
    await uploadPayload(ctx, parseLog(await ctx.file.text()));
  } catch (error) {
    ctx.setError(error.message);
  }
};

const handleSendText = (ctx) => {
  try {
    uploadPayload(ctx, parseLog(ctx.text));
  } catch (error) {
    ctx.setError(error.message);
  }
};

export const useUploadLog = (query, log) => {
  const [file, setFile] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ctx = { query, log, file, text, setFile, setText, setError, setBusy };
  return {
    file,
    text,
    error,
    busy,
    open: query.uploadOpen,
    handleToggle: () => query.setUploadOpen(!query.uploadOpen, { history: "replace" }),
    handleSetFile: setFile,
    handleSetText: setText,
    handleSendFile: () => handleSendFile(ctx),
    handleSendText: () => handleSendText(ctx),
  };
};
