import type { Action } from "../engine/types.ts";

export interface UctMctsOptions {
  iterations?: number;
  budgetMs?: number;
  exploration?: number;
  seed?: number | bigint;
}

export interface UctMctsBotOptions extends UctMctsOptions {
  name?: string;
  version?: string;
}

export interface ActionMove {
  kind: "action";
  action: Action;
}

export interface ChoiceMove {
  kind: "choice";
  choice: number;
}

export type UctMove = ActionMove | ChoiceMove;

export interface SearchMove {
  move: UctMove;
  key: string;
}

export interface UctNode {
  move: UctMove | null;
  parent: UctNode | null;
  children: Map<string, UctNode>;
  visits: number;
  sum: number;
}

export interface SearchResult {
  move: UctMove | null;
  iterations: number;
}
