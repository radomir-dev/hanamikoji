import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { BotOption } from "./types.ts";

interface BotFieldProps {
  setupBot: string;
  bots: BotOption[];
  onBotChange: (value: string) => void;
}

const resultLabel = (bot: BotOption) => {
  if (bot.wins === null || bot.games === null || bot.games <= 0) {
    return "";
  }
  return `${bot.wins}/${bot.games} (${Math.round((bot.wins / bot.games) * 100)}%)`;
};

const botLabel = (bot: BotOption) => {
  const parts = [bot.name];
  const result = resultLabel(bot);
  if (result !== "") {
    parts.push(result);
  }
  if (bot.language) {
    parts.push(bot.language);
  }
  return parts.join(" — ");
};

const BotField = ({ setupBot, bots, onBotChange }: BotFieldProps) => {
  const items = bots.map((bot) => ({ label: botLabel(bot), value: bot.name }));
  const handleBotChange = (value: string | null) => {
    if (value !== null) {
      onBotChange(value);
    }
  };
  return (
    <div className="field-group">
      <Label className="field-label" htmlFor="bot-select">
        Bot
      </Label>
      <Select items={items} value={setupBot} onValueChange={handleBotChange}>
        <SelectTrigger id="bot-select" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

interface FirstPlayerFieldProps {
  setupFirst: number;
  onFirstChange: (value: number) => void;
}

const FirstPlayerField = ({ setupFirst, onFirstChange }: FirstPlayerFieldProps) => {
  const pickOpponent = () => {
    onFirstChange(0);
  };
  const pickBot = () => {
    onFirstChange(1);
  };
  return (
    <div className="field-group">
      <span className="field-label">Pierwszy gracz</span>
      <div className="segmented">
        <Label>
          <input type="radio" name="setup-first" value="0" checked={setupFirst === 0} onChange={pickOpponent} />
          <span>Przeciwnik</span>
        </Label>
        <Label>
          <input type="radio" name="setup-first" value="1" checked={setupFirst === 1} onChange={pickBot} />
          <span>Bot</span>
        </Label>
      </div>
    </div>
  );
};

interface FieldsProps {
  setupBot: string;
  bots: BotOption[];
  setupFirst: number;
  onBotChange: (value: string) => void;
  onFirstChange: (value: number) => void;
}

export const Fields = ({ setupBot, bots, setupFirst, onBotChange, onFirstChange }: FieldsProps) => (
  <div className="setup-fields">
    <BotField setupBot={setupBot} bots={bots} onBotChange={onBotChange} />
    <FirstPlayerField setupFirst={setupFirst} onFirstChange={onFirstChange} />
  </div>
);

export const RoundNote = ({ round, firstPlayer }: { round: number; firstPlayer: number }) => {
  const starter = firstPlayer === 1 ? "Bot" : "Przeciwnik";
  return (
    <div className="round-note">
      <span>Runda {round}</span>
      <span>Zaczyna: {starter}</span>
    </div>
  );
};
