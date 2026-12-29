import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

import { translateCurrent } from "@/lib/i18n/use-t.ts";

import { errorMessage, fetchLatestLog, postLog } from "./review-api.ts";
import type { ReviewData } from "./types.ts";
import type { ReviewQuery } from "./use-review-query.ts";

interface LogContext {
  cancelled: boolean;
  setData: Dispatch<SetStateAction<ReviewData | null>>;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setLoadError: Dispatch<SetStateAction<string>>;
  query: ReviewQuery;
}

export interface LogSource {
  data: ReviewData | null;
  loading: boolean;
  loadError: string;
  setData: Dispatch<SetStateAction<ReviewData | null>>;
  setLoadError: Dispatch<SetStateAction<string>>;
}

const loadLinkedLog = async (ctx: LogContext, logParam: string, heroParam: string | null): Promise<void> => {
  try {
    const player = heroParam === null || heroParam === "" ? undefined : heroParam;
    const payload = await postLog({ token: logParam, player });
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
    ctx.setLoadError(translateCurrent("review.load.linkedError", { error: errorMessage(error) }));
    ctx.setLoading(false);
  }
};

const loadLatestLog = async (ctx: LogContext): Promise<void> => {
  try {
    const payload = await fetchLatestLog();
    if (ctx.cancelled) {
      return;
    }
    ctx.setData(payload);
    ctx.setLoading(false);
    const source = payload?.source;
    if (payload !== null && source !== undefined && source !== "") {
      void ctx.query.setLog(source, { history: "replace" });
      void ctx.query.setHero(payload.hero, { history: "replace" });
    }
  } catch (error) {
    if (ctx.cancelled) {
      return;
    }
    ctx.setData(null);
    ctx.setLoadError(translateCurrent("review.load.latestError", { error: errorMessage(error) }));
    ctx.setLoading(false);
  }
};

const cleanup = (ctx: LogContext) => (): void => {
  ctx.cancelled = true;
};

export const useLogSource = (query: ReviewQuery): LogSource => {
  const { log: logParam, hero: heroParam } = query;
  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const ctx: LogContext = { cancelled: false, setData, setLoading, setLoadError, query };
    if (logParam !== null && logParam !== "") {
      const heroMatches = heroParam === null || heroParam === "" || data?.hero === heroParam;
      if (data?.source === logParam && heroMatches) {
        setLoading(false);
      } else {
        setLoading(true);
        setLoadError("");
        void loadLinkedLog(ctx, logParam, heroParam);
      }
    } else {
      setLoading(true);
      setLoadError("");
      void loadLatestLog(ctx);
    }
    return cleanup(ctx);
  }, [logParam, heroParam]);

  return { data, loading, loadError, setData, setLoadError };
};
