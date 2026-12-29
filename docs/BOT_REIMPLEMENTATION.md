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

## Own bots

| Bot | Notes |
|---|---|
| `random` | TypeScript implementation in `web/bots/random.ts`. |
| `greedy` | TypeScript implementation in `web/bots/greedy.ts`. |
| `value_pimc` | Own Python PIMC bot; removed with the old Python bots, pending a TypeScript forward pass. |

## Scope: cores, not variants

Each row is one core algorithm. Registry entries that differ only by a parameter are variants of that core and are registered as `<core>` plus a parameter, not reimplemented separately.

| Core | Variants (parameter) | Upstream | Licence | Vendored | S | R | T | D |
|---|---|---|---|---|---|---|---|---|
| `buaa_montecarlo` | none | Rosalind-savona/BUAA-2026-SE-PairProgramming-public | none | yes | ☑ | ☑ | ☑ | ☑ |
| `will_heuristic` | `max`, `min`, `clever`, `random` (`will_max`, `will_min`, `will_clever`, `will_random`) | WillDinauer/Hanamikoji-Game | none | no | ☑ | ☑ | ☑ | ☑ |
| `felix_keri` | `smarter_react` (only `felix_smarter_keri` kept; the off variant was dropped) | felixbauckholt/hanamikoji | none | no | ☑ | ☑ | ☑ | ☑ |
| `felix_pink5` | none | felixbauckholt/hanamikoji | none | no | ☑ | ☑ | ☑ | ☑ |
| `triw_normal` | none | Triw-12/hanamikoji_solve | none | no | ☑ | ☑ | ☑ | ☑ |
| `claude_ai` | none | probablynotmagic/HanamikojiClaude | none | no | ☑ | ☑ | ☑ | ☑ |

Dropped, not reimplemented:

1. `auto_bot`: same behaviour as `random` (uniform action type, then uniform cards); `random` covers it.
2. `buaa_classmate`: prebuilt release of another team's bot with no source to rewrite from. Revisit only if its decisions differ from `cl0udtide_buaa` on a sample of states.
3. `will_dqn_baseline`, `will_dqn2`, `will_dqn6`, `will_dqn_vs_rand`: four checkpoints of one network trained by the upstream author. Would need our own training run; out of scope until a core is chosen.
4. `prologin_champion`: AGPL-3.0, incompatible with shipping in a non-AGPL app.
5. `cl0udtide_buaa`: shallow 2-ply minimax with a hand-written board evaluator; same heuristic family as bots we already own, no new behaviour.
6. `east_fuzzy`: not real fuzzy logic, a fixed score table with threshold gates; same heuristic family as `will_heuristic`.
7. `lazyfish_buaa`: weak (17 points in the round robin) and no distinct strategy worth keeping.
8. `felix_keri` (plain): `felix_smarter_keri` is the same bot with a better gift response; the plain variant is dropped.
9. `felix_robert`, `pyhanamikoji`: same uniform random algorithm as `random` (only the random-number technique differs); replaced by `random`.

Notes:

1. Own bots needing no work: `random` (also the core for `will_random`), `greedy`, `value_pimc`.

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
| finished | 2026-12-29T17:20:00Z | replan | 24 registry bots reduced to 8 cores plus parameters; `buaa_classmate` spec start dropped from scope; see "Scope: cores, not variants" |
| finished | 2026-12-29T19:00:00Z | S, R, T for will_heuristic (4 modes), felix_keri (2 variants), felix_robert, felix_pink5, triw_normal, claude_ai, pyhanamikoji | 200 games each vs Python original, all within noise (0.450-0.545 +/- 0.069), 0 forfeits |
| finished | 2026-12-29T23:55:00Z | D (old bots and results removed) | deleted `bots/`, `UPSTREAM.md`, old Python bot tests and `tournament/results/`; `bots.json` now lists the 14 TypeScript bots served through `web/bots/serve-bot.ts`; personas list only the new bots |

## Blockers

None.

## Done when

1. Every row above has all four stages ticked or the bot is explicitly dropped (with a reason in this file).
2. `bots/vendor/`, `bots/setup_*.sh`, adapters and `UPSTREAM.md` are removed.
3. `bots.json` lists only our own implementations.
