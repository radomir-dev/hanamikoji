export type Card = number;
export type Seat = 0 | 1;
export type PlayerSide = "human" | "bot";
export type ActionName = "secret" | "trade_off" | "gift" | "competition";
export type Phase =
  | "setup"
  | "bot_draw"
  | "bot_action"
  | "bot_decision"
  | "human_action"
  | "human_choice"
  | "reveal_secret"
  | "game_over"
  | "error";
export type HistoryMode = "push" | "replace";

export interface CardInfo {
  value: number;
  color: string;
  item: string;
  flag?: string;
}

export interface BotOption {
  name: string;
  language: string;
  source: string;
}

export interface SessionBot {
  name: string;
  version: string;
}

export interface BoxCandidate {
  card: Card;
  percent: number;
  count: number;
}

export interface BoxView {
  total: number;
  candidates: BoxCandidate[];
}

export interface BoxState {
  bot: BoxView;
  opponent: BoxView;
}

export interface HiddenGroup {
  key: string;
  capacity: number;
  expected: number[];
  probabilities: number[];
}

export interface HiddenStats {
  total: number;
  groups: HiddenGroup[];
}

export interface GiftOffer {
  kind: "gift";
  cards: (Card | null)[];
  active?: PlayerSide;
}

export interface CompetitionOffer {
  kind: "competition";
  groups: (Card | null)[][];
  active?: PlayerSide;
}

export type Offer = GiftOffer | CompetitionOffer;

export interface ActionPayload {
  action?: string;
  card?: Card | null;
  cards?: (Card | null)[];
  groups?: (Card | null)[][];
}

export interface HistoryEntry {
  seat: number;
  action: ActionName;
  cards?: (Card | null)[];
  groups?: (Card | null)[][];
  choice?: number | null;
}

export interface LogFields {
  offer: Offer | null;
  latency_ms: number | null;
  error: string | null;
}

export type LogEntry =
  | ({ kind: "choose_action"; result: ActionPayload | null } & LogFields)
  | ({ kind: "respond_offer"; result: number | null } & LogFields);

export type LogSummaryEntry =
  | { kind: "choose_action"; result: ActionPayload | null; offer?: Offer | null; error?: string | null }
  | { kind: "respond_offer"; result: number | null; offer?: Offer | null; error?: string | null };

export type BotDecision =
  | { kind: "action"; action: ActionPayload }
  | { kind: "choice"; choice: number; forced: boolean }
  | { kind: "auto_offer" };

export interface SessionSnapshot {
  phase: Phase;
  bot: SessionBot;
  timeout_s: number;
  round: number;
  first_player: Seat;
  active_player: Seat | null;
  marks: number[];
  score: [number, number];
  geishas: [number, number];
  public: Record<PlayerSide, number[]>;
  hands: Record<PlayerSide, Card[]>;
  hand_counts: Record<PlayerSide, number>;
  secrets: Record<PlayerSide, Card | null>;
  discards: Record<PlayerSide, Card[]>;
  unknown: { secret: boolean; trade_off: number };
  box: BoxState;
  hidden: HiddenStats | null;
  used: Record<PlayerSide, ActionName[]>;
  available_actions: ActionName[];
  pending: Offer | null;
  bot_decision: BotDecision | null;
  history: HistoryEntry[];
  winner: number | null;
  log: LogEntry[];
  error: string | null;
  notice: string | null;
  can_undo: boolean;
  state: string;
}

export interface SessionResponse {
  session: SessionSnapshot;
}

export interface BotsResponse {
  bots: BotOption[];
}

export interface ApiOptions {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
}

export interface UiState {
  selectedAction: string | null;
  selectedCards: Card[];
  offerChoice: number | null;
  drawChoice: number | null;
  busy: boolean;
  busyText: string;
  actionError: string;
}

export interface DebuggerHandlers {
  handlePickAction: (name: ActionName) => void;
  handleAddCard: (card: Card) => void;
  handleRemoveSelected: (index: number) => void;
  handleClearSelection: () => void;
  handleSubmitAction: () => void;
  handleDrawCard: (card: Card) => void;
  handleConfirmDraw: () => void;
  handleCalculateBot: () => void;
  handleConfirmBotDecision: () => void;
  handlePickOffer: (index: number) => void;
  handleConfirmOffer: () => void;
  handleRevealCard: (card: Card) => void;
  handleUndo: () => void;
  handleNewGame: () => void;
}

export interface DebuggerActions {
  handleAddHandCard: (card: Card) => void;
  handleRemoveHandCard: (index: number) => void;
  handleStartGame: () => void;
  handleNewGame: () => void;
  handleBotChange: (value: string) => void;
  handleFirstChange: (value: number) => void;
  handlers: DebuggerHandlers;
}

export interface PromptProps {
  session: SessionSnapshot;
  ui: UiState;
  handlers: DebuggerHandlers;
}

export type PromptBodyProps = Pick<PromptProps, "session" | "handlers">;
