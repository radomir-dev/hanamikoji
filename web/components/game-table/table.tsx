import { Board } from "./board.tsx";
import { SeatZone } from "./seat.tsx";
import type { TableSceneProps } from "./types.ts";

export const TableScene = ({ top, bottom, marks, publicTop, publicBottom }: TableSceneProps) => (
  <section className="table-scene">
    <SeatZone seat={top} position="top" />
    <div className="board-row">
      <div className="board-wrap">
        <Board
          marks={marks}
          publicTop={publicTop}
          publicBottom={publicBottom}
          topSeat={top.seat}
          bottomSeat={bottom.seat}
          topName={top.name}
          bottomName={bottom.name}
        />
      </div>
    </div>
    <SeatZone seat={bottom} position="bottom" />
  </section>
);
