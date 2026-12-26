import { useEffect, useState } from "react";

import { postLog } from "./reviewApi.js";

async function fetchLatestLog() {
  const response = await fetch("/api/log");
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
}

async function loadLinkedLog(ctx, logParam, heroParam) {
  try {
    const payload = await postLog({ token: logParam, player: heroParam || undefined });
    if (ctx.cancelled) {
      return;
    }
    ctx.setData(payload);
    ctx.setLoading(false);
  } catch (error) {
    if (ctx.cancelled) {
      return;
    }
    ctx.setData(null);
    ctx.setLoadError(`Nie udało się odtworzyć logu z linku: ${error.message}`);
    ctx.setLoading(false);
  }
}

async function loadLatestLog(ctx) {
  try {
    const payload = await fetchLatestLog();
    if (ctx.cancelled) {
      return;
    }
    ctx.setData(payload);
    ctx.setLoading(false);
    if (payload?.source) {
      ctx.query.setLog(payload.source, { history: "replace" });
      ctx.query.setHero(payload.hero, { history: "replace" });
    }
  } catch (error) {
    if (ctx.cancelled) {
      return;
    }
    ctx.setData(null);
    ctx.setLoadError(`Nie udało się pobrać logu: ${error.message}`);
    ctx.setLoading(false);
  }
}

function cleanup(ctx) {
  return () => {
    ctx.cancelled = true;
  };
}

export function useLogSource(query) {
  const { log: logParam, hero: heroParam } = query;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const ctx = { cancelled: false, setData, setLoading, setLoadError, query };
    if (logParam) {
      if (data && data.source === logParam && (!heroParam || data.hero === heroParam)) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError("");
      loadLinkedLog(ctx, logParam, heroParam);
      return cleanup(ctx);
    }
    setLoading(true);
    setLoadError("");
    loadLatestLog(ctx);
    return cleanup(ctx);
  }, [logParam, heroParam]);

  return { data, loading, loadError, setData, setLoadError };
}
