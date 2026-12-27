"""Generate self-play positions and train the numpy value network."""
from __future__ import annotations

import argparse
import random
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

from bots import greedy_bot
from bots.value_features import FEATURE_DIM, encode
from bots.value_model import backward, forward, init_weights, save
from hanamikoji.moves import legal_choices, random_action
from hanamikoji.rules import Game

EPSILON = 0.15
HIDDEN = 128
DEFAULT_OUT = Path(__file__).resolve().parent / "models" / "value_v1.npz"


def _offer(game: Game) -> dict:
    pending = game.pending
    if pending["kind"] == "gift":
        return {"kind": "gift", "cards": list(pending["cards"])}
    return {
        "kind": "competition",
        "groups": [list(pending["groups"][0]), list(pending["groups"][1])],
    }


def _play_game(seed: int, rng: random.Random):
    game = Game(seed)
    features = []
    seats = []
    while game.winner is None:
        kind, seat = game.waiting
        state = game.view(seat)
        if kind == "action":
            features.append(encode(state))
            seats.append(seat)
            if rng.random() < EPSILON:
                game.apply_action(seat, random_action(game, seat, rng))
            else:
                game.apply_action(seat, greedy_bot.on_action(state))
        else:
            choices = legal_choices(game, seat)
            if rng.random() < EPSILON:
                game.apply_choice(seat, rng.choice(choices))
            else:
                game.apply_choice(seat, greedy_bot.on_offer(state, _offer(game)))
    labels = []
    for seat in seats:
        if game.winner == -1:
            labels.append(0.5)
        else:
            labels.append(1.0 if game.winner == seat else 0.0)
    return np.asarray(features, dtype=np.float32), np.asarray(labels, dtype=np.float32)


def _worker(args: tuple[int, int, int]):
    start_seed, count, data_seed = args
    rng = random.Random(data_seed)
    xs, ys, sizes = [], [], []
    for seed in range(start_seed, start_seed + count):
        x, y = _play_game(seed, rng)
        xs.append(x)
        ys.append(y)
        sizes.append(len(y))
    return np.concatenate(xs), np.concatenate(ys), sizes


def generate_dataset(games: int, jobs: int, seed: int):
    chunk = max(1, games // (jobs * 4))
    tasks = []
    done = 0
    index = 0
    while done < games:
        count = min(chunk, games - done)
        tasks.append((seed + done, count, seed * 1000 + index))
        done += count
        index += 1
    with ProcessPoolExecutor(max_workers=jobs) as pool:
        parts = list(pool.map(_worker, tasks))
    per_game = []
    for x, y, sizes in parts:
        offset = 0
        for size in sizes:
            per_game.append((x[offset:offset + size], y[offset:offset + size]))
            offset += size
    return per_game


def _adam_step(weights, grads, moments, velocity, step: int, lr: float) -> None:
    beta1, beta2, eps = 0.9, 0.999, 1e-8
    for name, weight in weights.items():
        moments[name] = beta1 * moments[name] + (1 - beta1) * grads[name]
        velocity[name] = beta2 * velocity[name] + (1 - beta2) * grads[name] ** 2
        m_hat = moments[name] / (1 - beta1 ** step)
        v_hat = velocity[name] / (1 - beta2 ** step)
        weight -= lr * m_hat / (np.sqrt(v_hat) + eps)


def _loss_and_acc(weights, x: np.ndarray, y: np.ndarray) -> tuple[float, float]:
    probs = forward(weights, x)[0].reshape(-1)
    clipped = np.clip(probs, 1e-6, 1 - 1e-6)
    loss = float(-np.mean(y * np.log(clipped) + (1 - y) * np.log(1 - clipped)))
    acc = float(np.mean((probs >= 0.5) == (y >= 0.5)))
    return loss, acc


def train_model(x_train, y_train, x_val, y_val, epochs: int, seed: int, out: Path) -> None:
    rng = np.random.default_rng(seed)
    dims = (FEATURE_DIM, HIDDEN, HIDDEN, 1)
    weights = init_weights(dims, rng)
    moments = {k: np.zeros_like(v) for k, v in weights.items()}
    velocity = {k: np.zeros_like(v) for k, v in weights.items()}
    step = 0
    batch = 512
    for epoch in range(epochs):
        order = rng.permutation(len(x_train))
        for start in range(0, len(order), batch):
            idx = order[start:start + batch]
            probs, cache = forward(weights, x_train[idx])
            grads = backward(weights, cache, probs, y_train[idx])
            step += 1
            _adam_step(weights, grads, moments, velocity, step, 1e-3)
        val_loss, val_acc = _loss_and_acc(weights, x_val, y_val)
        print(f"epoch {epoch + 1}/{epochs} val_loss={val_loss:.4f} val_acc={val_acc:.4f}", flush=True)
    save(weights, out)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Train a Hanamikoji value network on self-play")
    parser.add_argument("--games", type=int, default=30000)
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--jobs", type=int, default=28)
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    args = parser.parse_args(argv)
    per_game = generate_dataset(args.games, args.jobs, args.seed)
    rng = random.Random(args.seed)
    rng.shuffle(per_game)
    split = int(len(per_game) * 0.9)
    x_train = np.concatenate([x for x, _ in per_game[:split]])
    y_train = np.concatenate([y for _, y in per_game[:split]])
    x_val = np.concatenate([x for x, _ in per_game[split:]])
    y_val = np.concatenate([y for _, y in per_game[split:]])
    print(f"train={len(y_train)} val={len(y_val)} dim={FEATURE_DIM}", flush=True)
    train_model(x_train, y_train, x_val, y_val, args.epochs, args.seed, args.out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
