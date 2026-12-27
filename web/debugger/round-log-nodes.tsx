import { CardFace } from "../components/cards.tsx";
import type { ActionPayload, Card, HistoryEntry, LogSummaryEntry, Offer } from "./types.ts";

const BadText = ({ children }: { children: string }) => <span className="text-ink-red">{children}</span>;

const InlineCards = ({ cards }: { cards: (Card | null)[] }) => (
  <span className="inline-flex flex-nowrap items-center gap-1 align-middle">
    {cards.map((card, index) => (
      <CardFace key={index} card={card} size="sm" />
    ))}
  </span>
);

const SecretNode = ({ card }: { card: Card | null }) => (
  <>
    <strong>Sekret</strong> <CardFace card={card} size="sm" />
  </>
);

const ClusterNode = ({ label, cards }: { label: string; cards: (Card | null)[] }) => (
  <>
    <strong>{label}</strong> <InlineCards cards={cards} />
  </>
);

const CompetitionNode = ({ groups }: { groups: (Card | null)[][] }) => (
  <>
    <strong>Podwójny Podarunek</strong>{" "}
    {groups.map((group, index) => (
      <span key={index} className="whitespace-nowrap">
        {index > 0 ? " / " : null}
        <span className="mx-0.5 inline-flex gap-[3px] align-middle">
          {group.map((card, i) => (
            <CardFace key={i} card={card} size="sm" />
          ))}
        </span>
      </span>
    ))}
  </>
);

const actionBody = (name: string | undefined, action: ActionPayload) => {
  if (name === "secret") {
    return <SecretNode card={action.card ?? null} />;
  }
  if (name === "trade_off") {
    return <ClusterNode label="Eliminacja" cards={action.cards ?? []} />;
  }
  if (name === "gift") {
    return <ClusterNode label="Kompromis" cards={action.cards ?? []} />;
  }
  if (name === "competition") {
    return <CompetitionNode groups={action.groups ?? []} />;
  }
  return <BadText>{String(name)}</BadText>;
};

export const ActionNode = ({ action }: { action: ActionPayload | number | null | undefined }) => {
  if (action === null || action === undefined || typeof action !== "object") {
    return <BadText>nieprawidłowa akcja</BadText>;
  }
  return actionBody(action.action, action);
};

export const OfferChoiceNode = ({ offer, choice }: { offer?: Offer | null; choice?: number | null }) => {
  if (offer === null || offer === undefined || typeof choice !== "number" || !Number.isInteger(choice)) {
    return <BadText>nieprawidłowy wybór</BadText>;
  }
  if (offer.kind === "gift") {
    const card = offer.cards[choice];
    return card === undefined ? <BadText>wybór poza zakresem</BadText> : <CardFace card={card} size="sm" />;
  }
  const group = offer.groups[choice];
  return group === undefined ? <BadText>wybór poza zakresem</BadText> : <InlineCards cards={group} />;
};

export const LogSummaryNode = ({ entry }: { entry: LogSummaryEntry }) => {
  if (typeof entry.error === "string" && entry.error !== "") {
    return <BadText>{entry.error}</BadText>;
  }
  if (entry.kind === "choose_action") {
    return <ActionNode action={entry.result} />;
  }
  const isGift = entry.offer?.kind === "gift";
  return (
    <>
      <strong>{isGift ? "Przyjął" : "Wybrał grupę"}</strong>{" "}
      <OfferChoiceNode offer={entry.offer} choice={entry.result} />
    </>
  );
};

export const historyAction = (entry: HistoryEntry): ActionPayload => {
  if (entry.action === "secret") {
    return { action: "secret", card: entry.cards?.[0] ?? null };
  }
  if (entry.action === "competition") {
    return { action: "competition", groups: entry.groups ?? [] };
  }
  return { action: entry.action, cards: entry.cards ?? [] };
};

export const offerOf = (entry: HistoryEntry): Offer | null => {
  if (entry.action === "gift") {
    return { kind: "gift", cards: entry.cards ?? [] };
  }
  if (entry.action === "competition") {
    return { kind: "competition", groups: entry.groups ?? [] };
  }
  return null;
};
