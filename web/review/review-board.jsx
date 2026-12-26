import { ReviewHeader } from "./review-header.jsx";
import { Evaluation, Knowledge, StepList } from "./review-panels.jsx";
import { TableScene } from "./review-table.jsx";
import { StepCard } from "./step-card.jsx";
import { useReviewContext } from "./use-review-context.js";

const decisionFor = (data, stepIndex) => {
  const decisions = (data.evaluation && data.evaluation.decisions) || [];
  const evaluations = Object.fromEntries(decisions.map((entry) => [entry.step_index, entry]));
  return evaluations[stepIndex];
};

const ReviewInsights = ({ review, data }) => (
  <>
    <Evaluation decision={decisionFor(data, review.step.index)} data={data} />
    <Knowledge projected={review.projected} selection={review.selection} data={data} names={review.names} />
  </>
);

const ReviewMain = ({ review, data, query }) => (
  <main>
    <StepCard
      review={review}
      data={data}
      onSelect={(value) => query.setView(value, { history: "replace" })}
      onMode={(value) => query.setMode(value, { history: "replace" })}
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

export const ReviewBoard = ({ data, query, upload }) => {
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
