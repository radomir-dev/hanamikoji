# Upstream bot inventory

Pinned commits inspected on 2026-12-25. Missing license means no license file was found in the repository.

| Bot source | Commit | Language | License | Status |
|---|---|---|---|---|
| `ChrisBrooksbank/autoHanamikoji` | `f4d2626e43cbdc4d73521b18c09f8229621e9477` | TypeScript (Angular) | none found | ported `BotBase` as `auto_bot` |
| `peter-seres/pyhanamikoji` | `0dd970e5612d12027a9cef9487c09230cc0ce8f4` | Python (arcade) | MIT | ported `GUIAgent` as `pyhanamikoji` |
| `Rosalind-savona/BUAA-2026-SE-PairProgramming-public` | `66c0b245768128c260aa1ace7438fad63e8b6237` | Go (Wasm) | none found | adapted as `buaa_montecarlo`; history/cards/board strings built by the adapter, built locally with `bots/setup_buaa.sh` (go.mod `1.26` lowered to `1.22` for the local toolchain); 1.8 s Monte Carlo budget per move |
| `AntoninLoubiere/Hanamikoji` | `a2c4642fd226f8e4e7a90cc21464d81b1086297e` | C++ / Python (Prologin) | AGPL-3.0 | ported `Champion.py` as `prologin_champion`; C++ engine is the Prologin framework |
| `felixbauckholt/hanamikoji` | `bbc321854b9a725f664cd27b3c3a274bd016f7d0` | Python | none found | ported `RobertRandom`, `KeriRandom`, `SlightlySmarterKeri`, `ExampleGreedyPlayer` as `felix_*` |
| `probablynotmagic/HanamikojiClaude` | `b448d59416ad920b621641cccdf6d91de9df43e2` | JavaScript | none found | ported `src/ai.js` as `claude_ai` |
| `D4sny/Hanamikoji_bot` | empty repository | — | — | no code to adapt |

Hanamikoji Digital (Fumetsujo, itch.io) is a browser build without a public repository; left as an optional extraction target.
