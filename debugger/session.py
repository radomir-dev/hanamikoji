"""Interactive debug session: rules, human commands and one bot process."""
from __future__ import annotations

import copy
import time

from hanamikoji.debug_game import BOT, HUMAN, DebugGame, trivial_offer_choice, validate_bot_hand
from hanamikoji.protocol import BotError, BotProcess
from hanamikoji.validation import IllegalMove

from .auto import settle
from .snapshot import build_snapshot, offer_payload
class CommandError(Exception):
    pass

class DebugSession:
    def __init__(self, bot_spec: dict, cwd: str, hand: object, first_player: int = HUMAN, timeout: float = 2.0):
        if first_player not in (HUMAN, BOT):
            raise CommandError("first player must be 0 (human) or 1 (bot)")
        try:
            formatted = validate_bot_hand(hand)
        except IllegalMove as exc:
            raise CommandError(str(exc)) from exc
        self.spec = dict(bot_spec)
        self.cwd = cwd
        self.timeout = float(self.spec.get("timeout", timeout))
        self.bot_version = ""
        self.proc: BotProcess | None = None
        self.error: str | None = None
        self.log: list[dict] = []
        self._next_log_id = 1
        self.commands, self.notice = [], None
        self._config = {"bot_spec": dict(bot_spec), "cwd": cwd, "hand": list(formatted), "first_player": first_player, "timeout": timeout}
        self.game = DebugGame(first_player=first_player)
        try:
            self._launch_bot()
            self.game.setup_round(formatted)
        except BotError as exc:
            self._fail(f"bot start: {exc}")
    @property
    def phase(self) -> str:
        if self.error is not None:
            return "error"
        if self.game.winner is not None:
            return "game_over"
        kind, seat = self.game.waiting
        if kind == "setup":
            return "setup"
        if kind == "reveal":
            return "reveal_secret"
        if kind == "draw":
            return "bot_draw"
        if kind == "choice":
            return "human_choice" if seat == HUMAN else "bot_choice"
        return "human_action" if seat == HUMAN else "bot_action"
    def _launch_bot(self) -> None:
        proc = BotProcess(self.spec["name"], self.spec["command"], self.cwd, self.timeout)
        self.proc = proc
        proc.start()
        self.bot_version = proc.version
    def _bot_info(self) -> dict:
        return {"name": self.spec["name"], "version": self.bot_version,
                "language": self.spec.get("language", ""), "source": self.spec.get("source", "")}
    def snapshot(self) -> dict:
        data = build_snapshot(self.game, bot=self._bot_info(), phase=self.phase, log=self.log, error=self.error, timeout=self.timeout)
        return {**data, "notice": self.notice, "can_undo": bool(self.commands)}
    def _record(self, name: str, payload: object) -> None:
        self.commands.append((name, copy.deepcopy(payload)))
        self.notice = None
    def undo(self) -> "DebugSession":
        from .history import undo_session
        return undo_session(self)
    def _fail(self, message: str) -> None:
        self.error = message
        if self.proc is not None:
            self.proc.close()
            self.proc = None
    def _finish_game(self) -> None:
        if self.proc is not None:
            payload = {"winner_seat": self.game.winner, "reason": "normal", "score": [self.game.score(HUMAN), self.game.score(BOT)]}
            self.proc.finish(payload)
            self.proc = None
    def close(self) -> None:
        if self.proc is not None:
            self.proc.close()
            self.proc = None
    def _ask_bot(self, kind: str, state: dict, offer: dict | None = None) -> tuple[dict, dict | None]:
        entry = {"id": self._next_log_id, "kind": kind, "state": state, "offer": offer, "reply": None, "result": None, "latency_ms": None, "error": None}
        self._next_log_id += 1
        self.log.append(entry)
        if self.proc is None:
            entry["error"] = "bot process is not running"
            self._fail(f"bot {kind}: bot process is not running")
            return entry, None
        payload = {"state": state}
        if offer is not None:
            payload["offer"] = offer
        expected = "action" if kind == "choose_action" else "choice"
        started = time.perf_counter()
        try:
            reply = self.proc.request(kind, payload, expected)
        except BotError as exc:
            entry["latency_ms"] = round((time.perf_counter() - started) * 1000, 1)
            entry["error"] = str(exc)
            self._fail(f"bot {kind}: {exc}")
            return entry, None
        entry["latency_ms"] = round((time.perf_counter() - started) * 1000, 1)
        entry["reply"] = reply
        return entry, reply
    def _record_illegal(self, entry: dict, exc: IllegalMove) -> None:
        entry["error"] = str(exc)
        self._fail(f"bot illegal move: {exc}")
    def _check_winner(self) -> None:
        if self.game.winner is not None:
            self._finish_game()
    def _settle(self) -> None:
        if self.error is not None:
            return
        self.notice = settle(self.game) or self.notice
        self._check_winner()
    def choose_draw(self, card: object) -> None:
        if self.phase != "bot_draw":
            raise CommandError("bot is not drawing right now")
        try:
            self.game.supply_bot_draw(card)
        except IllegalMove as exc:
            raise CommandError(str(exc)) from exc
        self._record("draw", card)
    def calculate_bot_action(self, _payload: object = None) -> None:
        if self.phase != "bot_action":
            raise CommandError("the bot is not waiting to calculate a move")
        self._record("calculate", None)
        entry, reply = self._ask_bot("choose_action", self.game.view(BOT))
        if reply is None:
            return
        action = reply.get("action")
        entry["result"] = action
        try:
            self.game.apply_action(BOT, action)
        except IllegalMove as exc:
            self._record_illegal(entry, exc)
            return
        self._settle()
    def submit_action(self, action: object) -> None:
        if self.phase != "human_action":
            raise CommandError("it is not the human's action right now")
        name = action.get("action") if isinstance(action, dict) else None
        hidden = name == "secret" and "card" not in action or name == "trade_off" and "cards" not in action
        try:
            if hidden:
                self.game.apply_hidden_action(HUMAN, name)
                self._record("action", {"action": name})
                self._settle()
                return
            self.game.apply_action(HUMAN, action)
        except IllegalMove as exc:
            raise CommandError(str(exc)) from exc
        self._record("action", action)
        if self.game.pending is None or trivial_offer_choice(self.game.pending) is not None:
            self._settle()
            return
        offer = offer_payload(self.game.pending)
        entry, reply = self._ask_bot("respond_offer", self.game.view(BOT), offer)
        if reply is None:
            return
        choice = reply.get("choice")
        entry["result"] = choice
        try:
            self.game.apply_choice(BOT, choice)
        except IllegalMove as exc:
            self._record_illegal(entry, exc)
            return
        self._settle()
    def submit_choice(self, choice: object) -> None:
        if self.phase != "human_choice":
            raise CommandError("there is no bot offer to answer")
        try:
            self.game.apply_choice(HUMAN, choice)
        except IllegalMove as exc:
            raise CommandError(str(exc)) from exc
        self._record("choice", choice)
        self._settle()
    def submit_reveal(self, card: object) -> None:
        if self.phase != "reveal_secret":
            raise CommandError("there is no hidden secret to reveal")
        try:
            self.game.reveal_secret(card)
        except IllegalMove as exc:
            raise CommandError(str(exc)) from exc
        self._record("reveal", card)
        self._settle()
    def submit_bot_hand(self, cards: object) -> None:
        if self.phase != "setup":
            raise CommandError("the bot hand can only be set between rounds")
        try:
            self.game.setup_round(cards)
        except IllegalMove as exc:
            raise CommandError(str(exc)) from exc
        self._record("hand", cards)
        self._settle()
