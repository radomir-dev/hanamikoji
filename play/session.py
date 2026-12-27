"""Interactive normal game session between one human and one bot process."""
from __future__ import annotations

import copy
import random
import time
from urllib.parse import quote

from hanamikoji.cards import ACTIONS
from hanamikoji.codec import encode_json
from hanamikoji.protocol import BotError, BotProcess
from hanamikoji.validation import IllegalMove
from review.store import save_log

from .game import BOT, HUMAN, PlayGame
from .log import build_raw_log


class PlayError(Exception):
    pass


class PlaySession:
    def __init__(
        self,
        bot_spec: dict,
        cwd: str,
        first_player: int = HUMAN,
        timeout: float = 2.0,
        seed: int | None = None,
        store_dir=None,
    ):
        if first_player not in (0, 1):
            raise PlayError("first_player must be 0 (human) or 1 (bot)")
        self.spec = dict(bot_spec)
        self.cwd = cwd
        self.timeout = float(self.spec.get("timeout", timeout))
        self.store_dir = store_dir
        self.seed = seed if seed is not None else random.SystemRandom().randrange(1, 2**31)
        self.proc: BotProcess | None = None
        self.bot_version = ""
        self.error: str | None = None
        self.bot_decisions: list[dict] = []
        self.raw_log: dict | None = None
        self.log_id: str | None = None
        game_first = HUMAN if first_player == 0 else BOT
        self.match_first_player = game_first
        self.proc = BotProcess(self.spec["name"], self.spec["command"], cwd, self.timeout)
        try:
            self.proc.start()
            self.bot_version = self.proc.version
        except BotError as exc:
            self.error = f"bot start: {exc}"
            self.proc.close()
            self.proc = None
        self.game = PlayGame(self.seed, first_player=game_first)
        self._advance()

    def _bot_info(self) -> dict:
        return {
            "name": self.spec["name"],
            "version": self.bot_version,
            "language": self.spec.get("language", ""),
            "source": self.spec.get("source", ""),
        }

    def _offer(self) -> dict | None:
        pending = self.game.pending
        if pending is None:
            return None
        if pending["kind"] == "gift":
            return {"kind": "gift", "cards": list(pending["cards"])}
        return {"kind": "competition", "groups": [list(group) for group in pending["groups"]]}

    def _ask_bot(self, kind: str, expected: str, offer: dict | None = None) -> dict | None:
        if self.proc is None:
            self._fail("bot process is not running")
            return None
        payload = {"state": self.game.view(BOT)}
        if offer is not None:
            payload["offer"] = offer
        started = time.perf_counter()
        record = {"kind": kind, "round": self.game.round + 1, "offer": offer}
        self.bot_decisions.append(record)
        try:
            reply = self.proc.request(kind, payload, expected)
        except BotError as exc:
            record["latency_ms"] = round((time.perf_counter() - started) * 1000, 1)
            record["error"] = str(exc)
            self._fail(f"bot {kind}: {exc}")
            return None
        record["latency_ms"] = round((time.perf_counter() - started) * 1000, 1)
        record["reply"] = copy.deepcopy(reply)
        return reply

    def _fail(self, message: str) -> None:
        self.error = message
        if self.proc is not None:
            self.proc.close()
            self.proc = None

    def _finish_bot(self) -> None:
        if self.proc is not None:
            self.proc.finish(
                {
                    "winner_seat": self.game.winner,
                    "reason": "normal",
                    "score": [self.game.score(0), self.game.score(1)],
                }
            )
            self.proc = None

    def _save_log(self) -> None:
        if self.raw_log is not None or self.log_id is not None:
            return
        raw = build_raw_log(self.game, self._bot_info(), self.bot_decisions, self.game.winner, error=self.error)
        self.raw_log = raw
        try:
            saved = save_log(raw, self.store_dir)
            self.log_id = saved["id"]
        except Exception as exc:  # noqa: BLE001 - saving must not break the game
            self.error = f"cannot save log: {exc}"

    def _advance(self) -> None:
        while self.error is None and self.game.winner is None and self.game.waiting is not None:
            kind, seat = self.game.waiting
            if kind == "round_end" or seat == HUMAN:
                break
            if kind == "action":
                reply = self._ask_bot("choose_action", "action")
                if reply is None:
                    break
                try:
                    self.game.apply_action(BOT, reply.get("action"))
                except IllegalMove as exc:
                    self._fail(f"bot illegal move: {exc}")
            elif kind == "choice":
                offer = self._offer()
                reply = self._ask_bot("respond_offer", "choice", offer)
                if reply is None:
                    break
                try:
                    self.game.apply_choice(BOT, reply.get("choice"))
                except IllegalMove as exc:
                    self._fail(f"bot illegal move: {exc}")
            else:
                self._fail(f"unexpected game state: {kind}")
        if self.game.winner is not None:
            self._finish_bot()
            self._save_log()

    def phase(self) -> str:
        if self.error is not None:
            return "error"
        if self.game.winner is not None:
            return "game_over"
        if self.game.waiting is None:
            return "game_over"
        kind, seat = self.game.waiting
        if kind == "round_end":
            return "round_end"
        if seat == HUMAN:
            return "human_choice" if kind == "choice" else "human_action"
        return "bot_turn"

    def _active_player(self) -> int | None:
        if self.game.winner is not None or self.game.waiting is None:
            return None
        if self.game.waiting[0] == "round_end":
            return None
        active = self.game.first_player ^ (self.game.turns_taken % 2)
        return 0 if active == HUMAN else 1

    def snapshot(self) -> dict:
        game = self.game
        phase = self.phase()
        pending = self._offer()
        revealed = list(game.secrets) if phase in ("round_end", "game_over") else None
        active = self._active_player()
        first_player = 0 if game.first_player == HUMAN else 1
        match_first = 0 if self.match_first_player == HUMAN else 1
        log = None
        if self.log_id is not None and self.raw_log is not None:
            token = encode_json(self.raw_log)
            log = {
                "id": self.log_id,
                "human_won": game.winner == HUMAN,
                "download_url": "/api/play/log",
                "review_url": f"/reviewer?log={quote(token, safe='')}",
            }
        return {
            "phase": phase,
            "bot": self._bot_info(),
            "seed": self.seed,
            "round": game.round + 1,
            "first_player": first_player,
            "match_first_player": match_first,
            "active_player": active,
            "turns_taken": game.turns_taken,
            "marks": list(game.marks),
            "score": {"human": game.score(HUMAN), "bot": game.score(BOT)},
            "geishas": {"human": game.geisha_count(HUMAN), "bot": game.geisha_count(BOT)},
            "public": {"human": list(game.public[HUMAN]), "bot": list(game.public[BOT])},
            "hand": sorted(game.hands[HUMAN]),
            "drawn_card": game._drawn if game.waiting == ("action", HUMAN) else None,
            "secret": game.secrets[HUMAN],
            "discards": sorted(game.discards[HUMAN]),
            "revealed_secrets": revealed,
            "used": {"human": sorted(game.used[HUMAN]), "bot": sorted(game.used[BOT])},
            "available_actions": sorted(set(ACTIONS) - game.used[HUMAN]),
            "hand_counts": {"human": len(game.hands[HUMAN]), "bot": len(game.hands[BOT])},
            "pending": pending,
            "history": copy.deepcopy(game.view(HUMAN)["round_history"]),
            "winner": None
            if game.winner is None
            else ("human" if game.winner == HUMAN else "bot" if game.winner == BOT else "draw"),
            "error": self.error,
            "log": log,
        }

    def submit_action(self, action: object) -> dict:
        if self.phase() != "human_action":
            raise PlayError("it is not the human's action right now")
        try:
            self.game.apply_action(HUMAN, action)
        except IllegalMove as exc:
            raise PlayError(str(exc)) from exc
        self._advance()
        return self.snapshot()

    def submit_choice(self, choice: object) -> dict:
        if self.phase() != "human_choice":
            raise PlayError("there is no bot offer to answer")
        try:
            self.game.apply_choice(HUMAN, choice)
        except IllegalMove as exc:
            raise PlayError(str(exc)) from exc
        self._advance()
        return self.snapshot()

    def next_round(self) -> dict:
        if self.phase() != "round_end":
            raise PlayError("the round is not finished")
        try:
            self.game.next_round()
        except IllegalMove as exc:
            raise PlayError(str(exc)) from exc
        self._advance()
        return self.snapshot()

    def log_payload(self) -> dict | None:
        return self.raw_log

    def close(self) -> None:
        if self.proc is not None:
            self.proc.close()
            self.proc = None
