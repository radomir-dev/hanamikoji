export interface CardInfo {
  value: number;
  color: string;
  item: string;
  flag?: string;
}

export interface CardFaceProps {
  card: number | null | undefined;
  cards?: readonly CardInfo[];
  tiny?: boolean;
  muted?: boolean;
  mini?: boolean;
}

export interface CardStackProps {
  cards?: readonly (number | null | undefined)[];
  tiny?: boolean;
  mini?: boolean;
}

export type ActionKey = "secret" | "trade_off" | "gift" | "competition";

export interface ActionInfo {
  label: string;
  needs: number;
}

export const CARD_COUNTS = [2, 2, 2, 3, 3, 4, 5];
export const CARD_INFO: readonly CardInfo[] = [
  { value: 2, color: "fioletowa", item: "Flet", flag: "日式篠笛" },
  { value: 2, color: "czerwona", item: "Wachlarz", flag: "舞扇" },
  { value: 2, color: "żółta", item: "Zwój", flag: "古書卷軸" },
  { value: 3, color: "pomarańczowa", item: "Shamisen", flag: "三味線" },
  { value: 3, color: "niebieska", item: "Parasol", flag: "油紙傘" },
  { value: 4, color: "zielona", item: "Herbata", flag: "茶具" },
  { value: 5, color: "różowa", item: "Kwiaty", flag: "櫻花髮簪" },
];
export const ACTIONS: Record<ActionKey, ActionInfo> = {
  secret: { label: "Sekret", needs: 1 },
  trade_off: { label: "Eliminacja", needs: 2 },
  gift: { label: "Kompromis", needs: 3 },
  competition: { label: "Podwójny Podarunek", needs: 4 },
};
export const ACTION_ORDER: readonly ActionKey[] = ["secret", "trade_off", "gift", "competition"];
export const PHASE_LABELS: Record<string, string> = {
  setup: "Nowa runda",
  bot_draw: "Tura bota",
  bot_action: "Bot gotowy",
  bot_decision: "Decyzja bota",
  human_action: "Tura przeciwnika",
  human_choice: "Odpowiedz na ofertę",
  reveal_secret: "Ujawnij Sekret",
  game_over: "Koniec gry",
  error: "Błąd bota",
};

export const cardName = (card: number | null | undefined, cards?: readonly CardInfo[]): string => {
  if (card === null || card === undefined) {
    return "";
  }
  const info = cards ? cards[card] : CARD_INFO[card];
  if (!info) {
    return "";
  }
  return `${info.color} gejsza · ${info.item} · ${info.value} pkt`;
};

const cardInfo = (card: number | null | undefined, cards?: readonly CardInfo[]): CardInfo | null | undefined => {
  if (card === null || card === undefined) {
    return null;
  }
  return cards ? cards[card] : CARD_INFO[card];
};

interface FaceFlags {
  tiny: boolean;
  mini: boolean;
  muted: boolean;
}

const faceClass = (
  card: number | null | undefined,
  info: CardInfo | null | undefined,
  { tiny, mini, muted }: FaceFlags
): string => {
  const base = ["card-face"];
  if (tiny) {
    base.push("tiny");
  }
  if (mini) {
    base.push("mini");
  }
  if (!info) {
    base.push("card-unknown");
    return base.join(" ");
  }
  base.push(`card-${card}`);
  if (muted) {
    base.push("muted");
  }
  return base.join(" ");
};

const UnknownFace = ({ className, mini }: { className: string; mini: boolean }) => {
  const label = "Karta nieznana";
  return (
    <span className={className} aria-label={label} title={label}>
      {mini ? <span className="card-mini-num">?</span> : <span className="card-num">?</span>}
      {mini ? null : <span className="card-pts">ukryta</span>}
    </span>
  );
};

const MiniFace = ({ className, info, title }: { className: string; info: CardInfo; title: string }) => (
  <span className={className} aria-label={title} title={title}>
    <span className="card-mini-num">{info.value}</span>
  </span>
);

const KnownFace = ({
  className,
  card,
  cards,
  info,
  title,
}: {
  className: string;
  card: number;
  cards?: readonly CardInfo[];
  info: CardInfo;
  title: string;
}) => {
  const flag = cards ? (CARD_INFO[card]?.flag ?? "") : info.flag;
  return (
    <span className={className} aria-label={title} title={title}>
      <span className="flag">
        <b>{info.value}</b>
        <i lang="zh-Hant">{flag}</i>
      </span>
      <span className="flag end" aria-hidden="true">
        <b>{info.value}</b>
      </span>
    </span>
  );
};

export const CardFace = ({ card, cards, tiny = false, muted = false, mini = false }: CardFaceProps) => {
  const info = cardInfo(card, cards);
  const className = faceClass(card, info, { tiny, mini, muted });
  if (!info || card === null || card === undefined) {
    return <UnknownFace className={className} mini={mini} />;
  }
  const title = cardName(card, cards);
  if (mini) {
    return <MiniFace className={className} info={info} title={title} />;
  }
  return <KnownFace className={className} card={card} cards={cards} info={info} title={title} />;
};

export const CardStack = ({ cards, tiny = true, mini = false }: CardStackProps) => {
  if (!cards || cards.length === 0) {
    return <span className="empty">—</span>;
  }
  const sorted = [...cards].toSorted((a, b) => (a ?? -1) - (b ?? -1));
  return (
    <span className="card-stack">
      {sorted.map((card, index) => (
        <CardFace key={index} card={card} tiny={mini ? false : tiny} mini={mini} />
      ))}
    </span>
  );
};
