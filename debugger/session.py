"""Interactive debug session: rules, human commands and one bot process."""
from __future__ import annotations

import copy
import time
from collections import deque

from hanamikoji.debug_game import BOT, HUMAN, DebugGame, trivial_offer_choice, validate_bot_hand
from hanamikoji.protocol import BotError, BotProcess
from hanamikoji.validation import IllegalMove

from .auto import settle
from .snapshot import build_snapshot, offer_payload
from hanamikoji.codec import encode_json
class CommandError(Exception):
    pass

class DebugSession:
    def __init__(self, bot_spec: dict, cwd: str, hand: object, first_player: int = HUMAN, timeout: float = 2.0,
                 launch_bot: bool = True):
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
        self.decision: dict | None = None
        self._replay_log: deque | None = None
        self._config = {"bot_spec": dict(bot_spec), "cwd": cwd, "hand": list(formatted), "first_player": first_player, "timeout": timeout}
        self.game = DebugGame(first_player=first_player)
        try:
            if launch_bot:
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
        if self.decision is not None:
            return "bot_decision"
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
    def state_dict(self) -> dict:
        return {
            "v": 1,
            "bot": self.spec["name"],
            "hand": list(self._config["hand"]),
            "first": self._config["first_player"],
            "bot_version": self.bot_version,
            "commands": [{"name": name, "payload": copy.deepcopy(payload)} for name, payload in self.commands],
            "log": [{"kind": entry["kind"], "reply": copy.deepcopy(entry["reply"]),
                     "latency_ms": entry["latency_ms"], "error": entry["error"],
                     "result": copy.deepcopy(entry["result"])} for entry in self.log],
            "notice": self.notice,
            "error": self.error,
        }

    def state_token(self) -> str:
        return encode_json(self.state_dict())

    def snapshot(self) -> dict:
        data = build_snapshot(self.game, bot=self._bot_info(), phase=self.phase, log=self.log, error=self.error, timeout=self.timeout)
        return {**data, "bot_decision": self._decision_payload(), "notice": self.notice, "can_undo": bool(self.commands), "state": self.state_token()}

    @classmethod
    def from_state(cls, bot_spec: dict, cwd: str, timeout: float, state: object) -> "DebugSession":
        from .history import COMMANDS
        if not isinstance(state, dict) or state.get("v") != 1:
            raise CommandError("unsupported session state")
        if state.get("bot") != bot_spec["name"]:
            raise CommandError("session state bot does not match")
        commands = state.get("commands")
        records = state.get("log")
        if not isinstance(commands, list) or not isinstance(records, list):
            raise CommandError("invalid session state")
        try:
            session = cls(bot_spec, cwd, state.get("hand"), state.get("first"), timeout, launch_bot=False)
        except (CommandError, IllegalMove) as exc:
            raise CommandError(f"cannot restore session: {exc}") from exc
        session._replay_log = deque(copy.deepcopy(records))
        for command in commands:
            if not isinstance(command, dict) or command.get("name") not in COMMANDS:
                raise CommandError("invalid session command")
            method = getattr(session, COMMANDS[command["name"]])
            try:
                method(copy.deepcopy(command.get("payload")))
            except (CommandError, IllegalMove, BotError) as exc:
                raise CommandError(f"cannot restore session: {exc}") from exc
        if session._replay_log:
            raise CommandError("session state has unused bot entries")
        slim = [{"kind": entry["kind"], "reply": copy.deepcopy(entry["reply"]),
                 "latency_ms": entry["latency_ms"], "error": entry["error"],
                 "result": copy.deepcopy(entry["result"])} for entry in session.log]
        if slim != records:
            raise CommandError("session state does not replay identically")
        session._replay_log = None
        session.notice = state.get("notice")
        session.error = state.get("error")
        session.bot_version = str(state.get("bot_version", "") or "")
        return session
    def _decision_payload(self) -> dict | None:
        if self.decision is None:
            return None
        return {key: copy.deepcopy(value) for key, value in self.decision.items() if key != "entry"}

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
        if self._replay_log is not None:
            if not self._replay_log:
                raise CommandError("session state has missing bot entry")
            recorded = self._replay_log.popleft()
            if recorded.get("kind") != kind:
                raise CommandError("session state has unexpected bot entry")
            entry = {"id": self._next_log_id, "kind": kind, "state": state, "offer": offer,
                     "reply": copy.deepcopy(recorded.get("reply")), "result": copy.deepcopy(recorded.get("result")),
                     "latency_ms": recorded.get("latency_ms"), "error": recorded.get("error")}
            self._next_log_id += 1
            self.log.append(entry)
            if entry["reply"] is None:
                message = entry["error"] or "bot reply missing"
                self._fail(f"bot {kind}: {message}")
                return entry, None
            return entry, entry["reply"]
        entry = {"id": self._next_log_id, "kind": kind, "state": state, "offer": offer, "reply": None, "result": None, "latency_ms": None, "error": None}
        self._next_log_id += 1
        self.log.append(entry)
        if self.proc is None and self.error is None:
            try:
                self._launch_bot()
            except BotError as exc:
                entry["error"] = str(exc)
                self._fail(f"bot start: {exc}")
                return entry, None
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
        if self.game.winner is None and self.game.waiting == ("choice", HUMAN):
            if trivial_offer_choice(self.game.pending) is not None:
                self.decision = {"kind": "auto_offer", "entry": None}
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
        self.decision = {"kind": "action", "action": copy.deepcopy(action), "entry": entry}
        if isinstance(action, dict) and action.get("action") in ("gift", "competition"):
            self._apply_decision()
    def confirm_bot_decision(self, _payload: object = None) -> None:
        if self.decision is None:
            raise CommandError("the bot has no decision to confirm")
        self._record("confirm", None)
        self._apply_decision()
    def _apply_decision(self) -> None:
        decision = self.decision
        self.decision = None
        entry = decision.get("entry")
        try:
            if decision["kind"] == "action":
                self.game.apply_action(BOT, decision["action"])
            elif decision["kind"] == "auto_offer":
                self.game.apply_choice(HUMAN, 0)
            else:
                self.game.apply_choice(BOT, decision["choice"])
        except IllegalMove as exc:
            if entry is None:
                raise CommandError(str(exc)) from exc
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
        if self.game.pending is None:
            self._settle()
            return
        if trivial_offer_choice(self.game.pending) is not None:
            self.decision = {"kind": "choice", "choice": 0, "forced": True, "entry": None}
            return
        offer = offer_payload(self.game.pending)
        entry, reply = self._ask_bot("respond_offer", self.game.view(BOT), offer)
        if reply is None:
            return
        choice = reply.get("choice")
        entry["result"] = choice
        self.decision = {"kind": "choice", "choice": choice, "forced": False, "entry": entry}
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
