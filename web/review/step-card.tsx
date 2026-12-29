import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { EYEBROW, STEP_DETAIL } from "./classes.ts";
import { KIND_LABELS } from "./labels.ts";
import { OPEN_VIEW } from "./model.ts";
import type { Mode, ReviewData } from "./types.ts";
import type { ReviewContext } from "./use-review-context.ts";

interface ViewOption {
  value: string;
  label: string;
}

interface ViewToggleProps {
  options: ViewOption[];
  selection: string;
  onSelect: (value: string) => void;
}

interface ModeToggleProps {
  stateLabel: string;
  appliedMode: Mode;
  hasBefore: boolean;
  onMode: (mode: Mode) => void;
}

interface StepCardProps {
  review: ReviewContext;
  data: ReviewData;
  onSelect: (value: string) => void;
  onMode: (mode: Mode) => void;
}

const SEGMENT =
  "rounded-[7px] px-[11px] py-1.5 text-xs font-semibold whitespace-nowrap disabled:opacity-40 max-[620px]:px-2 max-[620px]:text-[11px]";
const SEGMENTED = "m-0 inline-flex min-w-0 gap-[3px] rounded-[10px] border border-line bg-raised p-[3px]";

const segmentClass = (active: boolean): string =>
  cn(
    SEGMENT,
    active
      ? "bg-surface text-primary shadow-[0_1px_4px_rgba(0,0,0,0.18)]"
      : "bg-transparent enabled:hover:bg-[color-mix(in_srgb,var(--surface)_55%,transparent)]"
  );

const viewOptionsFor = (data: ReviewData, t: Translate): ViewOption[] => [
  ...data.players.map((player) => ({ value: player.id, label: player.name })),
  { value: OPEN_VIEW, label: t("review.stepcard.viewOpen") },
];

const ViewToggle = ({ options, selection, onSelect }: ViewToggleProps) => {
  const t = useT();
  return (
    <div className="flex items-center gap-2 max-[620px]:flex-wrap">
      <span className="w-[124px] text-right text-[10px] font-bold tracking-[0.08em] text-text-2 uppercase">
        {t("review.stepcard.view")}
      </span>
      <fieldset className={SEGMENTED} aria-label={t("review.stepcard.viewAria")}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            data-view={option.value}
            className={segmentClass(selection === option.value)}
            aria-pressed={selection === option.value}
            onClick={() => {
              onSelect(option.value);
            }}
          >
            {option.label}
          </button>
        ))}
      </fieldset>
    </div>
  );
};

const ModeButton = ({
  active,
  disabled = false,
  label,
  onClick,
}: {
  active: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) => (
  <button type="button" className={segmentClass(active)} disabled={disabled} onClick={onClick}>
    {label}
  </button>
);

const ModeToggle = ({ stateLabel, appliedMode, hasBefore, onMode }: ModeToggleProps) => {
  const t = useT();
  return (
    <div className="flex items-center gap-2 max-[620px]:flex-wrap">
      <span className="w-[124px] text-right text-[10px] font-bold tracking-[0.08em] text-text-2 uppercase">
        {stateLabel}
      </span>
      <div className={SEGMENTED}>
        <ModeButton
          active={appliedMode === "before"}
          disabled={!hasBefore}
          label={t("review.stepcard.before")}
          onClick={() => {
            onMode("before");
          }}
        />
        <ModeButton
          active={appliedMode === "after"}
          label={t("review.stepcard.after")}
          onClick={() => {
            onMode("after");
          }}
        />
      </div>
    </div>
  );
};

export const StepCard = ({ review, data, onSelect, onMode }: StepCardProps) => {
  const t = useT();
  const stateLabel =
    review.appliedMode === "before" ? t("review.stepcard.stateBefore") : t("review.stepcard.stateAfter");
  const kindKey = KIND_LABELS[review.step.kind];
  const kind = kindKey === undefined ? review.step.kind : t(kindKey);
  return (
    <section className="flex flex-wrap items-start justify-between gap-x-[22px] gap-y-3.5 rounded-2xl border border-line bg-surface px-5 py-4 shadow-card">
      <div className="min-h-[116px] min-w-0 flex-[1_1_320px]">
        <span className={EYEBROW}>{t("review.stepcard.roundKind", { round: review.step.round, kind })}</span>
        <h1 className="mb-1.5 overflow-hidden font-serif text-[23px] leading-[1.2] font-semibold text-ellipsis whitespace-nowrap">
          {review.description.title}
        </h1>
        <p className={STEP_DETAIL}>{review.description.detail}</p>
      </div>
      <div className="flex min-h-[116px] max-w-full flex-[0_0_380px] flex-col items-end gap-2 max-[620px]:items-start">
        <ViewToggle options={viewOptionsFor(data, t)} selection={review.selection} onSelect={onSelect} />
        <ModeToggle
          stateLabel={stateLabel}
          appliedMode={review.appliedMode}
          hasBefore={Boolean(review.step.before)}
          onMode={onMode}
        />
      </div>
    </section>
  );
};
