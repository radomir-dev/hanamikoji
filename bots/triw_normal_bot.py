"""Adapter for Triw-12/hanamikoji_solve Algo_normal via our Prologin API shim.

Upstream commit e5c4d06832ea5e5a3f7fb46182bc6577f4bc3def (no license file found).
"""
from __future__ import annotations

import contextlib
import importlib.util
import io
import sys
from pathlib import Path

from bots import triw_api
from hanamikoji.botlib import serve

HERE = Path(__file__).resolve().parent
ALGO_PATH = HERE / "vendor" / "triw" / "algos" / "Algo_normal" / "algo_normal.py"

_algo = None
_initialized = False


def _load_algo():
    global _algo
    if _algo is not None:
        return _algo
    if not ALGO_PATH.exists():
        raise RuntimeError(f"missing {ALGO_PATH}; run bots/setup_triw.sh")
    sys.modules["api"] = triw_api
    spec = importlib.util.spec_from_file_location("triw_algo_normal", ALGO_PATH)
    module = importlib.util.module_from_spec(spec)
    with contextlib.redirect_stdout(io.StringIO()):
        spec.loader.exec_module(module)
    _algo = module
    return module


def _ensure_init(state: dict) -> None:
    global _initialized
    if _initialized:
        return
    triw_api._set_context(state)
    with contextlib.redirect_stdout(io.StringIO()):
        _load_algo().init_jeu()
    _initialized = True


def on_action(state: dict) -> dict:
    _ensure_init(state)
    triw_api._set_context(state)
    with contextlib.redirect_stdout(io.StringIO()):
        _load_algo().jouer_tour()
    choice = triw_api._take_choice()
    if not isinstance(choice, dict):
        raise RuntimeError(f"Algo_normal returned no action: {choice!r}")
    return choice


def on_offer(state: dict, offer: dict) -> int:
    _ensure_init(state)
    triw_api._set_context(state, offer)
    algo = _load_algo()
    with contextlib.redirect_stdout(io.StringIO()):
        if offer["kind"] == "gift":
            algo.repondre_action_choix_trois()
        else:
            algo.repondre_action_choix_paquets()
    choice = triw_api._take_choice()
    if not isinstance(choice, int):
        raise RuntimeError(f"Algo_normal returned no choice: {choice!r}")
    return choice


def main() -> int:
    try:
        _load_algo()
        serve("triw_normal", "1.0", on_action, on_offer)
        return 0
    except Exception as exc:
        print(f"triw adapter error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
