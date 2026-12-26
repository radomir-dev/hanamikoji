import { CardFace, cardName } from "../components/cards.tsx";
import type {
  Decision,
  EvalEntry,
  GameAction,
  Move,
  Projection,
  ReviewData,
  Verdict,
  ViewProjection,
} from "./types.ts";

const VERDICTS: Record<Verdict, string> = {
  best: "najlepszy z legalnych",
  neutral: "niepewny — nie odróżnialny od najlepszego",
  worse: "oddalił od zwycięstwa",
};

const actionLabel = (action: GameAction, data: ReviewData): string => {
  const { cards } = data;
  if (action.action === "secret") {
    return `Sekret: ${cardName(action.card, cards)}`;
  }
  if (action.action === "trade_off") {
    return `Eliminacja: ${action.cards.map((card) => cardName(card, cards)).join(", ")}`;
  }
  if (action.action === "gift") {
    return `Kompromis: ${action.cards.map((card) => cardName(card, cards)).join(", ")}`;
  }
  const groups = action.groups
    .map((group) => `[${group.map((card) => cardName(card, cards)).join(", ")}]`)
    .join(" albo ");
  return `Podwójny Podarunek: ${groups}`;
};

const moveLabel = (move: Move, data: ReviewData): string => {
  if (move.action) {
    return actionLabel(move.action, data);
  }
  const cards = (move.cards ?? []).map((card) => cardName(card, data.cards)).join(", ");
  return `wybór ${move.choice + 1}: ${cards}`;
};

const percent = (value: number): string => `${(value * 100).toFixed(1)}%`;

const signed = (value: number): string => `${value > 0 ? "+" : ""}${value.toFixed(1)} p.p.`;

const EvalHead = ({ decision, verdict }: { decision: Decision; verdict: string }) => (
  <div className="eval-head">
    <div>
      <span className="eyebrow">Ewaluator · krok {decision.step_index}</span>
      <h2>Ocena ruchu</h2>
    </div>
    <span className="verdict-badge">{verdict}</span>
  </div>
);

const EvalStats = ({ decision, data }: { decision: Decision; data: ReviewData }) => (
  <div className="eval-stats">
    <div>
      <span className="eval-label">Ruch faktyczny</span>
      <strong>{percent(decision.actual_win_probability)}</strong>
      <span className="eval-move">{moveLabel(decision.actual_move, data)}</span>
    </div>
    <div>
      <span className="eval-label">Najlepszy znaleziony</span>
      <strong>{percent(decision.best_win_probability)}</strong>
      <span className="eval-move">{moveLabel(decision.best_move, data)}</span>
    </div>
    <div>
      <span className="eval-label">Różnica</span>
      <strong>{signed(decision.delta_pp)}</strong>
      <span className="eval-move">±{decision.paired_stderr_pp.toFixed(1)} p.p. (błąd pary)</span>
    </div>
  </div>
);

const EvalTop = ({ decision, data, top }: { decision: Decision; data: ReviewData; top: EvalEntry[] }) => (
  <details className="eval-top">
    <summary>Pozostałe najlepsze ruchy i szczegóły</summary>
    <ul>
      {top.map((entry, index) => (
        <li key={index}>
          <span>{moveLabel(entry.move, data)}</span>
          <strong>{percent(entry.win_probability)}</strong>
        </li>
      ))}
    </ul>
    <p className="muted">
      Średnia z legalnych ruchów: {percent(decision.average_win_probability)} (faktyczny{" "}
      {signed(decision.vs_average_pp)}). Monte Carlo: {decision.samples} światów × {decision.rollouts} losowych
      rozegrań, {decision.candidates} legalnych ruchów. To szacunek, nie dowód gwarantowanej wygranej.
    </p>
  </details>
);

export const Evaluation = ({ decision, data }: { decision: Decision | undefined; data: ReviewData }) => {
  if (!decision) {
    return null;
  }
  const verdict = VERDICTS[decision.verdict] || decision.verdict;
  const top = (decision.top ?? []).slice(0, 5);
  return (
    <section className={`evaluation verdict-${decision.verdict}`}>
      <EvalHead decision={decision} verdict={verdict} />
      <EvalStats decision={decision} data={data} />
      <EvalTop decision={decision} data={data} top={top} />
    </section>
  );
};

const TruthKnowledge = () => (
  <section className="knowledge">
    <h2>Pełna prawda</h2>
    <p className="muted">
      Widok wszystkich kart z logu — tylko do oceny po fakcie. Przełącz na widok gracza, aby zobaczyć wyłącznie to, co
      on wiedział.
    </p>
  </section>
);

const UnseenGrid = ({ data, unseen }: { data: ReviewData; unseen: number[] }) => (
  <div className="unseen-grid" title="Liczba nieznanych kopii każdej karty">
    {data.cards.map((_, card) => (
      <span key={card} className={`unseen-item card-${card}`}>
        <CardFace card={card} cards={data.cards} tiny />
        <span className="unseen-count">×{unseen[card] ?? 0}</span>
      </span>
    ))}
  </div>
);

const PlayerKnowledge = ({
  projected,
  selection,
  data,
  names,
}: {
  projected: ViewProjection;
  selection: string;
  data: ReviewData;
  names: Record<string, string>;
}) => {
  const unseen = projected.unseen ?? [];
  const other = projected.otherSeat;
  const hidden = projected.opponentHidden ?? { secret: false, discards: 0 };
  const totalUnseen = unseen.reduce((sum, count) => sum + count, 0);
  return (
    <section className="knowledge">
      <h2>Co wiedział {names[selection]}</h2>
      <p className="muted">
        Nieznane karty: {totalUnseen} (ręka przeciwnika: {projected.handCounts[other]}, ukryty sekret:{" "}
        {hidden.secret ? 1 : 0}, odrzucone przeciwnika: {hidden.discards}, talia: {projected.deckRemaining}, pudełko:
        1).
      </p>
      <UnseenGrid data={data} unseen={unseen} />
    </section>
  );
};

export const Knowledge = ({
  projected,
  selection,
  data,
  names,
}: {
  projected: Projection;
  selection: string;
  data: ReviewData;
  names: Record<string, string>;
}) => {
  if (projected.truth) {
    return <TruthKnowledge />;
  }
  return <PlayerKnowledge projected={projected} selection={selection} data={data} names={names} />;
};
