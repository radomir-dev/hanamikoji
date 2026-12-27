"""Small numpy MLP value network: forward pass, gradients and persistence."""
from __future__ import annotations

from pathlib import Path

import numpy as np


def init_weights(dims: tuple[int, ...], rng: np.random.Generator) -> dict[str, np.ndarray]:
    weights: dict[str, np.ndarray] = {}
    for i in range(len(dims) - 1):
        scale = np.sqrt(2.0 / dims[i])
        weights[f"W{i}"] = (rng.standard_normal((dims[i], dims[i + 1])) * scale).astype(np.float32)
        weights[f"b{i}"] = np.zeros(dims[i + 1], dtype=np.float32)
    return weights


def forward(weights: dict[str, np.ndarray], x: np.ndarray):
    layers = len(weights) // 2
    cache = []
    h = x
    for i in range(layers):
        z = h @ weights[f"W{i}"] + weights[f"b{i}"]
        cache.append((h, z))
        if i < layers - 1:
            h = np.maximum(z, 0)
        else:
            h = 1.0 / (1.0 + np.exp(-z))
    return h, cache


def backward(weights: dict[str, np.ndarray], cache, probs: np.ndarray, y: np.ndarray):
    grads: dict[str, np.ndarray] = {}
    count = float(len(y))
    delta = (probs - y.reshape(-1, 1)) / count
    for i in range(len(cache) - 1, -1, -1):
        h, _ = cache[i]
        grads[f"W{i}"] = h.T @ delta
        grads[f"b{i}"] = delta.sum(axis=0)
        if i > 0:
            delta = (delta @ weights[f"W{i}"].T) * (cache[i - 1][1] > 0)
    return grads


def predict(weights: dict[str, np.ndarray], x: np.ndarray) -> np.ndarray:
    probs, _ = forward(weights, x)
    return probs.reshape(-1)


def save(weights: dict[str, np.ndarray], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    np.savez(path, **weights)


def load(path: Path) -> dict[str, np.ndarray]:
    with np.load(path) as data:
        return {name: data[name] for name in data.files}
