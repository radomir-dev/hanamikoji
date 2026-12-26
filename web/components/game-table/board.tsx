import { CARD_INFO, CardFace, cardName } from "../cards.tsx";
import type { CardInfo } from "../cards.tsx";

const Stack = ({ card, count }: { card: number; count: number }) => {
  if (count === 0) {
    return <span className="empty">—</span>;
  }
  return (
    <span className="stacked-pile" data-count={count}>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="stacked-card">
          <CardFace card={card} tiny />
        </span>
      ))}
    </span>
  );
};

const GeishaFlag = ({ info, end = false }: { info: CardInfo; end?: boolean }) => (
  <span className={`flag${end ? " end" : ""}`} aria-hidden={end ? "true" : undefined}>
    <b>{info.value}</b>
    <i lang="zh-Hant">{info.flag}</i>
  </span>
);

interface BoardProps {
  marks: readonly number[];
  publicTop: readonly number[];
  publicBottom: readonly number[];
  topSeat: number;
  bottomSeat: number;
  topName: string;
  bottomName: string;
}

interface OwnerInfo {
  favor: "none" | "me" | "opp";
  label: string;
}

const ownerInfo = (
  owner: number,
  board: Pick<BoardProps, "topSeat" | "bottomSeat" | "topName" | "bottomName">
): OwnerInfo => {
  if (owner === board.topSeat) {
    return { favor: "opp", label: board.topName };
  }
  if (owner === board.bottomSeat) {
    return { favor: "me", label: board.bottomName };
  }
  return { favor: "none", label: "wolna gejsza" };
};

const GeishaColumn = ({ g, info, board }: { g: number; info: CardInfo; board: BoardProps }) => {
  const { favor, label } = ownerInfo(board.marks[g] ?? -1, board);
  const favorLabel = `Żeton przychylności: ${label}`;
  return (
    <article className={`geisha-col card-${g}`}>
      <div className="geisha-stack opponent">
        <Stack card={g} count={board.publicTop[g] ?? 0} />
      </div>
      <div className="geisha-card" data-favor={favor} aria-label={`${cardName(g)}, ${label}`}>
        <GeishaFlag info={info} />
        <GeishaFlag info={info} end />
        <span className="favor-token" aria-label={favorLabel} title={favorLabel} />
      </div>
      <div className="geisha-stack bot">
        <Stack card={g} count={board.publicBottom[g] ?? 0} />
      </div>
    </article>
  );
};

export const Board = (props: BoardProps) => (
  <div className="board">
    {CARD_INFO.map((info, g) => (
      <GeishaColumn key={g} g={g} info={info} board={props} />
    ))}
  </div>
);
