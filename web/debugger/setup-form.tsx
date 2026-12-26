import { Button } from "@/components/ui/button";

import { CARD_COUNTS, CARD_INFO, CardFace } from "../components/cards.tsx";
import { countCards } from "./card-counts.ts";
import { Fields, RoundNote } from "./setup-fields.tsx";
import type { BotOption, Card, CardInfo } from "./types.ts";

const LEAD =
  "Wybierz 6 kart bota. Wszystkie pozostałe karty trafiają do puli przeciwnika — " +
  "w swoich akcjach może zagrać dowolne z nich.";

const infoFor = (card: Card): CardInfo => {
  const info = CARD_INFO[card];
  if (!info) {
    throw new Error(`Nieznana karta: ${card}`);
  }
  return info;
};

const HandSlots = ({ hand, onRemove }: { hand: Card[]; onRemove: (index: number) => void }) => (
  <div className="hand-slots">
    {Array.from({ length: 6 }, (_, index) => {
      const card = hand[index];
      if (card === undefined) {
        return <span key={index} className="slot empty-slot" aria-hidden="true" />;
      }
      const info = infoFor(card);
      return (
        <button
          key={index}
          type="button"
          className="slot filled"
          title="Usuń kartę z ręki bota"
          aria-label={`Usuń: ${info.color} gejsza, ${info.item}, ${info.value} pkt`}
          onClick={() => {
            onRemove(index);
          }}
        >
          <CardFace card={card} />
          <span className="slot-x">×</span>
        </button>
      );
    })}
  </div>
);

const Picker = ({ hand, onAdd }: { hand: Card[]; onAdd: (card: Card) => void }) => {
  const counts = countCards(hand);
  return (
    <div className="card-picker">
      {CARD_COUNTS.map((total, card) => {
        const left = total - (counts[card] ?? 0);
        const disabled = left <= 0 || hand.length >= 6;
        const info = infoFor(card);
        return (
          <button
            key={card}
            type="button"
            className={`card-choice card-${card}`}
            disabled={disabled}
            title={left > 0 ? `Dodaj: ${info.color} gejsza, ${info.item}` : "Brak dostępnych kopii"}
            onClick={() => {
              onAdd(card);
            }}
          >
            <CardFace card={card} />
            <span className="choice-left">{left} szt.</span>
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
    <div className="hand-head">
      <h2>Ręka bota</h2>
      <span className="counter">{hand.length} / 6</span>
    </div>
    <HandSlots hand={hand} onRemove={onRemove} />
    <Picker hand={hand} onAdd={onAdd} />
    <p className="pool-note">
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
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}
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

export const SetupForm = (props: SetupFormProps) => {
  const { setupHand, setupBot, busy } = props;
  const ready = setupHand.length === 6 && (props.nextRound || Boolean(setupBot));
  return (
    <section className={`setup-card${props.nextRound ? " in-modal" : ""}`}>
      <p className="eyebrow">{props.nextRound ? "Nowa runda" : "Nowa gra"}</p>
      <h1>{props.nextRound ? `Ustaw rękę bota na rundę ${props.round}` : "Ustaw stół pod debugowanie"}</h1>
      <p className="lead">{LEAD}</p>
      {props.nextRound ? (
        <RoundNote round={props.round} firstPlayer={props.firstPlayer} />
      ) : (
        <Fields
          setupBot={setupBot}
          bots={props.bots}
          setupFirst={props.setupFirst}
          onBotChange={props.onBotChange}
          onFirstChange={props.onFirstChange}
        />
      )}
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
