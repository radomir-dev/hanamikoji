import { stepLabel } from "./labels.ts";
import type { ReviewData, Step } from "./types.ts";

interface RoundGroup {
  number: number;
  steps: Step[];
}

interface RoundGroupProps {
  round: RoundGroup;
  names: Record<string, string>;
  index: number;
  onStep: (index: number) => void;
}

interface StepListProps {
  data: ReviewData;
  names: Record<string, string>;
  index: number;
  onStep: (index: number) => void;
}

const groupRounds = (steps: Step[]): RoundGroup[] => {
  const rounds: RoundGroup[] = [];
  for (const step of steps) {
    const last = rounds.at(-1);
    if (last?.number === step.round) {
      last.steps.push(step);
    } else {
      rounds.push({ number: step.round, steps: [step] });
    }
  }
  return rounds;
};

const RoundSteps = ({ round, names, index, onStep }: RoundGroupProps) => (
  <div className="round-group">
    <h3>Runda {round.number}</h3>
    {round.steps.map((step) => (
      <button
        key={step.index}
        type="button"
        className={`step-item${step.index - 1 === index ? " active" : ""}`}
        onClick={() => {
          onStep(step.index - 1);
        }}
      >
        <span className="step-no">{step.index}</span>
        <span>{stepLabel(step, names)}</span>
      </button>
    ))}
  </div>
);

export const StepList = ({ data, names, index, onStep }: StepListProps) => {
  const rounds = groupRounds(data.steps);
  return (
    <div className="step-list">
      {rounds.map((round) => (
        <RoundSteps key={round.number} round={round} names={names} index={index} onStep={onStep} />
      ))}
    </div>
  );
};
