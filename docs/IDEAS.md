# Ideas

## Full CFR+ solve for a near-optimal Hanamikoji bot

Goal: a bot that is provably hard to beat, not just one that wins the local round-robin. Hanamikoji is a two-player zero-sum game of imperfect information with a small action tree (4 actions per round, ~10 turns per round, 7 card types), which makes it a credible target for the CFR family (counterfactual regret minimization). CFR+ on an abstracted game converges toward a Nash equilibrium strategy, and quality is measured by exploitability — how much a best-response opponent can win — not by win rate against other bots.

### Plan

1. Prototype a CFR+ solver on the existing engine (`hanamikoji/rules.py`) with a coarse card abstraction (identical cards of the same type treated as one).
2. Scale up: vectorized numpy (or a Rust/C core if Python is too slow) CFR+ with card abstraction and isomorphism pruning, run to convergence on the 28-core, 62 GB CPU box.
3. Optional play-time search on top of the blueprint (depth-limited solving / public-tree CFR), or a ReBeL-style value network if a GPU becomes available.
4. Validate with two independent signals: exploitability against a best-response bot, and the existing tournament harness against all registered bots plus human BGA logs in `review/`.

### Risks

1. Full solve may be too large for the CPU-only box; abstraction may lose enough strength that search is required to close the gap.
2. Python throughput is likely the first bottleneck; expect a native rewrite of the solver loop.
3. Compute cost is weeks of CPU time, not hours.
4. Success criterion must be exploitability near zero; a win-rate leaderboard alone does not prove near-optimality.

### Current direction instead

Short term, improve the existing PIMC bot (`buaa_montecarlo` / `review/sim.py` world sampling) with a value network for leaf evaluation. This CFR+ route stays as the path to the strongest achievable bot once that is exhausted.
