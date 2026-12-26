import { useEffect, useMemo, useState } from "react";
import { parseAsBoolean, parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { KIND_LABELS, describeStep } from "./labels.js";
import { defaultMode, namesFor, project } from "./model.js";
import { Evaluation, Knowledge, StepList } from "./ReviewPanels.jsx";
import { TableScene } from "./ReviewTable.jsx";
import { UploadPanel } from "./ReviewUpload.jsx";

function parseLog(text) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Pusta treść — wybierz plik albo wklej JSON.");
  try {
    return JSON.parse(trimmed);
  } catch (error) {
    throw new Error(`Nieprawidłowy JSON: ${error.message}`);
  }
}

async function postLog(payload) {
  const response = await fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  let data = {};
  try {
    data = await response.json();
  } catch {
    throw new Error(`Nieprawidłowa odpowiedź serwera (${response.status})`);
  }
  if (!response.ok) throw new Error(data.error || `Błąd serwera (${response.status})`);
  return data;
}

export function ReviewerApp() {
  const [logParam, setLogParam] = useQueryState("log");
  const [heroParam, setHeroParam] = useQueryState("hero");
  const [stepParam, setStepParam] = useQueryState("step", parseAsInteger.withDefault(1));
  const [viewParam, setViewParam] = useQueryState("view");
  const [modeParam, setModeParam] = useQueryState("mode", parseAsString);
  const [uploadOpen, setUploadOpen] = useQueryState("upload", parseAsBoolean.withDefault(false));

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadText, setUploadText] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadBusy, setUploadBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (logParam) {
      if (data && data.source === logParam && (!heroParam || data.hero === heroParam)) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setLoadError("");
      postLog({ token: logParam, player: heroParam || undefined })
        .then((payload) => {
          if (!cancelled) {
            setData(payload);
            setLoading(false);
          }
        })
        .catch((error) => {
          if (!cancelled) {
            setData(null);
            setLoadError(`Nie udało się odtworzyć logu z linku: ${error.message}`);
            setLoading(false);
          }
        });
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    setLoadError("");
    fetch("/api/log")
      .then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setLoading(false);
        if (payload?.source) {
          setLogParam(payload.source, { history: "replace" });
          setHeroParam(payload.hero, { history: "replace" });
        }
      })
      .catch((error) => {
        if (cancelled) return;
        setData(null);
        setLoadError(`Nie udało się pobrać logu: ${error.message}`);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [logParam, heroParam]);

  const names = useMemo(() => (data ? namesFor(data) : {}), [data]);
  const steps = data?.steps || [];
  const index = steps.length ? Math.min(Math.max(stepParam - 1, 0), steps.length - 1) : 0;
  const step = steps[index];
  useEffect(() => {
    if (data && steps.length && stepParam !== index + 1) {
      setStepParam(index + 1, { history: "replace" });
    }
  }, [data, steps.length, stepParam, index]);

  const validView = viewParam && (viewParam === "truth" || data?.players.some((p) => p.id === viewParam));
  const selection = validView ? viewParam : data ? data.hero : null;
  const mode = modeParam === "before" || modeParam === "after" ? modeParam : step ? defaultMode(step) : "after";

  function go(nextIndex) {
    if (!data || nextIndex < 0 || nextIndex >= steps.length) return;
    setStepParam(nextIndex + 1, { history: "push" });
    setModeParam(null, { history: "replace" });
  }

  useEffect(() => {
    function onKey(event) {
      if (!data || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") go(index - 1);
      if (event.key === "ArrowRight") go(index + 1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [data, index, steps.length]);

  async function uploadPayload(payload) {
    setUploadBusy(true);
    setUploadError("");
    try {
      const result = await postLog(payload);
      setData(result);
      setLogParam(result.source || null, { history: "push" });
      setHeroParam(result.hero, { history: "replace" });
      setStepParam(1, { history: "replace" });
      setViewParam(null, { history: "replace" });
      setModeParam(null, { history: "replace" });
      setUploadOpen(false, { history: "replace" });
      setUploadFile(null);
      setUploadText("");
      setLoadError("");
    } catch (error) {
      setUploadError(error.message);
    } finally {
      setUploadBusy(false);
    }
  }

  async function sendFile() {
    if (!uploadFile) return;
    try {
      await uploadPayload(parseLog(await uploadFile.text()));
    } catch (error) {
      setUploadError(error.message);
    }
  }

  function sendText() {
    try {
      uploadPayload(parseLog(uploadText));
    } catch (error) {
      setUploadError(error.message);
    }
  }

  if (loading) return <div className="loading">Ładowanie…</div>;
  if (!data) {
    return (
      <div className="shell">
        <main className="upload-only">
          {loadError ? (
            <p className="form-error" role="alert">
              {loadError}
            </p>
          ) : null}
          <UploadPanel
            file={uploadFile}
            text={uploadText}
            busy={uploadBusy}
            error={uploadError}
            onFile={setUploadFile}
            onText={setUploadText}
            onSendFile={sendFile}
            onSendText={sendText}
          />
        </main>
      </div>
    );
  }

  const appliedMode = mode === "before" && step.before ? "before" : "after";
  const projected = project(step, appliedMode, selection, data);
  const description = describeStep(step, selection, data, names);
  const heroSeat = data.players.findIndex((player) => player.id === data.hero);
  const opponentSeat = 1 - heroSeat;
  const activeSeat = step.actor ? data.players.findIndex((player) => player.id === step.actor) : -1;
  const stateLabel = appliedMode === "before" ? "Stan przed krokiem" : "Stan po kroku";
  const evaluations = Object.fromEntries(
    ((data.evaluation && data.evaluation.decisions) || []).map((entry) => [entry.step_index, entry]),
  );
  const viewOptions = data.players
    .map((player) => ({ value: player.id, label: player.name }))
    .concat([{ value: "truth", label: "Pełna prawda" }]);
  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-info">
          Runda {step.round} · krok {index + 1} / {steps.length}
        </div>
        <div className="topbar-nav">
          <button type="button" className="ghost" onClick={() => setUploadOpen(!uploadOpen, { history: "replace" })}>
            {uploadOpen ? "Ukryj wczytywanie" : "Wczytaj log"}
          </button>
          <button type="button" className="ghost" disabled={index === 0} onClick={() => go(index - 1)}>
            ← Poprzedni
          </button>
          <button type="button" className="ghost" disabled={index === steps.length - 1} onClick={() => go(index + 1)}>
            Następny →
          </button>
        </div>
      </header>
      {uploadOpen ? (
        <div className="upload-drawer">
          <UploadPanel
            file={uploadFile}
            text={uploadText}
            busy={uploadBusy}
            error={uploadError}
            onFile={setUploadFile}
            onText={setUploadText}
            onSendFile={sendFile}
            onSendText={sendText}
          />
        </div>
      ) : null}
      <div className="layout">
        <main>
          <section className="step-card">
            <div className="step-copy">
              <span className="eyebrow">
                Runda {step.round} · {KIND_LABELS[step.kind] || step.kind}
              </span>
              <h1>{description.title}</h1>
              <p className="step-detail">{description.detail}</p>
            </div>
            <div className="toggles">
              <div className="toggle-row">
                <span className="toggle-label">Widok</span>
                <div className="segmented" role="group" aria-label="Widok wiedzy">
                  {viewOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      data-view={option.value}
                      className={selection === option.value ? "active" : ""}
                      aria-pressed={selection === option.value}
                      onClick={() => setViewParam(option.value, { history: "replace" })}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="toggle-row">
                <span className="toggle-label">{stateLabel}</span>
                <div className="segmented">
                  <button
                    type="button"
                    className={appliedMode === "before" ? "active" : ""}
                    disabled={!step.before}
                    onClick={() => setModeParam("before", { history: "replace" })}
                  >
                    Przed
                  </button>
                  <button
                    type="button"
                    className={appliedMode === "after" ? "active" : ""}
                    onClick={() => setModeParam("after", { history: "replace" })}
                  >
                    Po
                  </button>
                </div>
              </div>
            </div>
          </section>
          <TableScene
            projected={projected}
            data={data}
            heroSeat={heroSeat}
            opponentSeat={opponentSeat}
            names={names}
            activeSeat={activeSeat}
          />
          <Evaluation decision={evaluations[step.index]} data={data} />
          <Knowledge projected={projected} selection={selection} data={data} names={names} />
        </main>
        <aside className="sidebar">
          <h2>Kroki</h2>
          <StepList data={data} names={names} index={index} onStep={go} />
        </aside>
      </div>
    </div>
  );
}
