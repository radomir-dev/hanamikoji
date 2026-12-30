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
        opponent_spec: dict | None = None,
    ):
        if first_player not in (0, 1):
            raise PlayError("first_player must be 0 (human) or 1 (bot)")
        self.mode = "bots" if opponent_spec is not None else "human"
        self.spec = dict(bot_spec)
        self.opponent_spec = dict(opponent_spec) if opponent_spec is not None else None
        self.cwd = cwd
        self.timeout = timeout
        self.store_dir = store_dir
        self.seed = seed if seed is not None else random.SystemRandom().randrange(1, 2**31)
        self.proc: BotProcess | None = None
        self.opponent_proc: BotProcess | None = None
        self.bot_version = ""
        self.opponent_version = ""
        self.error: str | None = None
        self.bot_decisions: list[dict] = []
        self.raw_log: dict | None = None
        self.log_id: str | None = None
        game_first = HUMAN if first_player == 0 else BOT
        self.match_first_player = game_first
        self.proc, self.bot_version = self._start_process(self.spec)
        if self.error is None and self.opponent_spec is not None:
            self.opponent_proc, self.opponent_version = self._start_process(self.opponent_spec)
        if self.error is not None:
            self._close_procs()
        self.game = PlayGame(self.seed, first_player=game_first)
        self._advance()

    def _start_process(self, spec: dict) -> tuple[BotProcess | None, str]:
        timeout = float(spec.get("timeout", self.timeout))
        proc = BotProcess(spec["name"], spec["command"], self.cwd, timeout)
        try:
            proc.start()
        except BotError as exc:
            proc.close()
            self._fail(f"bot start: {exc}")
            return None, ""
        return proc, proc.version

    def _bot_info(self, seat: int = BOT) -> dict:
        if seat == HUMAN and self.opponent_spec is not None:
            spec, version = self.opponent_spec, self.opponent_version
        else:
            spec, version = self.spec, self.bot_version
        return {
            "name": spec["name"],
            "version": version,
            "language": spec.get("language", ""),
            "source": spec.get("source", ""),
        }

    def _offer(self) -> dict | None:
        pending = self.game.pending
        if pending is None:
            return None
        if pending["kind"] == "gift":
            return {"kind": "gift", "cards": list(pending["cards"])}
        return {"kind": "competition", "groups": [list(group) for group in pending["groups"]]}

    def _ask_bot(self, kind: str, expected: str, offer: dict | None = None, seat: int = BOT) -> dict | None:
        proc = self.opponent_proc if seat == HUMAN else self.proc
        if proc is None:
            self._fail("bot process is not running")
            return None
        payload = {"state": self.game.view(seat)}
        if offer is not None:
            payload["offer"] = offer
        started = time.perf_counter()
        record = {"kind": kind, "round": self.game.round + 1, "offer": offer}
        if self.mode == "bots":
            record["seat"] = seat
        self.bot_decisions.append(record)
        try:
            reply = proc.request(kind, payload, expected)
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
        self._close_procs()

    def _close_procs(self) -> None:
        for proc in (self.proc, self.opponent_proc):
            if proc is not None:
                proc.close()
        self.proc = None
        self.opponent_proc = None

    def _finish_bots(self) -> None:
        payload = {
            "winner_seat": self.game.winner,
            "reason": "normal",
            "score": [self.game.score(0), self.game.score(1)],
        }
        for proc in (self.proc, self.opponent_proc):
            if proc is not None:
                proc.finish(payload)
        self.proc = None
        self.opponent_proc = None

    def _save_log(self) -> None:
        if self.raw_log is not None or self.log_id is not None:
            return
        opponent = self._bot_info(HUMAN) if self.mode == "bots" else None
        raw = build_raw_log(
            self.game, self._bot_info(), self.bot_decisions, self.game.winner, error=self.error, opponent=opponent
        )
        self.raw_log = raw
        try:
            saved = save_log(raw, self.store_dir)
            self.log_id = saved["id"]
        except Exception as exc:  # noqa: BLE001 - saving must not break the game
            self.error = f"cannot save log: {exc}"

    def _bot_step(self, seat: int) -> None:
        kind = self.game.waiting[0]
        if kind == "action":
            reply = self._ask_bot("choose_action", "action", seat=seat)
            if reply is None:
                return
            try:
                self.game.apply_action(seat, reply.get("action"))
            except IllegalMove as exc:
                self._fail(f"bot illegal move: {exc}")
        elif kind == "choice":
            offer = self._offer()
            reply = self._ask_bot("respond_offer", "choice", offer, seat=seat)
            if reply is None:
                return
            try:
                self.game.apply_choice(seat, reply.get("choice"))
            except IllegalMove as exc:
                self._fail(f"bot illegal move: {exc}")
        else:
            self._fail(f"unexpected game state: {kind}")

    def _finish_if_over(self) -> None:
        if self.game.winner is not None:
            self._finish_bots()
            self._save_log()

    def _advance(self) -> None:
        if self.mode == "bots":
            self._finish_if_over()
            return
        while self.error is None and self.game.winner is None and self.game.waiting is not None:
            kind, seat = self.game.waiting
            if kind == "round_end" or seat == HUMAN:
                break
            self._bot_step(seat)
        self._finish_if_over()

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
        if self.mode == "bots":
            return "bot_turn"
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

    def _spectator_history(self) -> list[dict]:
        entries = copy.deepcopy(self.game.view(HUMAN)["round_history"])
        for entry in entries:
            if entry.get("seat") == HUMAN and entry.get("action") in ("secret", "trade_off"):
                entry["cards"] = [None] * len(entry.get("cards", []))
        return entries

    def _spectator_reveal(self) -> dict:
        game = self.game
        return {
            "hands": [sorted(game.hands[BOT]), sorted(game.hands[HUMAN])],
            "secrets": list(game.secrets),
            "discards": [sorted(game.discards[BOT]), sorted(game.discards[HUMAN])],
            "history": copy.deepcopy(game.history),
        }

    def snapshot(self) -> dict:
        game = self.game
        phase = self.phase()
        pending = self._offer()
        revealed = list(game.secrets) if phase in ("round_end", "game_over") else None
        active = self._active_player()
        first_player = 0 if game.first_player == HUMAN else 1
        match_first = 0 if self.match_first_player == HUMAN else 1
        hidden = self.mode == "bots"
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
            "mode": self.mode,
            "phase": phase,
            "bot": self._bot_info(),
            "opponent": self._bot_info(HUMAN) if hidden else None,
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
            "hand": [] if hidden else sorted(game.hands[HUMAN]),
            "drawn_card": None if hidden or game.waiting != ("action", HUMAN) else game._drawn,
            "secret": None if hidden else game.secrets[HUMAN],
            "discards": [] if hidden else sorted(game.discards[HUMAN]),
            "revealed_secrets": revealed,
            "used": {"human": sorted(game.used[HUMAN]), "bot": sorted(game.used[BOT])},
            "available_actions": [] if hidden else sorted(set(ACTIONS) - game.used[HUMAN]),
            "hand_counts": {"human": len(game.hands[HUMAN]), "bot": len(game.hands[BOT])},
            "pending": pending,
            "history": self._spectator_history() if hidden else copy.deepcopy(game.view(HUMAN)["round_history"]),
            "spectator": self._spectator_reveal() if hidden else None,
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

    def step(self) -> dict:
        if self.mode != "bots":
            raise PlayError("single-step advance requires a bots game")
        if self.phase() != "bot_turn":
            raise PlayError("no bot move pending")
        self._bot_step(self.game.waiting[1])
        self._finish_if_over()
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
        self._close_procs()
