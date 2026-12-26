import { useEffect, useMemo, useRef, useState } from "react";
import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { ACTIONS, ACTION_ORDER, CARD_COUNTS, PHASE_LABELS } from "../components/cards.jsx";
import { SetupForm } from "./SetupForm.jsx";
import { TableScene } from "./GameTable.jsx";
import { Prompt } from "./Prompt.jsx";
import { BoxPanel, HiddenPanel, RoundLog } from "./SidePanels.jsx";

function parseHand(value) {
  const cards = [];
  for (const ch of value || "") {
    const card = Number(ch);
    if (!Number.isInteger(card) || card < 0 || card > 6 || cards.length >= 6) continue;
    if (cards.filter((c) => c === card).length >= CARD_COUNTS[card]) continue;
    cards.push(card);
  }
  return cards;
}

function parseCards(value) {
  if (!value) return [];
  return value
    .split(",")
    .map(Number)
    .filter((card) => Number.isInteger(card) && card >= 0 && card <= 6);
}

async function api(path, { method = "GET", body } = {}) {
  const hasBody = body !== undefined;
  const response = await fetch(path, {
    method,
    headers: hasBody ? { "Content-Type": "application/json" } : {},
    body: hasBody ? JSON.stringify(body) : undefined,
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

export function DebuggerApp() {
  const [token, setToken] = useQueryState("h");
  const [botParam, setBotParam] = useQueryState("bot", parseAsString.withDefault(""));
  const [firstParam, setFirstParam] = useQueryState("first", parseAsInteger.withDefault(0));
  const [setupHandParam, setSetupHandParam] = useQueryState("setupHand", parseAsString.withDefault(""));
  const [actionParam, setActionParam] = useQueryState("action", parseAsString);
  const [cardsParam, setCardsParam] = useQueryState("cards", parseAsString.withDefault(""));
  const [offerParam, setOfferParam] = useQueryState("offer", parseAsInteger);
  const [drawParam, setDrawParam] = useQueryState("draw", parseAsInteger);

  const [bots, setBots] = useState([]);
  const [botsLoaded, setBotsLoaded] = useState(false);
  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyText, setBusyText] = useState("");
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [fatalError, setFatalError] = useState("");
  const firstTokenEffect = useRef(true);
  const restoringRef = useRef(null);

  const setupHand = useMemo(() => parseHand(setupHandParam), [setupHandParam]);
  const selectedCards = useMemo(() => parseCards(cardsParam), [cardsParam]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api("/api/bots");
        if (cancelled) return;
        const list = data.bots;
        setBots(list);
        setBotsLoaded(true);
        if (!botParam) {
          const names = list.map((bot) => bot.name);
          const fallback = names.includes("buaa_montecarlo") ? "buaa_montecarlo" : names[0] || "";
          if (fallback) setBotParam(fallback, { history: "replace" });
        }
        if (token) {
          restoringRef.current = token;
          const restored = await api("/api/session/restore", { method: "POST", body: { state: token } });
          if (cancelled) return;
          setSession(restored.session);
          syncRestoredSetup(restored.session);
        }
      } catch (error) {
        if (cancelled) return;
        if (token) setFatalError(error.message);
        else setFormError(error.message);
      } finally {
        if (!cancelled) {
          setBotsLoaded(true);
          restoringRef.current = null;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (firstTokenEffect.current) {
      firstTokenEffect.current = false;
      return;
    }
    if (!token) {
      setSession(null);
      setFatalError("");
      return;
    }
    if (session && token === session.state) return;
    if (restoringRef.current === token) return;
    restoringRef.current = token;
    setBusy(true);
    setBusyText("Odtwarzam stan…");
    api("/api/session/restore", { method: "POST", body: { state: token } })
      .then((data) => {
        setSession(data.session);
        syncRestoredSetup(data.session);
        setFatalError("");
        setActionError("");
      })
      .catch((error) => setFatalError(error.message))
      .finally(() => {
        setBusy(false);
        setBusyText("");
        restoringRef.current = null;
      });
  }, [token, session]);

  useEffect(() => {
    if (!session) return;
    const phase = session.phase;
    if (phase !== "human_action") {
      if (actionParam) setActionParam(null, { history: "replace" });
      if (cardsParam) setCardsParam("", { history: "replace" });
    } else {
      if (actionParam && !session.available_actions.includes(actionParam)) {
        setActionParam(null, { history: "replace" });
        setCardsParam("", { history: "replace" });
      } else if (!actionParam) {
        const fallback = ACTION_ORDER.find((name) => session.available_actions.includes(name));
        if (fallback) setActionParam(fallback, { history: "replace" });
      }
      if (selectedCards.length > ACTIONS[actionParam]?.needs && ACTIONS[actionParam]) {
        setCardsParam("", { history: "replace" });
      }
    }
    if (phase !== "human_choice" && offerParam !== null) setOfferParam(null, { history: "replace" });
    if (phase !== "bot_draw" && drawParam !== null) setDrawParam(null, { history: "replace" });
  }, [session?.state, actionParam, cardsParam, offerParam, drawParam]);

  const effectiveBot = bots.some((bot) => bot.name === botParam) ? botParam : "";

  function applySnapshot(snap, history = "push") {
    setSession(snap);
    setToken(snap.state, { history });
    if (snap.bot?.name) setBotParam(snap.bot.name, { history: "replace" });
    setFirstParam(snap.first_player, { history: "replace" });
    setActionError("");
    setFormError("");
  }

  function syncRestoredSetup(snap) {
    if (snap.bot?.name) setBotParam(snap.bot.name, { history: "replace" });
    setFirstParam(snap.first_player, { history: "replace" });
  }

  async function runCommand(name, body, message, { clearSelection = false, history = "push" } = {}) {
    if (busy || !session) return;
    setBusy(true);
    setBusyText(message);
    setActionError("");
    try {
      const data = await api(`/api/session/${name}`, { method: "POST", body });
      if (clearSelection) {
        setActionParam(null, { history: "replace" });
        setCardsParam("", { history: "replace" });
        setOfferParam(null, { history: "replace" });
        setDrawParam(null, { history: "replace" });
      }
      applySnapshot(data.session, history);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusy(false);
      setBusyText("");
    }
  }

  async function startGame() {
    if (busy) return;
    if (setupHand.length !== 6 || !effectiveBot) {
      setFormError("Wybierz bota i dokładnie 6 kart.");
      return;
    }
    setBusy(true);
    setBusyText(session ? "Zaczynam rundę…" : "Uruchamiam bota…");
    setFormError("");
    try {
      if (session) {
        const data = await api("/api/session/hand", { method: "POST", body: { cards: setupHand } });
        setSetupHandParam("", { history: "replace" });
        applySnapshot(data.session);
      } else {
        const data = await api("/api/session", {
          method: "POST",
          body: { bot: effectiveBot, hand: setupHand, first_player: firstParam },
        });
        setSetupHandParam("", { history: "replace" });
        applySnapshot(data.session);
      }
    } catch (error) {
      setFormError(error.message);
    } finally {
      setBusy(false);
      setBusyText("");
    }
  }

  async function newGame() {
    if (busy) return;
    const phase = session && session.phase;
    if (
      ["bot_draw", "bot_action", "human_action", "human_choice", "reveal_secret"].includes(phase) &&
      !window.confirm("Porzucić trwającą partię i ustawić nową?")
    )
      return;
    setBusy(true);
    try {
      await api("/api/session", { method: "DELETE" });
    } catch {
      /* ignore */
    }
    setBusy(false);
    setSession(null);
    setFatalError("");
    setActionParam(null, { history: "replace" });
    setCardsParam("", { history: "replace" });
    setOfferParam(null, { history: "replace" });
    setDrawParam(null, { history: "replace" });
    setToken(null, { history: "push" });
    setSetupHandParam("", { history: "replace" });
  }

  function addHandCard(card) {
    setSetupHandParam(
      (value) => {
        const hand = parseHand(value);
        if (hand.length >= 6) return value;
        if (hand.filter((c) => c === card).length >= CARD_COUNTS[card]) return value;
        return [...hand, card].join("");
      },
      { history: "replace" },
    );
    setFormError("");
  }

  function removeHandCard(index) {
    setSetupHandParam(
      (value) => {
        const next = parseHand(value);
        next.splice(index, 1);
        return next.join("");
      },
      { history: "replace" },
    );
    setFormError("");
  }

  function pickAction(name) {
    if (!session || session.phase !== "human_action" || !session.available_actions.includes(name)) return;
    setActionParam(name, { history: "replace" });
    setCardsParam("", { history: "replace" });
    setActionError("");
  }

  function currentAction(session) {
    if (ACTIONS[actionParam] && session?.available_actions.includes(actionParam)) return actionParam;
    return ACTION_ORDER.find((name) => session?.available_actions.includes(name)) || null;
  }

  function addCard(card) {
    if (!session || session.phase !== "human_action") return;
    const name = currentAction(session);
    if (!ACTIONS[name]) return;
    const inPool = session.hands.human.filter((c) => c === card).length;
    setCardsParam(
      (value) => {
        const cards = parseCards(value);
        const picked = cards.filter((c) => c === card).length;
        if (cards.length >= ACTIONS[name].needs || picked >= inPool) return value;
        return [...cards, card].join(",");
      },
      { history: "replace" },
    );
    setActionError("");
  }

  function removeSelected(index) {
    setCardsParam(
      (value) => {
        const next = parseCards(value);
        next.splice(index, 1);
        return next.join(",");
      },
      { history: "replace" },
    );
  }

  function submitAction() {
    const name = currentAction(session);
    if (!session || session.phase !== "human_action" || !name) return;
    const cards = selectedCards;
    const hidden = (name === "secret" || name === "trade_off") && cards.length === 0;
    if (!hidden && cards.length !== ACTIONS[name].needs) return;
    let action;
    if (hidden) action = { action: name };
    else if (name === "secret") action = { action: "secret", card: cards[0] };
    else if (name === "competition") action = { action: "competition", groups: [cards.slice(0, 2), cards.slice(2, 4)] };
    else action = { action: name, cards: cards.slice() };
    runCommand(
      "action",
      { action },
      name === "secret" || name === "trade_off" ? "Wykonuję akcję…" : "Bot odpowiada na ofertę…",
    );
  }

  const handlers = {
    onPickAction: pickAction,
    onAddCard: addCard,
    onRemoveSelected: removeSelected,
    onClearSelection: () => {
      setCardsParam("", { history: "replace" });
      setActionError("");
    },
    onSubmitAction: submitAction,
    onDrawCard: (card) => {
      setDrawParam(card, { history: "replace" });
      setActionError("");
    },
    onConfirmDraw: () => {
      if (drawParam !== null && session?.hands.human.includes(drawParam)) {
        runCommand("draw", { card: drawParam }, "Dobieram kartę…");
      }
    },
    onCalculateBot: () => runCommand("calculate", {}, "Bot liczy ruch…"),
    onPickOffer: (index) => {
      setOfferParam(index, { history: "replace" });
      setActionError("");
    },
    onConfirmOffer: () => {
      if (offerParam !== null) runCommand("choice", { choice: offerParam }, "Przetwarzam ofertę…");
    },
    onRevealCard: (card) => runCommand("reveal", { card }, "Rozliczam rundę…"),
    onUndo: () => runCommand("undo", {}, "Cofam ostatni krok…", { clearSelection: true }),
    onNewGame: newGame,
  };

  if (!botsLoaded) return <div className="loading">Ładowanie…</div>;
  if (fatalError) {
    return (
      <div className="setup-shell">
        <section className="setup-card">
          <p className="eyebrow">Głęboki link</p>
          <h1>Nie udało się odtworzyć stanu</h1>
          <p className="form-error" role="alert">
            {fatalError}
          </p>
          <div className="prompt-actions">
            <button type="button" className="primary" onClick={newGame}>
              Nowa gra
            </button>
          </div>
        </section>
      </div>
    );
  }
  if (!session) {
    return (
      <div className="setup-shell">
        <SetupForm
          setupHand={setupHand}
          setupBot={effectiveBot}
          bots={bots}
          setupFirst={firstParam}
          busy={busy}
          formError={formError}
          nextRound={false}
          onAdd={addHandCard}
          onRemove={removeHandCard}
          onBotChange={(value) => setBotParam(value, { history: "replace" })}
          onFirstChange={(value) => setFirstParam(value, { history: "replace" })}
          onStart={startGame}
        />
      </div>
    );
  }

  const phase = session.phase;
  const status = (phase === "bot_draw" || phase === "bot_action") && busy ? "Bot myśli" : PHASE_LABELS[phase] || phase;
  const ui = {
    selectedAction: actionParam,
    selectedCards,
    offerChoice: offerParam,
    drawChoice: drawParam,
    busy,
    busyText,
    actionError,
  };
  const modal =
    phase === "setup" ? (
      <div className="modal-backdrop">
        <div className="modal" role="dialog" aria-modal="true">
          <SetupForm
            setupHand={setupHand}
            setupBot={effectiveBot}
            bots={bots}
            setupFirst={firstParam}
            busy={busy}
            formError={formError}
            nextRound
            round={session.round}
            firstPlayer={session.first_player}
            onAdd={addHandCard}
            onRemove={removeHandCard}
            onBotChange={() => {}}
            onFirstChange={() => {}}
            onStart={startGame}
          />
        </div>
      </div>
    ) : null;
  return (
    <div className="game-shell">
      <header className="topbar">
        <div className="topbar-right">
          <span className="round-tag">
            Runda {session.round} · {session.bot.name}
            {session.bot.version ? ` v${session.bot.version}` : ""} · limit {session.timeout_s} s
          </span>
          <span className={`status-pill phase-${phase}`}>{status}</span>
          <button type="button" className="ghost" disabled={!session.can_undo || busy} onClick={handlers.onUndo}>
            Cofnij
          </button>
          <button type="button" className="ghost" disabled={busy} onClick={handlers.onNewGame}>
            Nowa gra
          </button>
        </div>
      </header>
      <div className="workspace">
        <main className="table-column">
          <TableScene session={session} />
          <Prompt session={session} ui={ui} handlers={handlers} />
        </main>
        <aside className="side-panel">
          <BoxPanel session={session} />
          <HiddenPanel session={session} />
          <section className="side-section">
            <div className="section-title">
              <h2>Log rundy {session.round}</h2>
              <span className="table-hint">{session.first_player === 0 ? "Przeciwnik" : "Bot"} zaczyna</span>
            </div>
            <div className="log-scroll">
              <RoundLog session={session} />
            </div>
          </section>
        </aside>
      </div>
      {modal}
    </div>
  );
}
