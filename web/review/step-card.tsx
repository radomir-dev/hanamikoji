import { KIND_LABELS } from "./labels.ts";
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

const viewOptionsFor = (data: ReviewData): ViewOption[] => [
  ...data.players.map((player) => ({ value: player.id, label: player.name })),
  { value: "truth", label: "Pełna prawda" },
];

const ViewToggle = ({ options, selection, onSelect }: ViewToggleProps) => (
  <div className="toggle-row">
    <span className="toggle-label">Widok</span>
    <fieldset className="segmented" aria-label="Widok wiedzy">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-view={option.value}
          className={selection === option.value ? "active" : ""}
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
  <button type="button" className={active ? "active" : ""} disabled={disabled} onClick={onClick}>
    {label}
  </button>
);

const ModeToggle = ({ stateLabel, appliedMode, hasBefore, onMode }: ModeToggleProps) => (
  <div className="toggle-row">
    <span className="toggle-label">{stateLabel}</span>
    <div className="segmented">
      <ModeButton
        active={appliedMode === "before"}
        disabled={!hasBefore}
        label="Przed"
        onClick={() => {
          onMode("before");
        }}
      />
      <ModeButton
        active={appliedMode === "after"}
        label="Po"
        onClick={() => {
          onMode("after");
        }}
      />
    </div>
  </div>
);

export const StepCard = ({ review, data, onSelect, onMode }: StepCardProps) => {
  const stateLabel = review.appliedMode === "before" ? "Stan przed krokiem" : "Stan po kroku";
  return (
    <section className="step-card">
      <div className="step-copy">
        <span className="eyebrow">
          Runda {review.step.round} · {KIND_LABELS[review.step.kind] || review.step.kind}
        </span>
        <h1>{review.description.title}</h1>
        <p className="step-detail">{review.description.detail}</p>
      </div>
      <div className="toggles">
        <ViewToggle options={viewOptionsFor(data)} selection={review.selection} onSelect={onSelect} />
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
