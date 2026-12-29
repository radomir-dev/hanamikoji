import { useT } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { CONTAINER, PANEL } from "./classes.ts";
import { OPEN_VIEW } from "./model.ts";
import { Evaluation } from "./review-evaluation.tsx";
import { ReviewHeader } from "./review-header.tsx";
import { Knowledge } from "./review-knowledge.tsx";
import { PendingOffer } from "./review-offer.tsx";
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
    <Evaluation decision={decisionFor(data, review.step.index)} />
    {review.selection === OPEN_VIEW ? null : (
      <Knowledge projected={review.projected} selection={review.selection} data={data} names={review.names} />
    )}
  </>
);

const ReviewMain = ({ review, data, query }: { review: ReviewContext; data: ReviewData; query: ReviewQuery }) => {
  const choice = review.step.kind === "response" ? review.step.choice : null;
  return (
    <main className="flex min-w-0 flex-col gap-4">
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
      <div className="min-h-[72px]">
        <PendingOffer pending={review.projected.pending} names={review.names} choice={choice} />
      </div>
      <ReviewInsights review={review} data={data} />
    </main>
  );
};

const SidePanel = ({ review, data }: { review: ReviewContext; data: ReviewData }) => {
  const t = useT();
  return (
    <aside className="flex flex-col gap-4 pr-0.5 max-[1120px]:static max-[1120px]:max-h-none max-[1120px]:overflow-visible min-[1121px]:sticky min-[1121px]:top-[18px] min-[1121px]:max-h-[calc(100vh-36px)] min-[1121px]:overflow-y-auto">
      <section className={cn(PANEL, "px-4 py-[15px]")}>
        <div className="mb-3 flex items-center justify-between gap-2.5">
          <h2 className="font-serif text-lg font-semibold">{t("review.steps.title")}</h2>
        </div>
        <StepList data={data} names={review.names} index={review.index} onStep={review.handleGo} />
      </section>
    </aside>
  );
};

export const ReviewBoard = ({ data, query, upload }: { data: ReviewData; query: ReviewQuery; upload: UploadLog }) => {
  const review = useReviewContext(data, query);
  return (
    <div className={cn(CONTAINER, "relative")}>
      <ReviewHeader review={review} upload={upload} />
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-5 max-[1120px]:grid-cols-1">
        <ReviewMain review={review} data={data} query={query} />
        <SidePanel review={review} data={data} />
      </div>
    </div>
  );
};
