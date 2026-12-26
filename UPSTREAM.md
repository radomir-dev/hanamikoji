# Upstream bot inventory

Pinned commits inspected on 2026-12-25. Missing license means no license file was found in the repository.

| Bot source | Commit | Language | License | Status |
|---|---|---|---|---|
| `ChrisBrooksbank/autoHanamikoji` | `f4d2626e43cbdc4d73521b18c09f8229621e9477` | TypeScript (Angular) | none found | ported `BotBase` as `auto_bot` |
| `peter-seres/pyhanamikoji` | `0dd970e5612d12027a9cef9487c09230cc0ce8f4` | Python (arcade) | MIT | ported `GUIAgent` as `pyhanamikoji` |
| `Rosalind-savona/BUAA-2026-SE-PairProgramming-public` | `66c0b245768128c260aa1ace7438fad63e8b6237` | Go (Wasm) | none found | adapted as `buaa_montecarlo`; history/cards/board strings built by the adapter, built locally with `bots/setup_buaa.sh` (go.mod `1.26` lowered to `1.22` for the local toolchain); 1.8 s Monte Carlo budget per move |
| `Cl0udTide/BUAA-SE-Hanamikoji` | `77820423267ab94bfa805e7eef090b274636fc1d` | TypeScript (AssemblyScript/Wasm) | none found | adapted as `cl0udtide_buaa` (own `t3-as`) and `buaa_classmate` (prebuilt `classmate/release.wasm`); built locally with `bots/setup_buaa_family.sh` |
| `lazyfish-lc/hanamikoji-pair` | `185eeab4f02a0ed08d0bd7b00143c0e8114f3d97` | TypeScript (AssemblyScript/Wasm) | none found | adapted as `lazyfish_buaa`; built locally with `bots/setup_buaa_family.sh` |
| `WillDinauer/Hanamikoji-Game` | `f4aa0182c76600eb2849a512bdb501ad45ca3bfd` | Python | none found | heuristics ported as `will_max`, `will_min`, `will_clever`, `will_random`; `DiverseAgent` omitted (identical to `RandomAgent`); DQN checkpoints (`DQN_Model_baseline`, `DQN_Model2`, `DQN_Model6`, `DQN_Model_vs_rand`) adapted as `will_dqn_*` via torch venv created by `bots/setup_will.sh`; `DQN_Model.pth` skipped (512 outputs vs 273 in action table) |
| `EastDetective/ProjectHanamikoji` | `e98e66864ed77c1da259eb9b26837c058c72a613` | Java | none found | adapted as `east_fuzzy`: headless `GiftHands` stub and `EastWorker` CLI in `bots/java/east/`; `AiBrain.java` decoded from BIG5 and patched by `bots/setup_east.sh` (sync `usedAction` from argument, return chosen combo cards instead of first hand cards, competition choice 0/1) |
| `Triw-12/hanamikoji_solve` | `e5c4d06832ea5e5a3f7fb46182bc6577f4bc3def` | Python / C | none found | `algos/Algo_normal/algo_normal.py` adapted as `triw_normal` through a Prologin API shim (`bots/triw_api.py`); `algos/Algo_dénombrement_finaux/champion.c` audited as a complete Prologin C bot, not adapted (needs a C API shim) |
| `AntoninLoubiere/Hanamikoji` | `a2c4642fd226f8e4e7a90cc21464d81b1086297e` | C++ / Python (Prologin) | AGPL-3.0 | ported `Champion.py` as `prologin_champion`; C++ engine is the Prologin framework |
| `felixbauckholt/hanamikoji` | `bbc321854b9a725f664cd27b3c3a274bd016f7d0` | Python | none found | ported `RobertRandom`, `KeriRandom`, `SlightlySmarterKeri`, `ExampleGreedyPlayer` as `felix_*` |
| `probablynotmagic/HanamikojiClaude` | `b448d59416ad920b621641cccdf6d91de9df43e2` | JavaScript | none found | ported `src/ai.js` as `claude_ai` |
| `D4sny/Hanamikoji_bot` | empty repository | — | — | no code to adapt |

Hanamikoji Digital (Fumetsujo, itch.io) is a browser build without a public repository; left as an optional extraction target.
