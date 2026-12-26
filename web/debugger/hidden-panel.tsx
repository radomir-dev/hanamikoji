import { CARD_INFO, CardFace, cardName } from "../components/cards.tsx";
import type { Card, HiddenGroup as HiddenGroupData, HiddenStats, SessionSnapshot } from "./types.ts";

const GROUP_LABELS: Record<string, string> = {
  hand: "Ręka przeciwnika",
  secret: "Sekret przeciwnika",
  discards: "Odrzucone przeciwnika",
  deck: "Talia",
};

const HiddenChip = ({ card, group }: { card: Card; group: HiddenGroupData }) => {
  const expected = group.expected[card];
  const probability = group.probabilities[card] ?? 0;
  if (expected === undefined || expected === 0) {
    return null;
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
        {group.capacity === 0 ? (
          <span className="empty">—</span>
        ) : (
          CARD_INFO.map((_, card) => <HiddenChip key={card} card={card} group={group} />)
        )}
      </div>
    </div>
  );
};

export const HiddenPanel = ({ session }: { session: SessionSnapshot }) => {
  const hidden: HiddenStats | null = session.hidden;
  if (!hidden) {
    return null;
  }
  return (
    <section className="side-section hidden-section">
      <div className="section-title">
        <h2>Ukryte karty bota</h2>
        <span className="table-hint">{hidden.total} nieznanych</span>
      </div>
      <p className="hidden-note">
        Rozkład równomierny względem wiedzy bota. Dla grup 1-kartowych procent, dla pozostałych oczekiwana liczba kart.
      </p>
      <div className="hidden-groups">
        {hidden.groups
          .filter((group) => group.key !== "box")
          .map((group) => (
            <HiddenGroup key={group.key} group={group} />
          ))}
      </div>
    </section>
  );
};
