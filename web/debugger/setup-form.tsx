import { Button } from "@/components/ui/button";
import { translateCurrent, useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CARD_COUNTS, CARD_INFO } from "../components/cards.tsx";
import type { CardInfo } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import { CardStack } from "./card-stack.tsx";
import { HandSlots } from "./hand-slots.tsx";
import { Fields, RoundNote } from "./setup-fields.tsx";
import type { BotOption, Card } from "./types.ts";
import { FormError } from "./ui.tsx";

const infoFor = (card: Card): CardInfo => {
  const info = CARD_INFO[card];
  if (!info) {
    throw new Error(translateCurrent("debugger.card.unknown", { card }));
  }
  return info;
};

const Picker = ({ hand, onAdd }: { hand: Card[]; onAdd: (card: Card) => void }) => {
  const t = useT();
  const counts = countCards(hand);
  return (
    <div className="card-picker mb-3.5 grid grid-cols-7 gap-2 max-md:mb-2 max-md:gap-1">
      {CARD_COUNTS.map((total, card) => {
        const left = total - (counts[card] ?? 0);
        const disabled = left <= 0 || hand.length >= 6;
        const info = infoFor(card);
        const color = t(info.colorKey);
        const item = t(info.itemKey);
        return (
          <button
            key={card}
            type="button"
            className="card-choice relative flex flex-col items-center rounded-[11px] px-2 py-2.5 disabled:opacity-[0.38] max-md:rounded-lg max-md:px-0.5 max-md:py-1"
            disabled={disabled}
            aria-label={t("game.card.ariaCopies", { color, item, count: left })}
            title={left > 0 ? t("game.card.add", { color, item }) : t("debugger.setup.noCopies")}
            onClick={() => {
              onAdd(card);
            }}
          >
            <CardStack card={card} total={total} left={left} />
          </button>
        );
      })}
    </div>
  );
};

const HandEditor = ({
  hand,
  nextRound,
  onAdd,
  onRemove,
}: {
  hand: Card[];
  nextRound: boolean;
  onAdd: (card: Card) => void;
  onRemove: (index: number) => void;
}) => (
  <>
    {nextRound ? <HandSlots hand={hand} onRemove={onRemove} /> : null}
    <Picker hand={hand} onAdd={onAdd} />
  </>
);

const SetupFooter = ({
  formError,
  busy,
  ready,
  nextRound,
  onStart,
}: {
  formError: string;
  busy: boolean;
  ready: boolean;
  nextRound: boolean;
  onStart: () => void;
}) => {
  const t = useT();
  let buttonText = nextRound ? t("debugger.setup.startRound") : t("debugger.setup.start");
  if (busy) {
    buttonText = t("debugger.setup.processing");
  }
  return (
    <>
      {formError ? <FormError message={formError} /> : null}
      <Button className="w-full max-md:h-9 max-md:text-xs" disabled={!ready || busy} onClick={onStart}>
        {buttonText}
      </Button>
    </>
  );
};

interface SetupFormBase {
  setupHand: Card[];
  setupBot: string;
  bots: BotOption[];
  setupFirst: number;
  busy: boolean;
  formError: string;
  onAdd: (card: Card) => void;
  onRemove: (index: number) => void;
  onBotChange: (value: string) => void;
  onFirstChange: (value: number) => void;
  onStart: () => void;
}

type SetupFormProps =
  | (SetupFormBase & { nextRound: false })
  | (SetupFormBase & { nextRound: true; round: number; firstPlayer: number });

const SetupHeading = ({ nextRound, round }: { nextRound: boolean; round?: number }) => {
  const t = useT();
  return (
    <>
      <p className="mb-2 block text-[11px] font-bold tracking-[0.16em] text-primary uppercase">
        {nextRound ? t("game.phase.setup") : t("common.newGame")}
      </p>
      {nextRound ? (
        <h1 className="mb-2.5 font-serif text-[26px] font-semibold sm:text-[32px]">
          {t("debugger.setup.nextRoundHead", { round: round ?? 0 })}
        </h1>
      ) : null}
    </>
  );
};

const SetupIntro = ({ props }: { props: SetupFormProps }) =>
  props.nextRound ? (
    <RoundNote round={props.round} firstPlayer={props.firstPlayer} />
  ) : (
    <Fields
      setupBot={props.setupBot}
      bots={props.bots}
      setupFirst={props.setupFirst}
      hand={props.setupHand}
      onBotChange={props.onBotChange}
      onFirstChange={props.onFirstChange}
      onRemove={props.onRemove}
    />
  );

export const SetupForm = (props: SetupFormProps) => {
  const { setupHand, setupBot, busy } = props;
  const ready = setupHand.length === 6 && (props.nextRound || Boolean(setupBot));
  return (
    <section
      className={cn(
        "rounded-2xl bg-surface p-6 max-md:flex max-md:max-h-full max-md:flex-col max-md:overflow-y-auto max-md:p-3 sm:p-7",
        props.nextRound ? "border-0 shadow-none" : "border border-line shadow-card"
      )}
    >
      <SetupHeading nextRound={props.nextRound} round={props.nextRound ? props.round : undefined} />
      <SetupIntro props={props} />
      <HandEditor hand={setupHand} nextRound={props.nextRound} onAdd={props.onAdd} onRemove={props.onRemove} />
      <SetupFooter
        formError={props.formError}
        busy={busy}
        ready={ready}
        nextRound={props.nextRound}
        onStart={props.onStart}
      />
    </section>
  );
};
