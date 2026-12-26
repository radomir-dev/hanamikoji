import { KIND_LABELS } from "./labels.js";

const viewOptionsFor = (data) =>
  data.players
    .map((player) => ({ value: player.id, label: player.name }))
    .concat([{ value: "truth", label: "Pełna prawda" }]);

const ViewToggle = ({ options, selection, onSelect }) => (
  <div className="toggle-row">
    <span className="toggle-label">Widok</span>
    <div className="segmented" role="group" aria-label="Widok wiedzy">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          data-view={option.value}
          className={selection === option.value ? "active" : ""}
          aria-pressed={selection === option.value}
          onClick={() => onSelect(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

const ModeToggle = ({ stateLabel, appliedMode, hasBefore, onMode }) => (
  <div className="toggle-row">
    <span className="toggle-label">{stateLabel}</span>
    <div className="segmented">
      <button
        type="button"
        className={appliedMode === "before" ? "active" : ""}
        disabled={!hasBefore}
        onClick={() => onMode("before")}
      >
        Przed
      </button>
      <button type="button" className={appliedMode === "after" ? "active" : ""} onClick={() => onMode("after")}>
        Po
      </button>
    </div>
  </div>
);

export const StepCard = ({ review, data, onSelect, onMode }) => {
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
