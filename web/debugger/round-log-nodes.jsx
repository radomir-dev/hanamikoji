import { CardFace } from "../components/cards.jsx";

const InlineCards = ({ cards }) => (
  <span className="card-stack">
    {cards.map((card, index) => (
      <CardFace key={index} card={card} />
    ))}
  </span>
);

const SecretNode = ({ card }) => (
  <>
    <strong>Sekret</strong> <CardFace card={card} />
  </>
);

const ClusterNode = ({ label, cards }) => (
  <>
    <strong>{label}</strong> <InlineCards cards={cards} />
  </>
);

const CompetitionNode = ({ groups }) => (
  <>
    <strong>Podwójny Podarunek</strong>{" "}
    {groups.map((group, index) => (
      <span key={index}>
        {index > 0 ? " / " : null}
        <span className="group-inline">
          {group.map((card, i) => (
            <CardFace key={i} card={card} />
          ))}
        </span>
      </span>
    ))}
  </>
);

export const ActionNode = ({ action }) => {
  if (!action || typeof action !== "object") {
    return <span className="bad">nieprawidłowa akcja</span>;
  }
  const name = action.action;
  const cards = action.cards || [];
  if (name === "secret") {
    return <SecretNode card={action.card} />;
  }
  if (name === "trade_off") {
    return <ClusterNode label="Eliminacja" cards={cards} />;
  }
  if (name === "gift") {
    return <ClusterNode label="Kompromis" cards={cards} />;
  }
  if (name === "competition") {
    return <CompetitionNode groups={action.groups || []} />;
  }
  return <span className="bad">{String(name)}</span>;
};

export const OfferChoiceNode = ({ offer, choice }) => {
  if (!offer || !Number.isInteger(choice)) {
    return <span className="bad">nieprawidłowy wybór</span>;
  }
  if (offer.kind === "gift") {
    const card = offer.cards && offer.cards[choice];
    return card === undefined ? <span className="bad">wybór poza zakresem</span> : <CardFace card={card} />;
  }
  const group = offer.groups && offer.groups[choice];
  return group ? <InlineCards cards={group} /> : <span className="bad">wybór poza zakresem</span>;
};

export const LogSummaryNode = ({ entry }) => {
  if (entry.error) {
    return <span className="bad">{entry.error}</span>;
  }
  if (entry.kind === "choose_action") {
    return <ActionNode action={entry.result} />;
  }
  if (entry.kind === "respond_offer") {
    const label = entry.offer && entry.offer.kind === "gift" ? "Przyjął" : "Wybrał grupę";
    return (
      <>
        <strong>{label}</strong> <OfferChoiceNode offer={entry.offer} choice={entry.result} />
      </>
    );
  }
  return null;
};

export const historyAction = (entry) => {
  if (entry.action === "secret") {
    return { action: "secret", card: entry.cards[0] };
  }
  if (entry.action === "competition") {
    return { action: "competition", groups: entry.groups };
  }
  return { action: entry.action, cards: entry.cards };
};

export const offerOf = (entry) => {
  if (entry.action !== "gift" && entry.action !== "competition") {
    return null;
  }
  return { kind: entry.action === "gift" ? "gift" : "competition", cards: entry.cards, groups: entry.groups };
};
