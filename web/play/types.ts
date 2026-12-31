export type Card = number;
export type ActionName = "secret" | "trade_off" | "gift" | "competition";

export interface PlayBotOption {
  name: string;
  language: string;
  source: string;
  wins: number | null;
  games: number | null;
}

export interface PlayBot {
  name: string;
  version: string;
  language: string;
  source: string;
}

export type PlayOffer = { kind: "gift"; cards: number[] } | { kind: "competition"; groups: number[][] };

export interface PlayHistoryEntry {
  seat: number;
  action: ActionName;
  cards?: (number | null)[];
  groups?: (number | null)[][];
  choice?: number | null;
}

export interface PlayRoundHistory {
  round: number;
  entries: PlayHistoryEntry[];
}

export interface PlayLogInfo {
  id: string;
  human_won: boolean;
  download_url: string;
  file_name: string;
  review_url: string;
}

export interface PlaySpectator {
  hands: number[][];
  secrets: (number | null)[];
  discards: number[][];
  history: PlayHistoryEntry[];
  match_history: PlayRoundHistory[];
}

export type PlayPhase = "bot_turn" | "human_action" | "human_choice" | "round_end" | "game_over" | "error";
export type PlayMode = "human" | "bots";

export interface PlaySnapshot {
  mode: PlayMode;
  phase: PlayPhase;
  bot: PlayBot;
  opponent: PlayBot | null;
  seed: number;
  round: number;
  first_player: 0 | 1;
  match_first_player: 0 | 1;
  active_player: 0 | 1 | null;
  turns_taken: number;
  marks: number[];
  highlighted_geisha?: number | null;
  score: { human: number; bot: number };
  geishas: { human: number; bot: number };
  public: { human: number[]; bot: number[] };
  hand: number[];
  drawn_card: number | null;
  secret: number | null;
  discards: number[];
  revealed_secrets: (number | null)[] | null;
  used: { human: ActionName[]; bot: ActionName[] };
  available_actions: ActionName[];
  hand_counts: { human: number; bot: number };
  pending: PlayOffer | null;
  history: PlayHistoryEntry[];
  match_history: PlayRoundHistory[];
  spectator: PlaySpectator | null;
  winner: "human" | "bot" | "draw" | null;
  error: string | null;
  log: PlayLogInfo | null;
}

export interface PlayResponse {
  session: PlaySnapshot;
}

export interface BotsResponse {
  bots: PlayBotOption[];
}
