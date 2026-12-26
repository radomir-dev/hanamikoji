import { CONTAINER } from "./classes.ts";
import { Evaluation } from "./review-evaluation.tsx";
import { ReviewHeader } from "./review-header.tsx";
import { Knowledge } from "./review-knowledge.tsx";
import { TableScene } from "./review-table.tsx";
import { StepCard } from "./step-card.tsx";
import { StepList } from "./step-list.tsx";
import type { Decision, ReviewData } from "./types.ts";
import { useReviewContext } from "./use-review-context.ts";
import type { ReviewContext } from "./use-review-context.ts";
import type { ReviewQuery } from "./use-review-query.ts";
import type { UploadLog } from "./use-upload-log.ts";

const decisionFor = (data: ReviewData, stepIndex: number): Decision | undefined =>
  data.evaluation?.decisions.find((entry) => entry.step_index === stepIndex);

const ReviewInsights = ({ review, data }: { review: ReviewContext; data: ReviewData }) => (
  <>
    <Evaluation decision={decisionFor(data, review.step.index)} data={data} />
    <Knowledge projected={review.projected} selection={review.selection} data={data} names={review.names} />
  </>
);

const ReviewMain = ({ review, data, query }: { review: ReviewContext; data: ReviewData; query: ReviewQuery }) => (
  <main className="flex min-w-0 flex-col gap-3">
    <StepCard
      review={review}
      data={data}
      onSelect={(value) => {
        void query.setView(value, { history: "replace" });
      }}
      onMode={(value) => {
        void query.setMode(value, { history: "replace" });
      }}
    />
    <TableScene
      projected={review.projected}
      data={data}
      heroSeat={review.heroSeat}
      opponentSeat={review.opponentSeat}
      names={review.names}
      activeSeat={review.activeSeat}
    />
    <ReviewInsights review={review} data={data} />
  </main>
);

export const ReviewBoard = ({ data, query, upload }: { data: ReviewData; query: ReviewQuery; upload: UploadLog }) => {
  const review = useReviewContext(data, query);
  return (
    <div className={`${CONTAINER} relative`}>
      <ReviewHeader review={review} upload={upload} />
      <div className="grid grid-cols-[minmax(0,1fr)_280px] items-start gap-4 max-[1000px]:grid-cols-1">
        <ReviewMain review={review} data={data} query={query} />
        <aside className="sticky top-3 rounded-2xl border border-line bg-surface px-2.5 py-3 shadow-card max-[1000px]:static max-[1000px]:order-2">
          <h2 className="px-1.5 pb-2 font-serif text-lg font-semibold">Kroki</h2>
          <StepList data={data} names={review.names} index={review.index} onStep={review.handleGo} />
        </aside>
      </div>
    </div>
  );
};
