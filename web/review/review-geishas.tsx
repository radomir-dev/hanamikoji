import { CardFace, cardName } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import type { Projection, ReviewData } from "./types.ts";

const geishaFlag = (info: CardInfo, end = false) => {
  const flag = info.flag ?? "";
  return (
    <span className={`flag${end ? " end" : ""}`} aria-hidden={end ? "true" : undefined}>
      <b>{info.value}</b>
      <i lang="zh-Hant">{flag}</i>
    </span>
  );
};

const PublicStack = ({ count, card, cards }: { count: number; card: number; cards: readonly CardInfo[] }) => {
  if (!count) {
    return <span className="empty">—</span>;
  }
  return (
    <span className="public-pile" data-count={count}>
      {Array.from({ length: count }, (_, index) => (
        <CardFace key={index} card={card} cards={cards} tiny />
      ))}
      <span className="pile-count">{count}</span>
    </span>
  );
};

const SidePiles = ({ projected, data }: { projected: Projection; data: ReviewData }) => (
  <div className="side-piles">
    <aside className="side-pile">
      <span className="pile-label">Talia</span>
      <span className="pile-value">{projected.deckRemaining}</span>
      <span className="muted">kart</span>
    </aside>
    <aside className="side-pile">
      <span className="pile-label">Pudełko</span>
      {projected.truth ? (
        <CardFace card={projected.removed} cards={data.cards} tiny />
      ) : (
        <span className="unknown-pill">?</span>
      )}
    </aside>
  </div>
);

interface BoardContext {
  projected: Projection;
  data: ReviewData;
  heroSeat: number;
  opponentSeat: number;
  heroName: string | undefined;
  oppName: string | undefined;
  names: Record<string, string>;
}

const playerName = (data: ReviewData, names: Record<string, string>, seat: number): string | undefined => {
  const player = data.players[seat];
  return player ? names[player.id] : undefined;
};

const GeishaSlot = ({ info, g, board }: { info: CardInfo; g: number; board: BoardContext }) => {
  const { projected, data, heroSeat, opponentSeat, heroName, oppName, names } = board;
  const owner = projected.marks[g];
  const ownerName = owner === 0 || owner === 1 ? playerName(data, names, owner) : "wolna gejsza";
  let favor = "none";
  if (owner === heroSeat) {
    favor = "me";
  } else if (owner === opponentSeat) {
    favor = "opp";
  }
  const favorLabel = `Żeton przychylności: ${ownerName}`;
  return (
    <article className={`geisha card-${g}`}>
      <div className="public-stack top" title={`Karty gracza ${oppName}`}>
        <PublicStack count={projected.public[opponentSeat]?.[g] ?? 0} card={g} cards={data.cards} />
      </div>
      <div className="geisha-card" data-favor={favor} aria-label={`${cardName(g, data.cards)}, ${ownerName}`}>
        {geishaFlag(info)}
        {geishaFlag(info, true)}
        <span className="favor-token" aria-label={favorLabel} title={favorLabel} />
      </div>
      <div className="public-stack bottom" title={`Karty gracza ${heroName}`}>
        <PublicStack count={projected.public[heroSeat]?.[g] ?? 0} card={g} cards={data.cards} />
      </div>
    </article>
  );
};

export const Board = ({
  projected,
  data,
  heroSeat,
  opponentSeat,
  names,
}: {
  projected: Projection;
  data: ReviewData;
  heroSeat: number;
  opponentSeat: number;
  names: Record<string, string>;
}) => {
  const heroName = playerName(data, names, heroSeat);
  const oppName = playerName(data, names, opponentSeat);
  const board = { projected, data, heroSeat, opponentSeat, heroName, oppName, names };
  return (
    <div className="board-row">
      <div className="board">
        {data.cards.map((info, g) => (
          <GeishaSlot key={g} info={info} g={g} board={board} />
        ))}
      </div>
      <SidePiles projected={projected} data={data} />
    </div>
  );
};
