# Bot reimplementation tracker

Goal: replace every bot derived from third-party code with our own implementation, then delete the upstream code (`bots/vendor/`, ports, adapters). Tracked in issue #3.

## Rules

1. Understand the algorithm from its behaviour (decisions, evaluation, search), then write it from scratch against our engine. No line-by-line translation, no copied constants tables, names or comments.
2. Write a short behaviour spec per bot in `docs/bot-specs/<bot>.md` first. Code is written from the spec, not from the upstream source.
3. A bot counts as done only when it plays at a comparable strength (tournament win rate within noise of the original over at least 200 games) and the upstream code is gone from the repo.
4. Order: bots without a licence and those in `bots/vendor/` first, they cannot be published.

## Stages

`S` spec written, `R` reimplemented, `T` tournament-checked, `D` upstream removed.

## Prerequisites

Completed before any bot stage, in this order:

| Item | Checked |
|---|---|
| TypeScript rules engine (`web/engine/`): rules, player views, legal moves, sampling, Python-compatible seeded PRNG and parity tests against Python fixtures | ☑ |
| Bot interface and Web Worker protocol (`web/bots/`): action and offer types, message contract, timeout/forfeit match runner | ☑ |
| Tournament bridge so TypeScript bots can play 200-game matches against the Python originals | ☑ |

Tournament bridge usage: `node web/bots/tournament-cli.ts --ts-bot <module> --python-bot <name> [--games 200] [--seed 1] [--jobs 1] [--timeout 2] [--out summary.json]`. A TypeScript bot module exports a named `bot` implementing `Bot` from `web/bots/types.ts`; the series prints the score rate with its 95% noise margin and passes only when within noise with zero forfeits.

## Own bots (nothing to do)

| Bot | Notes |
|---|---|
| `random` | Built-in baseline. |
| `greedy` | Built-in baseline. |
| `value_pimc` | Own PIMC bot with numpy MLP; needs only a TypeScript forward pass for the browser. |

## Third-party bots

