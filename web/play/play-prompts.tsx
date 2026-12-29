import type { ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";

import { CardFace } from "../components/cards.tsx";
import type { PlayOffer, PlaySnapshot } from "./types.ts";

const Lead = ({ children }: { children: ReactNode }) => (
  <p className="m-0 text-[13px] leading-relaxed text-text-2">{children}</p>
);

const PickCard = ({ card, onPick }: { card: number; onPick: () => void }) => (
  <button
    type="button"
    className="pick-card block rounded-lg p-0 transition-transform hover:-translate-y-[3px]"
    title="Wybierz tę kartę"
    onClick={onPick}
  >
    <CardFace card={card} size="xl" />
  </button>
);

const GiftOffer = ({ cards, onPick }: { cards: number[]; onPick: (choice: number) => void }) => (
  <div className="offer-row flex flex-wrap items-stretch gap-4">
    {cards.map((card, index) => (
      <PickCard
        key={index}
        card={card}
        onPick={() => {
          onPick(index);
        }}
      />
    ))}
  </div>
);

const CompetitionOffer = ({ groups, onPick }: { groups: number[][]; onPick: (choice: number) => void }) => (
  <div className="offer-row flex flex-wrap items-stretch gap-4">
    {groups.map((group, index) => (
      <button
        key={index}
        type="button"
        className="pick-card block rounded-lg p-0 transition-transform hover:-translate-y-[3px]"
        title="Przyjmij tę grupę"
        aria-label={`Przyjmij grupę ${index + 1}`}
        onClick={() => {
          onPick(index);
        }}
      >
        <span className="inline-flex gap-2">
          {group.map((card, cardIndex) => (
            <CardFace key={cardIndex} card={card} size="xl" />
          ))}
        </span>
      </button>
    ))}
  </div>
);

const offerTitle = (offer: PlayOffer): string =>
  offer.kind === "gift" ? "Bot oferuje Kompromis — wybierz kartę" : "Bot oferuje Podwójny Podarunek — wybierz grupę";

export const PlayOfferPrompt = ({ snapshot, onPick }: { snapshot: PlaySnapshot; onPick: (choice: number) => void }) => {
  const { pending } = snapshot;
  if (pending === null) {
    return null;
  }
  return (
    <>
      <h2 className="font-serif text-xl leading-tight font-semibold">{offerTitle(pending)}</h2>
      {pending.kind === "gift" ? (
        <GiftOffer cards={pending.cards} onPick={onPick} />
      ) : (
        <CompetitionOffer groups={pending.groups} onPick={onPick} />
      )}
    </>
  );
};

const SecretReveal = ({ name, card }: { name: string; card: number | null }) => (
  <div className="flex flex-col items-center gap-1">
    <span className="text-[10px] font-bold tracking-[0.08em] text-text-2 uppercase">Sekret · {name}</span>
    {card === null ? <span className="text-text-2">—</span> : <CardFace card={card} size="xl" />}
  </div>
);

const secondSeatName = (snapshot: PlaySnapshot): string =>
  snapshot.mode === "bots" ? (snapshot.opponent?.name ?? "Bot") : "Ty";

const scoreLine = (snapshot: PlaySnapshot): string => {
  const { score, geishas } = snapshot;
  const names = snapshot.mode === "bots" ? `${secondSeatName(snapshot)} : ${snapshot.bot.name} — ` : "";
  return `Wynik: ${names}${score.human} : ${score.bot} pkt, gejsze ${geishas.human} : ${geishas.bot}.`;
};

const qualifies = (snapshot: PlaySnapshot, side: "human" | "bot"): boolean =>
  snapshot.score[side] >= 11 || snapshot.geishas[side] >= 4;

const winReason = (snapshot: PlaySnapshot): string => {
  const { winner } = snapshot;
  if (winner === null || winner === "draw" || !qualifies(snapshot, winner)) {
    return "";
  }
  const loser = winner === "human" ? "bot" : "human";
  if (qualifies(snapshot, loser)) {
    return `Obaj gracze spełnili warunek zwycięstwa, więc wygrywa ten z większą liczbą punktów (${snapshot.score[winner]} : ${snapshot.score[loser]}).`;
  }
  return snapshot.score[winner] >= 11 ? "Powód: 11 punktów." : "Powód: 4 gejsze.";
};

export const RoundEndPrompt = ({ snapshot, onNext }: { snapshot: PlaySnapshot; onNext: () => void }) => {
  const { revealed_secrets: secrets } = snapshot;
  return (
    <>
      <h2 className="font-serif text-xl leading-tight font-semibold">Koniec rundy {snapshot.round}</h2>
      <Lead>{scoreLine(snapshot)}</Lead>
      {secrets === null ? null : (
        <div className="flex flex-wrap items-end gap-4">
          <SecretReveal name={snapshot.bot.name} card={secrets[0] ?? null} />
          <SecretReveal name={secondSeatName(snapshot)} card={secrets[1] ?? null} />
        </div>
      )}
      <div className="mt-auto flex min-h-10 items-center justify-end gap-2.5 pt-1">
        <Button onClick={onNext}>Następna runda</Button>
      </div>
    </>
  );
};

const winnerTitle = (snapshot: PlaySnapshot): string => {
  const { winner } = snapshot;
  if (snapshot.mode === "bots") {
    if (winner === "human") {
      return `Wygrał ${snapshot.opponent?.name ?? "Bot"}`;
    }
    if (winner === "bot") {
      return `Wygrał ${snapshot.bot.name}`;
    }
    return "Remis";
  }
  if (winner === "human") {
    return "Wygrałeś!";
  }
  if (winner === "bot") {
    return "Wygrał bot";
  }
  return "Remis";
};

const LogActions = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) => {
  const { log } = snapshot;
  return (
    <div className="mt-auto flex flex-wrap items-center justify-end gap-2.5 pt-1">
      {log === null ? null : (
        <>
          <a className={buttonVariants({ variant: "outline" })} href={log.download_url} download="hanamikoji-play.json">
            Pobierz log
          </a>
          <a className={buttonVariants({ variant: "outline" })} href={log.review_url}>
            Otwórz w Reviewerze
          </a>
        </>
      )}
      <Button onClick={onNewGame}>Nowa gra</Button>
    </div>
  );
};

