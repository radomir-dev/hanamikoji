import type { BotOption } from "./types.ts";

interface BotFieldProps {
  setupBot: string;
  bots: BotOption[];
  onBotChange: (value: string) => void;
}

const BotField = ({ setupBot, bots, onBotChange }: BotFieldProps) => {
  const selected = bots.find((bot) => bot.name === setupBot);
  return (
    <div className="field-group">
      <label className="field-label" htmlFor="bot-select">
        Bot
      </label>
      <select
        id="bot-select"
        className="select"
        value={setupBot}
        onChange={(event) => {
          onBotChange(event.target.value);
        }}
      >
        {bots.map((bot) => (
          <option key={bot.name} value={bot.name}>
            {bot.name}
            {bot.language ? ` — ${bot.language}` : ""}
          </option>
        ))}
      </select>
      {selected && selected.source ? <p className="bot-source">{selected.source}</p> : null}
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
        <label>
          <input type="radio" name="setup-first" value="0" checked={setupFirst === 0} onChange={pickOpponent} />
          <span>Przeciwnik</span>
        </label>
        <label>
          <input type="radio" name="setup-first" value="1" checked={setupFirst === 1} onChange={pickBot} />
          <span>Bot</span>
        </label>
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
