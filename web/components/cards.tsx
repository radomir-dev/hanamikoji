import { Coffee, Fan, Flower, Guitar, Music, ScrollText, Umbrella } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface CardInfo {
  value: number;
  color: string;
  item: string;
  flag?: string;
}

export type CardSize = "sm" | "md" | "lg" | "xl" | "fill";

export interface CardFaceProps {
  card: number | null | undefined;
  cards?: readonly CardInfo[];
  size?: CardSize;
  muted?: boolean;
  className?: string;
}

export interface CardStackProps {
  cards?: readonly (number | null | undefined)[];
  size?: CardSize;
  nowrap?: boolean;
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

const SIZE_CLASS: Record<CardSize, string> = {
  sm: "w-[26px] rounded text-[32px]",
  md: "w-11 rounded-md",
  lg: "w-[72px] rounded-lg",
  xl: "w-[104px] rounded-xl",
  fill: "w-full rounded-lg",
};
const SUIT_BG = ["bg-suit-0", "bg-suit-1", "bg-suit-2", "bg-suit-3", "bg-suit-4", "bg-suit-5", "bg-suit-6"];
const SM_DIGIT_NUDGE: Record<number, string> = {
  2: "pr-[6px]",
  3: "pr-[4px]",
  4: "pr-[8px]",
  5: "pr-[8px]",
};
const CARD_ICONS: readonly LucideIcon[] = [Music, Fan, ScrollText, Guitar, Umbrella, Coffee, Flower];
const FACE_BASE =
  "relative inline-flex aspect-[2/3] max-w-full overflow-hidden shrink-0 items-stretch align-middle font-serif font-bold leading-none text-[#1E1517] shadow-[0_0_0_1px_#1e151766,0_2px_5px_#0004]";

const UnknownFace = ({ size, className }: { size: CardSize; className?: string }) => (
  <span
    className={cn(
      FACE_BASE,
      SIZE_CLASS[size],
      "items-center justify-center border border-dashed border-line bg-raised text-text-2 shadow-none",
      className
    )}
    aria-label="Karta nieznana"
    title="Karta nieznana"
  >
    ?
  </span>
);

export const CardFace = ({ card, cards, size = "md", muted = false, className }: CardFaceProps) => {
  const info = cardInfo(card, cards);
  if (!info || card === null || card === undefined) {
    return <UnknownFace size={size} className={className} />;
  }
  const Icon = CARD_ICONS[card] ?? Flower;
  const title = cardName(card, cards);
  const classes = cn(FACE_BASE, SIZE_CLASS[size], SUIT_BG[card], muted && "opacity-40 grayscale", className);
  if (size === "sm") {
    return (
      <span
        className={cn(
          classes,
          "items-center justify-center pb-[2px] font-digit font-normal",
          SM_DIGIT_NUDGE[info.value] ?? "pr-[6px]"
        )}
        aria-label={title}
        title={title}
      >
        {info.value}
      </span>
    );
  }
  return (
    <span className={cn(classes, "@container")} aria-label={title} title={title}>
      <Corner value={info.value} Icon={Icon} className="top-0 left-0" />
      <Corner value={info.value} Icon={Icon} className="right-0 bottom-0 rotate-180" />
    </span>
  );
};

const Corner = ({ value, Icon, className }: { value: number; Icon: LucideIcon; className: string }) => (
  <span
    className={cn(
      "absolute flex h-[60cqw] w-[26cqw] flex-col items-center gap-[5cqw] bg-black pt-[5cqw] text-white [clip-path:polygon(0_0,100%_0,100%_100%,0_78%)]",
      className
    )}
    aria-hidden="true"
  >
    <span className="font-digit text-[19cqw] leading-none font-normal">{value}</span>
    <Icon className="size-[17cqw]" strokeWidth={1.8} />
  </span>
);

export const CardStack = ({ cards, size = "sm", nowrap = false }: CardStackProps) => {
  if (!cards || cards.length === 0) {
    return <span className="text-text-2 opacity-65">—</span>;
  }
  const sorted = [...cards].toSorted((a, b) => (a ?? -1) - (b ?? -1));
  return (
    <span className={cn("inline-flex items-center gap-1 align-middle", nowrap ? "flex-nowrap" : "flex-wrap")}>
      {sorted.map((card, index) => (
        <CardFace key={index} card={card} size={size} />
      ))}
    </span>
  );
};
