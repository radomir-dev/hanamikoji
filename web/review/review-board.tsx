import { ReviewHeader } from "./review-header.tsx";
import { PendingOffer } from "./review-offer.tsx";
import { Evaluation, Knowledge } from "./review-panels.tsx";
import { ReviewTable } from "./review-table.tsx";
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

const ReviewMain = ({ review, data, query }: { review: ReviewContext; data: ReviewData; query: ReviewQuery }) => {
  const choice = review.step.kind === "response" ? review.step.choice : null;
  return (
    <main className="workspace-main">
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
      <ReviewTable
        projected={review.projected}
        data={data}
        heroSeat={review.heroSeat}
        opponentSeat={review.opponentSeat}
        activeSeat={review.activeSeat}
      />
      <div className="pending-slot">
        <PendingOffer pending={review.projected.pending} data={data} names={review.names} choice={choice} />
      </div>
      <ReviewInsights review={review} data={data} />
    </main>
  );
};

export const ReviewBoard = ({ data, query, upload }: { data: ReviewData; query: ReviewQuery; upload: UploadLog }) => {
  const review = useReviewContext(data, query);
  return (
    <div className="shell">
      <ReviewHeader review={review} upload={upload} />
      <div className="workspace">
        <ReviewMain review={review} data={data} query={query} />
        <aside className="side-panel">
          <section className="side-section">
            <div className="section-title">
              <h2>Kroki</h2>
            </div>
            <StepList data={data} names={review.names} index={review.index} onStep={review.handleGo} />
          </section>
        </aside>
      </div>
    </div>
  );
};
