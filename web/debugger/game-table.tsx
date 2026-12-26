import { cn } from "@/lib/utils";

import { ACTIONS, ACTION_ORDER } from "../components/cards.tsx";
import { isActionName } from "./debugger-helpers.ts";
import { Board } from "./game-board.tsx";
import { BotPiles, HumanPiles } from "./game-piles.tsx";
import type { ActionName, PlayerSide, Seat, SessionSnapshot } from "./types.ts";

const SEAT_NAMES = { human: "Przeciwnik", bot: "Bot" };

const UsedActions = ({ side, used }: { side: PlayerSide; used: ActionName[] }) => {
  const player = side === "human" ? "opp" : "bot";
  return ACTION_ORDER.filter(isActionName).map((name, index) => {
    const done = used.includes(name);
    const tileAction = name === "trade_off" ? "discard" : name;
    const { label } = ACTIONS[name];
    return (
      <span
        key={name}
        className="tile"
        data-action={tileAction}
        data-player={player}
        data-used={done}
        aria-label={label}
        title={label}
      >
        <b>{index + 1}</b>
      </span>
    );
  });
};

const SeatIdentity = ({ side, session }: { side: PlayerSide; session: SessionSnapshot }) => {
  const seat: Seat = side === "human" ? 0 : 1;
  return (
    <div className="flex min-w-0 flex-none flex-col items-start gap-1 max-sm:basis-full">
      <span
        className={cn(
          "text-[10px] font-bold tracking-[0.08em] whitespace-nowrap uppercase",
          side === "bot" ? "text-text-2" : "text-primary"
        )}
      >
        {SEAT_NAMES[side]}
      </span>
      <div className="flex min-w-0 items-center gap-2.5 max-sm:flex-wrap max-sm:gap-x-2.5 max-sm:gap-y-1">
        <div className="flex flex-nowrap items-baseline gap-x-1.5 gap-y-0.5">
          <strong className="font-serif text-3xl leading-none">{session.score[seat]}</strong>
          <span className="text-[11px] text-text-2">pkt</span>
          <em className="ml-0.5 text-[11.5px] text-text-2 not-italic">{session.geishas[seat]} gejsze</em>
        </div>
        <div className="tokens flex flex-nowrap items-center justify-start gap-1.5 [--tile-w:48px] max-sm:ml-auto">
          <UsedActions side={side} used={session.used[side]} />
        </div>
      </div>
    </div>
  );
};

const SeatZone = ({ side, session }: { side: PlayerSide; session: SessionSnapshot }) => {
  const seat: Seat = side === "human" ? 0 : 1;
  const active = session.active_player === seat;
  return (
    <section
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[15px] border border-line bg-surface px-3.5 py-3 max-sm:gap-x-3.5 max-sm:gap-y-2.5 max-sm:p-2.5",
        side === "human" ? "border-l-4 border-l-primary" : "border-l-4 border-l-text-2",
        active && "ring-2 ring-primary"
      )}
      aria-label={SEAT_NAMES[side]}
    >
      <SeatIdentity side={side} session={session} />
      {side === "human" ? <HumanPiles session={session} /> : <BotPiles session={session} />}
    </section>
  );
};

export const TableScene = ({ session }: { session: SessionSnapshot }) => (
  <section className="table-scene flex flex-col gap-3 rounded-[22px] border border-line bg-raised p-3.5 shadow-card max-sm:gap-2.5 max-sm:rounded-[18px] max-sm:p-2.5">
    <SeatZone side="human" session={session} />
    <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-3 max-sm:gap-2">
      <div className="overflow-x-auto px-0.5 pt-0.5 pb-1">
        <Board session={session} />
      </div>
    </div>
    <SeatZone side="bot" session={session} />
  </section>
);
