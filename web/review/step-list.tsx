import { cn } from "@/lib/utils";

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
  <div>
    <h3 className="px-1.5 py-1 text-[10px] font-bold tracking-[0.1em] text-primary uppercase">Runda {round.number}</h3>
    {round.steps.map((step) => {
      const active = step.index - 1 === index;
      return (
        <button
          key={step.index}
          type="button"
          className={cn(
            "step-item flex w-full items-start gap-2 rounded-lg border px-1.5 py-[5px] text-left text-[11.5px] leading-[1.3]",
            active
              ? "border-primary bg-accent-soft font-semibold text-primary"
              : "border-transparent bg-transparent text-foreground hover:bg-raised"
          )}
          onClick={() => {
            onStep(step.index - 1);
          }}
        >
          <span className={cn("flex-[0_0_22px] pt-px font-mono text-[10px]", active ? "text-primary" : "text-text-2")}>
            {step.index}
          </span>
          <span>{stepLabel(step, names)}</span>
        </button>
      );
    })}
  </div>
);

export const StepList = ({ data, names, index, onStep }: StepListProps) => {
  const rounds = groupRounds(data.steps);
  return (
    <div className="step-list flex max-h-[calc(100vh-100px)] flex-col gap-2 overflow-auto pr-0.5 max-[1000px]:max-h-[260px]">
      {rounds.map((round) => (
        <RoundSteps key={round.number} round={round} names={names} index={index} onStep={onStep} />
      ))}
    </div>
  );
};
