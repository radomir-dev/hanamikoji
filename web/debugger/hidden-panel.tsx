import { CARD_INFO, CardFace, cardName } from "../components/cards.tsx";
import type { Card, HiddenGroup as HiddenGroupData, HiddenStats, SessionSnapshot } from "./types.ts";

const GROUP_LABELS: Record<string, string> = {
  hand: "Ręka przeciwnika",
  secret: "Sekret przeciwnika",
  discards: "Odrzucone przeciwnika",
  deck: "Talia",
};

const GROUP_KEYS = ["hand", "secret", "discards", "deck"];

const groupsFor = (hidden: HiddenStats | null): HiddenGroupData[] => {
  if (hidden === null) {
    return GROUP_KEYS.map((key) => ({ key, capacity: 0, expected: [], probabilities: [] }));
  }
  return hidden.groups.filter((group) => group.key !== "box");
};

const PlaceholderChip = ({ card }: { card: Card }) => (
  <span className="hidden-chip placeholder" aria-hidden="true">
    <CardFace card={card} mini />
    <b>0.0</b>
  </span>
);

const HiddenChip = ({ card, group }: { card: Card; group: HiddenGroupData }) => {
  const expected = group.expected[card];
  const probability = group.probabilities[card] ?? 0;
  if (expected === undefined || expected === 0) {
    return <PlaceholderChip card={card} />;
  }
  const value = group.capacity === 1 ? `${Math.round(probability * 100)}%` : expected.toFixed(1);
  const title =
    `${cardName(card)}: ${(probability * 100).toFixed(1)}% szansy na choć jedną kartę ` +
    `w tej grupie, oczekiwane ${expected.toFixed(2)} szt.`;
  return (
    <span className={`hidden-chip card-${card}`} title={title}>
      <CardFace card={card} mini />
      <b>{value}</b>
    </span>
  );
};

const HiddenGroup = ({ group }: { group: HiddenGroupData }) => {
  const groupLabel = GROUP_LABELS[group.key];
  const label = groupLabel === undefined || groupLabel === "" ? group.key : groupLabel;
  const count = `${group.capacity} ${group.capacity === 1 ? "karta" : "karty"}`;
  return (
    <div className={`hidden-group${group.capacity === 0 ? " empty" : ""}`}>
      <div className="hidden-group-head">
        <strong>{label}</strong>
        <span>{count}</span>
      </div>
      <div className="hidden-chips">
        {CARD_INFO.map((_, card) =>
          group.capacity === 0 && card === 0 ? (
            <span key={card} className="hidden-empty empty">
              —
            </span>
          ) : (
            <HiddenChip key={card} card={card} group={group} />
          )
        )}
      </div>
    </div>
  );
};

export const HiddenPanel = ({ session }: { session: SessionSnapshot }) => {
  const hidden: HiddenStats | null = session.hidden;
  const total = hidden === null ? "—" : `${hidden.total} nieznanych`;
  return (
    <section className="side-section hidden-section">
      <div className="section-title">
        <h2>Ukryte karty bota</h2>
        <span className="table-hint">{total}</span>
      </div>
      <p className="hidden-note">
        Rozkład równomierny względem wiedzy bota. Dla grup 1-kartowych procent, dla pozostałych oczekiwana liczba kart.
      </p>
      <div className="hidden-groups">
        {groupsFor(hidden).map((group) => (
          <HiddenGroup key={group.key} group={group} />
        ))}
      </div>
    </section>
  );
};
