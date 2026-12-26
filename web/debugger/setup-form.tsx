import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { CARD_COUNTS, CARD_INFO, CardFace } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import { Fields, RoundNote } from "./setup-fields.tsx";
import type { BotOption, Card, CardInfo } from "./types.ts";
import { FormError, SlotX } from "./ui.tsx";

const infoFor = (card: Card): CardInfo => {
  const info = CARD_INFO[card];
  if (!info) {
    throw new Error(`Nieznana karta: ${card}`);
  }
  return info;
};

const HandSlot = ({ card, onRemove }: { card: Card; onRemove: () => void }) => {
  const info = infoFor(card);
  return (
    <button
      type="button"
      className="relative inline-flex h-[68px] w-[54px] max-w-full items-center justify-center rounded-lg border border-line bg-surface p-0 hover:border-ink-red"
      title="Usuń kartę z ręki bota"
      aria-label={`Usuń: ${info.color} gejsza, ${info.item}, ${info.value} pkt`}
      onClick={onRemove}
    >
      <CardFace card={card} />
      <SlotX />
    </button>
  );
};

const HandSlots = ({ hand, onRemove }: { hand: Card[]; onRemove: (index: number) => void }) => (
  <div className="mb-4 grid grid-cols-[repeat(6,54px)] gap-2 max-sm:grid-cols-6">
    {Array.from({ length: 6 }, (_, index) => {
      const card = hand[index];
      if (card === undefined) {
        return (
          <span
            key={index}
            className="inline-flex h-[68px] w-[54px] max-w-full items-center justify-center rounded-lg border border-dashed border-line bg-raised p-0"
            aria-hidden="true"
          />
        );
      }
      return (
        <HandSlot
          key={index}
          card={card}
          onRemove={() => {
            onRemove(index);
          }}
        />
      );
    })}
  </div>
);

const Picker = ({ hand, onAdd }: { hand: Card[]; onAdd: (card: Card) => void }) => {
  const counts = countCards(hand);
  return (
    <div className="card-picker mb-3.5 grid grid-cols-7 gap-2 max-sm:grid-cols-4">
      {CARD_COUNTS.map((total, card) => {
        const left = total - (counts[card] ?? 0);
        const disabled = left <= 0 || hand.length >= 6;
        const info = infoFor(card);
        return (
          <button
            key={card}
            type="button"
            className="card-choice relative flex flex-col items-center gap-1.5 rounded-[11px] border border-line bg-surface px-2 pt-2.5 pb-2 transition-[transform,box-shadow] enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_5px_14px_rgba(0,0,0,0.18)] disabled:opacity-[0.38]"
            disabled={disabled}
            title={left > 0 ? `Dodaj: ${info.color} gejsza, ${info.item}` : "Brak dostępnych kopii"}
            onClick={() => {
              onAdd(card);
            }}
          >
            <CardFace card={card} size="lg" />
            <span className="rounded-[5px] bg-raised px-1.5 py-0.5 font-mono text-[10.5px] text-text-2">
              {left} szt.
            </span>
          </button>
        );
      })}
    </div>
  );
};

const HandEditor = ({
  hand,
  onAdd,
  onRemove,
}: {
  hand: Card[];
  onAdd: (card: Card) => void;
  onRemove: (index: number) => void;
}) => (
  <>
    <div className="mb-2 flex items-baseline justify-between">
      <h2 className="font-serif text-lg font-semibold">Ręka bota</h2>
      <span className="rounded-full bg-raised px-2.5 py-0.5 font-mono text-xs text-foreground">{hand.length} / 6</span>
    </div>
    <HandSlots hand={hand} onRemove={onRemove} />
    <Picker hand={hand} onAdd={onAdd} />
    <p className="mt-0 mb-4 text-xs leading-normal text-text-2">
      Pozostałe karty: {15 - hand.length}. Po wybraniu sześciu pula przeciwnika będzie miała 15 kart.
    </p>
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
  let buttonText = nextRound ? "Zacznij rundę" : "Rozpocznij grę";
  if (busy) {
    buttonText = "Przetwarzam…";
  }
  return (
    <>
      {formError ? <FormError message={formError} /> : null}
      <Button className="w-full" disabled={!ready || busy} onClick={onStart}>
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

const SetupHeading = ({ nextRound, round }: { nextRound: boolean; round?: number }) => (
  <>
    <p className="mb-2 block text-[11px] font-bold tracking-[0.16em] text-primary uppercase">
      {nextRound ? "Nowa runda" : "Nowa gra"}
    </p>
    {nextRound ? (
      <h1 className="mb-2.5 font-serif text-[26px] font-semibold sm:text-[32px]">Ustaw rękę bota na rundę {round}</h1>
    ) : null}
  </>
);

const SetupIntro = ({ props }: { props: SetupFormProps }) =>
  props.nextRound ? (
    <RoundNote round={props.round} firstPlayer={props.firstPlayer} />
  ) : (
    <Fields
      setupBot={props.setupBot}
      bots={props.bots}
      setupFirst={props.setupFirst}
      onBotChange={props.onBotChange}
      onFirstChange={props.onFirstChange}
    />
  );

export const SetupForm = (props: SetupFormProps) => {
  const { setupHand, setupBot, busy } = props;
  const ready = setupHand.length === 6 && (props.nextRound || Boolean(setupBot));
  return (
    <section
      className={cn(
        "rounded-2xl bg-surface p-6 sm:p-7",
        props.nextRound ? "border-0 shadow-none" : "border border-line shadow-card"
      )}
    >
      <SetupHeading nextRound={props.nextRound} round={props.nextRound ? props.round : undefined} />
      <SetupIntro props={props} />
      <HandEditor hand={setupHand} onAdd={props.onAdd} onRemove={props.onRemove} />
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
