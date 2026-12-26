import type { CardInfo } from "../components/cards.tsx";

export type Mode = "before" | "after";
export type Selection = string;
export type PlayerId = string;

export interface Player {
  id: PlayerId;
  name: string;
}

export interface ReviewActionInfo {
  key: string;
  label: string;
}

export interface GiftOffer {
  kind: "gift";
  cards: number[];
  offerer: PlayerId;
}

export interface CompetitionOffer {
  kind: "competition";
  groups: number[][];
  offerer: PlayerId;
}

export type PendingOffer = GiftOffer | CompetitionOffer;

export interface SecretAction {
  action: "secret";
  card: number;
}

export interface TradeOffAction {
  action: "trade_off";
  cards: number[];
}

export interface GiftAction {
  action: "gift";
  cards: number[];
}

export interface CompetitionAction {
  action: "competition";
  groups: number[][];
}

export type GameAction = SecretAction | TradeOffAction | GiftAction | CompetitionAction;

export interface ActionMove {
  action: GameAction;
  choice?: undefined;
  cards?: undefined;
}

export interface ChoiceMove {
  action?: undefined;
  choice: number;
  cards?: number[];
}

export type Move = ActionMove | ChoiceMove;

export interface TruthSnapshot {
  marks: number[];
  score: [number, number];
  geishas: [number, number];
  public: [number[], number[]];
  hands: [number[], number[]];
  secrets: [number | null, number | null];
  discards: [number[], number[]];
  used: [string[], string[]];
  pending: PendingOffer | null;
  deck_remaining: number;
  removed: number;
}

export interface OpponentHidden {
  secret: boolean;
  discards: number;
}

export interface PlayerView {
  active_player: number;
  geisha_owner: number[];
  score: [number, number];
  hand: number[];
  secret: number | null;
  discards: number[];
  public: [number[], number[]];
  actions_used: [string[], string[]];
  draw_pile_remaining: number;
  unseen_counts: number[];
  pending: PendingOffer | null;
  hand_counts: [number, number];
  opponent_hidden: OpponentHidden;
  secrets_revealed: boolean;
  revealed_secrets: (number | null)[] | null;
}

export interface Snapshot {
  views: Record<PlayerId, PlayerView>;
  truth: TruthSnapshot;
  revealed: boolean;
}

interface StepBase {
  index: number;
  round: number;
  actor: PlayerId | null;
  before: Snapshot | null;
  after: Snapshot;
}

export interface RoundStartStep extends StepBase {
  kind: "round_start";
}

export interface DrawStep extends StepBase {
  kind: "draw";
  card: number;
}

export interface ActionStep extends StepBase {
  kind: "action";
  action: GameAction;
}

export interface ResponseStep extends StepBase {
  kind: "response";
  choice: number;
  chosen_cards: number[];
}

export interface ScoreStep extends StepBase {
  kind: "score";
  revealed_secrets?: (number | null)[] | null;
}

export type Step = RoundStartStep | DrawStep | ActionStep | ResponseStep | ScoreStep;

export type Verdict = "best" | "neutral" | "worse";

export interface EvalEntry {
  move: Move;
  win_probability: number;
}

export interface Decision {
  step_index: number;
  actual_move: Move;
  best_move: Move;
  actual_win_probability: number;
  best_win_probability: number;
  delta_pp: number;
  average_win_probability: number;
  vs_average_pp: number;
  verdict: Verdict;
  paired_stderr_pp: number;
  samples: number;
  rollouts: number;
  candidates: number;
  top?: EvalEntry[];
}

export interface Evaluation {
  player: PlayerId;
  player_name: string;
  method: string;
  samples: number;
  rollouts: number;
  seed: number;
  decisions: Decision[];
}

export interface ReviewData {
  players: [Player, Player];
  hero: PlayerId;
  cards: CardInfo[];
  actions: ReviewActionInfo[];
  steps: Step[];
  evaluation?: Evaluation | null;
  source?: string;
}

export interface SeatProjection {
  seenHand: boolean;
  hand: number[] | null;
  handCount: number;
  seenDiscards: boolean;
  discards: number[];
  hiddenDiscards: number;
  used: string[];
  secret: number | "?" | null;
}

export interface TruthProjection {
  truth: true;
  marks: number[];
  score: [number, number];
  geishas: [number, number];
  public: [number[], number[]];
  pending: PendingOffer | null;
  handCounts: number[];
  deckRemaining: number;
  removed: number;
  seat: (seat: number) => SeatProjection;
}

export interface ViewProjection {
  truth: false;
  marks: number[];
  score: [number, number];
  geishas: [number, number];
  public: [number[], number[]];
  pending: PendingOffer | null;
  handCounts: [number, number];
  deckRemaining: number;
  unseen?: number[];
  opponentHidden?: OpponentHidden;
  otherSeat: number;
  activePlayer: number;
  seat: (seat: number) => SeatProjection;
}

export type Projection = TruthProjection | ViewProjection;

export interface StepDescription {
  title: string;
  detail: string;
}
