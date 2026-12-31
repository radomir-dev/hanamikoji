import { GiftArt } from "@/components/artwork/card-art.tsx";
import type { MessageKey } from "@/lib/i18n/messages-en.ts";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

export interface CardInfo {
  value: number;
  colorKey: MessageKey;
  itemKey: MessageKey;
  flag?: string;
}

export type CardSize = "xs" | "sm" | "md" | "lg" | "xl" | "fill" | "fill-simple" | "hand" | "offer";

export interface CardFaceProps {
  card: number | null | undefined;
  size?: CardSize;
  muted?: boolean;
  square?: boolean;
  className?: string;
}

export interface CardStackProps {
  cards?: readonly (number | null | undefined)[];
  size?: CardSize;
  nowrap?: boolean;
}

export type ActionKey = "secret" | "trade_off" | "gift" | "competition";

export interface ActionInfo {
  labelKey: MessageKey;
  needs: number;
}

export const CARD_COUNTS = [2, 2, 2, 3, 3, 4, 5];
export const CARD_INFO: readonly CardInfo[] = [
  { value: 2, colorKey: "game.card.color.0", itemKey: "game.card.item.0", flag: "日式篠笛" },
  { value: 2, colorKey: "game.card.color.1", itemKey: "game.card.item.1", flag: "舞扇" },
  { value: 2, colorKey: "game.card.color.2", itemKey: "game.card.item.2", flag: "古書卷軸" },
  { value: 3, colorKey: "game.card.color.3", itemKey: "game.card.item.3", flag: "三味線" },
  { value: 3, colorKey: "game.card.color.4", itemKey: "game.card.item.4", flag: "油紙傘" },
  { value: 4, colorKey: "game.card.color.5", itemKey: "game.card.item.5", flag: "茶具" },
  { value: 5, colorKey: "game.card.color.6", itemKey: "game.card.item.6", flag: "櫻花髮簪" },
];
export const ACTIONS: Record<ActionKey, ActionInfo> = {
  secret: { labelKey: "game.action.secret", needs: 1 },
  trade_off: { labelKey: "game.action.trade_off", needs: 2 },
  gift: { labelKey: "game.action.gift", needs: 3 },
  competition: { labelKey: "game.action.competition", needs: 4 },
};
export const ACTION_ORDER: readonly ActionKey[] = ["secret", "trade_off", "gift", "competition"];
export const PHASE_LABELS: Record<string, MessageKey> = {
  setup: "game.phase.setup",
  bot_draw: "game.phase.bot_draw",
  bot_action: "game.phase.bot_action",
  bot_decision: "game.phase.bot_decision",
  human_action: "game.phase.human_action",
  human_choice: "game.phase.human_choice",
  reveal_secret: "game.phase.reveal_secret",
  game_over: "game.phase.game_over",
  error: "game.phase.error",
};

export const cardName = (t: Translate, card: number | null | undefined): string => {
  if (card === null || card === undefined) {
    return "";
  }
  const info = CARD_INFO[card];
  if (!info) {
    return "";
  }
  return t("game.card.name", {
    color: t(info.colorKey),
    item: t(info.itemKey),
    value: info.value,
  });
};

const cardInfo = (card: number | null | undefined): CardInfo | null | undefined => {
  if (card === null || card === undefined) {
    return null;
  }
  return CARD_INFO[card];
};

const SIZE_CLASS: Record<CardSize, string> = {
  xs: "w-3.5 rounded-[2px] text-[18px]",
  sm: "w-[26px] rounded text-[32px]",
  md: "w-11 rounded-md",
  lg: "w-[72px] rounded-lg",
  xl: "w-[104px] rounded-xl max-md:w-[var(--card-w,64px)]",
  fill: "w-full rounded-lg",
  "fill-simple": "size-full rounded-lg",
  hand: "w-[clamp(46px,13vw,62px)] rounded-lg md:w-14",
  offer: "w-[clamp(40px,11vw,52px)] rounded-lg md:rounded-xl",
};
const SUIT_BG = ["bg-suit-0", "bg-suit-1", "bg-suit-2", "bg-suit-3", "bg-suit-4", "bg-suit-5", "bg-suit-6"];
const FACE_BASE =
  "relative inline-flex aspect-[2/3] max-w-full shrink-0 items-stretch align-middle font-serif font-bold leading-none text-[#1E1517] shadow-[0_0_0_1px_#1e151766,0_2px_5px_#0004]";

const UnknownFace = ({ size, className }: { size: CardSize; className?: string }) => {
  const t = useT();
  return (
    <span
      className={cn(
        FACE_BASE,
        SIZE_CLASS[size],
        "items-center justify-center overflow-hidden border border-dashed border-line bg-raised text-text-2 shadow-none",
        className
      )}
      aria-label={t("game.card.unknown")}
      title={t("game.card.unknown")}
    >
      ?
    </span>
  );
};

const MINI = ["flet", "wachlarz", "zwoj", "shamisen", "parasol", "herbata", "spinka"];

const MiniFace = ({ classes, card, title }: { classes: string; card: number; title: string }) => (
  <span className={classes} aria-label={title} title={title}>
    <img
      src={`${import.meta.env.BASE_URL}mini/${MINI[card] ?? MINI[0]}.svg`}
      alt=""
      className="size-full rounded-[inherit]"
    />
  </span>
);

const FullFace = ({
  classes,
  card,
  title,
  square,
}: {
  classes: string;
  card: number;
  title: string;
  square: boolean;
}) => (
  <span className={classes} aria-label={title} title={title}>
    <GiftArt card={card} label={title} square={square} />
  </span>
);

const isMiniSize = (size: CardSize): boolean =>
  size === "sm" || size === "md" || size === "xs" || size === "fill-simple";

export const CardFace = ({ card, size = "md", muted = false, square = false, className }: CardFaceProps) => {
  const t = useT();
  const info = cardInfo(card);
  if (!info || card === null || card === undefined) {
    return <UnknownFace size={size} className={className} />;
  }
  const title = cardName(t, card);
  const classes = cn(
    FACE_BASE,
    SIZE_CLASS[size],
    SUIT_BG[card],
    muted && "opacity-40 grayscale",
    square && "rounded-none",
    className
  );
  if (isMiniSize(size)) {
    return <MiniFace classes={classes} card={card} title={title} />;
  }
  return <FullFace classes={classes} card={card} title={title} square={square} />;
};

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
