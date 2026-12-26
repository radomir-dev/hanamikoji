import { Evaluation, Knowledge, StepList } from "./ReviewPanels.jsx";
import { ReviewHeader } from "./ReviewHeader.jsx";
import { StepCard } from "./StepCard.jsx";
import { TableScene } from "./ReviewTable.jsx";
import { useReviewContext } from "./useReviewContext.js";

function decisionFor(data, stepIndex) {
  const decisions = (data.evaluation && data.evaluation.decisions) || [];
  const evaluations = Object.fromEntries(decisions.map((entry) => [entry.step_index, entry]));
  return evaluations[stepIndex];
}

function ReviewInsights({ review, data }) {
  return (
    <>
      <Evaluation decision={decisionFor(data, review.step.index)} data={data} />
      <Knowledge projected={review.projected} selection={review.selection} data={data} names={review.names} />
    </>
  );
}

function ReviewMain({ review, data, query }) {
  return (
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
}

export function ReviewBoard({ data, query, upload }) {
  const review = useReviewContext(data, query);
  return (
    <div className="shell">
      <ReviewHeader review={review} upload={upload} />
      <div className="layout">
        <ReviewMain review={review} data={data} query={query} />
        <aside className="sidebar">
          <h2>Kroki</h2>
          <StepList data={data} names={review.names} index={review.index} onStep={review.go} />
        </aside>
      </div>
    </div>
  );
}
