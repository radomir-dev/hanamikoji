"""Undo by restarting the bot and replaying the recorded human commands."""
from __future__ import annotations

from .session import CommandError, DebugSession

COMMANDS = {
    "draw": "choose_draw",
    "calculate": "calculate_bot_action",
    "action": "submit_action",
    "choice": "submit_choice",
    "reveal": "submit_reveal",
    "hand": "submit_bot_hand",
}


def _replay(fresh: DebugSession, commands: list[tuple[str, object]]) -> None:
    for name, payload in commands:
        if fresh.phase == "error":
            return
        method = getattr(fresh, COMMANDS[name])
        try:
            method(payload)
        except CommandError:
            return


def undo_session(session: DebugSession) -> DebugSession:
    if not session.commands:
        raise CommandError("nie ma czego cofnąć")
    commands = list(session.commands[:-1])
    old_log = session.log
    config = session._config
    session.close()
    fresh = DebugSession(
        config["bot_spec"], config["cwd"], config["hand"],
        config["first_player"], config["timeout"],
    )
    _replay(fresh, commands)
    old_results = [(entry["kind"], entry.get("result")) for entry in old_log]
    new_results = [(entry["kind"], entry.get("result")) for entry in fresh.log]
    diverged = any(old != new for old, new in zip(old_results, new_results))
    if fresh.error is not None:
        fresh.notice = f"Cofnięto, ale bot zgłosił błąd podczas odtwarzania: {fresh.error}"
    elif len(fresh.commands) < len(commands):
        fresh.notice = "Cofnięto; bot podjął inną decyzję, więc dalsza część historii nie została odtworzona."
    elif diverged:
        fresh.notice = "Cofnięto; bot po restarcie podjął inne decyzje — stan może się różnić od poprzedniego."
    else:
        fresh.notice = "Cofnięto ostatni krok."
    return fresh