| Bot | Upstream | Licence | Vendored | S | R | T | D |
|---|---|---|---|---|---|---|---|
| `buaa_montecarlo` | Rosalind-savona/BUAA-2026-SE-PairProgramming-public | none | yes | ☑ | ☑ | ☑ | ☑ |
| `buaa_classmate` | Cl0udTide/BUAA-SE-Hanamikoji | none | yes | ☐ | ☐ | ☐ | ☐ |
| `cl0udtide_buaa` | Cl0udTide/BUAA-SE-Hanamikoji | none | yes | ☐ | ☐ | ☐ | ☐ |
| `lazyfish_buaa` | lazyfish-lc/hanamikoji-pair | none | yes | ☐ | ☐ | ☐ | ☐ |
| `east_fuzzy` | EastDetective/ProjectHanamikoji | none | yes (Java) | ☐ | ☐ | ☐ | ☐ |
| `triw_normal` | Triw-12/hanamikoji_solve | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_max` | WillDinauer/Hanamikoji-Game | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_min` | WillDinauer/Hanamikoji-Game | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_clever` | WillDinauer/Hanamikoji-Game | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_random` | WillDinauer/Hanamikoji-Game | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_dqn_baseline` | WillDinauer/Hanamikoji-Game (weights) | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_dqn2` | WillDinauer/Hanamikoji-Game (weights) | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_dqn6` | WillDinauer/Hanamikoji-Game (weights) | none | no | ☐ | ☐ | ☐ | ☐ |
| `will_dqn_vs_rand` | WillDinauer/Hanamikoji-Game (weights) | none | no | ☐ | ☐ | ☐ | ☐ |
| `auto_bot` | ChrisBrooksbank/autoHanamikoji | none | no | ☐ | ☐ | ☐ | ☐ |
| `felix_robert` | felixbauckholt/hanamikoji | none | no | ☐ | ☐ | ☐ | ☐ |
| `felix_keri` | felixbauckholt/hanamikoji | none | no | ☐ | ☐ | ☐ | ☐ |
| `felix_smarter_keri` | felixbauckholt/hanamikoji | none | no | ☐ | ☐ | ☐ | ☐ |
| `felix_pink5` | felixbauckholt/hanamikoji | none | no | ☐ | ☐ | ☐ | ☐ |
| `claude_ai` | probablynotmagic/HanamikojiClaude | none | no | ☐ | ☐ | ☐ | ☐ |
| `pyhanamikoji` | peter-seres/pyhanamikoji | MIT | no | ☐ | ☐ | ☐ | ☐ |
| `prologin_champion` | AntoninLoubiere/Hanamikoji | AGPL-3.0 | no | ☐ | ☐ | ☐ | ☐ |

Notes:

1. The DQN bots are weights trained by the upstream author. Reimplementing them means training our own networks, not re-typing the architecture; decide per bot whether it is worth keeping.
2. `pyhanamikoji` (MIT) may be kept with attribution instead of rewritten.
3. `prologin_champion` is AGPL-3.0, which is incompatible with shipping it in a non-AGPL app; rewrite or drop.

## Run log

| State | Time (UTC) | Stage | Result |
|---|---|---|---|
| finished | 2026-12-28T23:53:30Z | prerequisites: TypeScript rules engine | 18 engine tests pass against Python parity fixtures; typecheck, lint, ultracite check and build pass |
| finished | 2026-12-29T00:52:25Z | prerequisites: bot interface and Web Worker protocol | 12 bot tests plus 18 engine tests pass; typecheck, lint, ultracite check and build pass |
| finished | 2026-12-29T01:15:49Z | prerequisites: tournament bridge | 26 bot tests plus 18 engine tests pass; CLI plays TS bots against Python originals with alternating seats, noise gate and summary output; typecheck, lint, ultracite check and build pass |
| finished | 2026-12-29T01:24:52Z | buaa_montecarlo S (behaviour spec) | docs/bot-specs/buaa_montecarlo.md written from upstream behaviour; no code changes |
| finished | 2026-12-29T01:35:00Z | buaa_montecarlo R (reimplement) | web/bots/buaa-montecarlo*.ts implements the spec clean-room; 6 bot tests pass (state/move parity with engine over random play, response mapping, scoring, deterministic search, bot wiring); typecheck, ultracite check, bot-file lint and build pass |
| started | 2026-12-29T01:59:00Z | buaa_montecarlo T (tournament check) | |
| finished | 2026-12-29T03:16:00Z | buaa_montecarlo T (tournament check) | 200 games alternating seats vs Python original: 102-98, score 0.510 +/- 0.069, 0 forfeits, within noise PASS; tuning iteration 1 sped up rollout sampling (fast 32-bit rollout LCG, count-pruned multiset enumeration), 0.430 -> 0.510 on the same seeds; context: vs greedy 170-30 (0.850 +/- 0.069), vs value_pimc 119-81 (0.595 +/- 0.069), all 0 forfeits |
| started | 2026-12-29T03:12:00Z | buaa_montecarlo D (upstream removed) | |
| finished | 2026-12-29T03:16:00Z | buaa_montecarlo D (upstream removed) | deleted bots/buaa_bot.py, bots/setup_buaa.sh, buaa_montecarlo rows in bots.json and UPSTREAM.md; fixed PROTOCOL.md and tests/test_buaa.py / tests/test_match.py; local ignored bots/vendor kept, persona keeps buaa_montecarlo name for web/bots/buaa-montecarlo.ts |
| started | 2026-12-29T16:14:00Z | buaa_classmate S (behaviour spec) | |

## Blockers

None.

## Done when

1. Every row above has all four stages ticked or the bot is explicitly dropped (with a reason in this file).
2. `bots/vendor/`, `bots/setup_*.sh`, adapters and `UPSTREAM.md` are removed.
3. `bots.json` lists only our own implementations.