const ErrorEnd = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) => (
  <>
    <h2 className="font-serif text-xl leading-tight font-semibold">Bot zgłosił błąd</h2>
    <Lead>Partia została zatrzymana. Poniżej znajduje się komunikat błędu.</Lead>
    <pre className="m-0 max-h-40 overflow-auto rounded-lg bg-danger-soft px-3 py-2.5 font-mono text-[11.5px] leading-normal [overflow-wrap:anywhere] break-words whitespace-pre-wrap text-ink-red">
      {snapshot.error}
    </pre>
    <div className="mt-auto flex min-h-10 items-center justify-end gap-2.5 pt-1">
      <Button onClick={onNewGame}>Nowa gra</Button>
    </div>
  </>
);

const logMessage = (log: PlaySnapshot["log"], mode: PlaySnapshot["mode"]): string => {
  if (log === null) {
    return "";
  }
  if (mode === "bots") {
    return "Log partii został zapisany i jest gotowy do analizy.";
  }
  return log.human_won
    ? "Log z wygranej partii został zapisany i jest gotowy do analizy."
    : "Log partii został zapisany i jest gotowy do analizy.";
};

const GameOverEnd = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) => {
  const logText = logMessage(snapshot.log, snapshot.mode);
  return (
    <>
      <h2 className="font-serif text-xl leading-tight font-semibold">Koniec gry — {winnerTitle(snapshot)}</h2>
      <Lead>
        {scoreLine(snapshot)} {winReason(snapshot)}
      </Lead>
      {logText === "" ? null : (
        <p className="m-0 rounded-lg bg-accent-soft px-3 py-2 text-[12.5px] leading-snug text-foreground">{logText}</p>
      )}
      <LogActions snapshot={snapshot} onNewGame={onNewGame} />
    </>
  );
};

export const PlayEndPrompt = ({ snapshot, onNewGame }: { snapshot: PlaySnapshot; onNewGame: () => void }) =>
  snapshot.phase === "error" ? (
    <ErrorEnd snapshot={snapshot} onNewGame={onNewGame} />
  ) : (
    <GameOverEnd snapshot={snapshot} onNewGame={onNewGame} />
  );
