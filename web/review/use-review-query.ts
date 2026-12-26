import { parseAsBoolean, parseAsInteger, parseAsString, useQueryState } from "nuqs";

export const useReviewQuery = () => {
  const [log, setLog] = useQueryState("log");
  const [hero, setHero] = useQueryState("hero");
  const [step, setStep] = useQueryState("step", parseAsInteger.withDefault(1));
  const [view, setView] = useQueryState("view");
  const [mode, setMode] = useQueryState("mode", parseAsString);
  const [uploadOpen, setUploadOpen] = useQueryState("upload", parseAsBoolean.withDefault(false));
  return { log, setLog, hero, setHero, step, setStep, view, setView, mode, setMode, uploadOpen, setUploadOpen };
};

export type ReviewQuery = ReturnType<typeof useReviewQuery>;
