"""Inference adapter for WillDinauer/Hanamikoji-Game DQNAgent checkpoints.

Run through bots/will_dqn_bot.sh so the torch venv is used.
"""
from __future__ import annotations

import sys
import types
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F

from bots.will_dqn_format import (
    INT_DICT,
    action_payload,
    candidate_actions,
    feature_vector,
)
from hanamikoji.botlib import serve

HERE = Path(__file__).resolve().parent
CHECKPOINTS = {
    "baseline": "DQN_Model_baseline.pth",
    "model2": "DQN_Model2.pth",
    "model6": "DQN_Model6.pth",
    "vs_rand": "DQN_Model_vs_rand.pth",
}


class DeepQNetwork(nn.Module):
    def __init__(self, lr, input_dims, fc1_dims, fc2_dims, fc3_dims, fc4_dims, n_actions):
        super().__init__()
        self.fc1 = nn.Linear(*input_dims, fc1_dims)
        self.fc2 = nn.Linear(fc1_dims, fc2_dims)
        self.fc3 = nn.Linear(fc2_dims, fc3_dims)
        self.fc4 = nn.Linear(fc3_dims, fc4_dims)
        self.fc5 = nn.Linear(fc4_dims, n_actions)

    def forward(self, state):
        x = F.relu(self.fc1(state))
        x = F.relu(self.fc2(x))
        x = F.relu(self.fc3(x))
        x = F.relu(self.fc4(x))
        return self.fc5(x)


def load_model(checkpoint: str) -> nn.Module:
    shim = types.ModuleType("DQNAgent")
    shim.DeepQNetwork = DeepQNetwork
    sys.modules.setdefault("DQNAgent", shim)
    path = HERE / "vendor" / "will" / "Models" / checkpoint
    if not path.exists():
        raise RuntimeError(f"missing {path}; run bots/setup_will.sh")
    model = torch.load(path, map_location="cpu", weights_only=False)
    model.eval()
    return model


def q_values(model: nn.Module, state: dict) -> torch.Tensor:
    tensor = torch.tensor([feature_vector(state)], dtype=torch.float32)
    with torch.no_grad():
        return model(tensor)[0]


def main() -> int:
    key = sys.argv[1] if len(sys.argv) > 1 else "baseline"
    if key not in CHECKPOINTS:
        print(f"unknown DQN checkpoint key: {key}", file=sys.stderr)
        return 2
    try:
        model = load_model(CHECKPOINTS[key])
        if model(torch.zeros(1, 40)).shape[1] != 273:
            raise RuntimeError("incompatible DQN checkpoint (expected 273 outputs)")
    except Exception as exc:
        print(f"will_dqn adapter error: {exc}", file=sys.stderr)
        return 1

    def on_action(state: dict) -> dict:
        q = q_values(model, state)
        candidates = candidate_actions(state)
        action = max(candidates, key=lambda item: q[item[1]].item())[0]
        return action_payload(state, action)

    def on_offer(state: dict, offer: dict) -> int:
        q = q_values(model, state)
        count = 3 if offer["kind"] == "gift" else 2
        return int(torch.argmax(q[:count]).item())

    serve(f"will_dqn_{key}", "1.0", on_action, on_offer)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
