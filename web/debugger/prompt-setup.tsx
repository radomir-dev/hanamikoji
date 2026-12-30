import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import { HandPicker } from "./hand-picker.tsx";
import { HandSlots } from "./hand-slots.tsx";
import type { PromptProps } from "./types.ts";
import { PromptActions } from "./ui.tsx";

export const SetupPrompt = ({ session, ui, handlers }: PromptProps) => {
  const t = useT();
  return (
    <>
      <h2>{t("debugger.setup.nextRoundHead", { round: session.round })}</h2>
      <div className="flex flex-col gap-3">
        <HandSlots hand={ui.setupHand} onRemove={handlers.handleRemoveHandCard} />
        <HandPicker hand={ui.setupHand} onAdd={handlers.handleAddHandCard} />
      </div>
      <PromptActions>
        <Button disabled={ui.setupHand.length !== 6} onClick={handlers.handleStartRound}>
          {t("debugger.setup.startRound")}
        </Button>
      </PromptActions>
    </>
  );
};
