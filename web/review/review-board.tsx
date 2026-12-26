import { ReviewHeader } from "./review-header.tsx";
import { Evaluation, Knowledge } from "./review-panels.tsx";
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
  <main>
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
    <div className="shell">
      <ReviewHeader review={review} upload={upload} />
      <div className="layout">
        <ReviewMain review={review} data={data} query={query} />
        <aside className="sidebar">
          <h2>Kroki</h2>
          <StepList data={data} names={review.names} index={review.index} onStep={review.handleGo} />
        </aside>
      </div>
    </div>
  );
};
