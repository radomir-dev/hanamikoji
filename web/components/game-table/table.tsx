import { Board } from "./board.tsx";
import { SeatZone } from "./seat.tsx";
import type { TableSceneProps } from "./types.ts";

export const TableScene = ({ top, bottom, marks, publicTop, publicBottom, highlighted }: TableSceneProps) => (
  <section className="table-scene flex flex-col gap-3 rounded-[22px] border border-line bg-raised p-3.5 shadow-card max-md:gap-1 max-md:rounded-xl max-md:p-1.5 max-md:shadow-none max-sm:gap-2.5 max-sm:rounded-[18px] max-sm:p-2.5">
    <SeatZone seat={top} position="top" />
    <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-3 max-md:gap-1 max-sm:gap-2">
      <div
        className="overflow-x-auto px-2.5 pt-0.5 pb-1 max-md:overflow-x-hidden max-md:px-0 max-md:pt-0 max-md:pb-0"
        data-board-wrap
      >
        <Board
          marks={marks}
          publicTop={publicTop}
          publicBottom={publicBottom}
          topSeat={top.seat}
          bottomSeat={bottom.seat}
          topName={top.name}
          bottomName={bottom.name}
          highlighted={highlighted}
        />
      </div>
    </div>
    <SeatZone seat={bottom} position="bottom" />
  </section>
);
