# Plan dodawania botów — runda 2

Cel: rozszerzyć turniej o dalszych kandydatów znalezionych w audycie GitHub z 2026-12-26. Stan wyjściowy: 11 botów w `bots.json`, protokół v1, historia rundy w widoku (`PROTOCOL.md`), testy 20/20.

## Wspólne kryteria ukończenia bota

- [ ] Przypięty commit i informacja o licencji w `UPSTREAM.md` oraz `bots.json`.
- [ ] Adapter w `bots/`, a dla kodu kompilowanego skrypt `bots/setup_<nazwa>.sh` budujący do `bots/vendor/` (katalog ignorowany).
- [ ] Testy konwersji/legalności + partia integracyjna bez walkowera; cały zestaw testów przechodzi.
- [ ] Smoke z `random`/`greedy`, wpis w `bots.json`, pełny test `test_all_registered_bots_play_legally`.

## Faza 0 — wspólna infrastruktura T3

Bez nowych botów: przygotować wspólny kod pod trzy porty z fazy 1.

- [x] Wydzielić wspólną konwersję formatu T3 (`view_to_input`, `parse_reply`) z `bots/buaa_bot.py` do `bots/t3_format.py`.
- [x] Zostawić `buaa_montecarlo` jako pierwszego użytkownika wspólnego modułu; testy BUAA muszą dalej przechodzić.
- [x] Uogólnić `bots/buaa_worker.mjs` na przyjmowanie ścieżki mostka (`bridge.js` albo `release.js`).
- [x] Bramka wyjścia: testy 20/20, partia `buaa_montecarlo` bez walkowera.

## Faza 1 — boty z formatu T3/BUAA

Źródła (brak pliku licencji w obu repo):

1. `Cl0udTide/BUAA-SE-Hanamikoji@77820423267ab94bfa805e7eef090b274636fc1d` — własny bot w `src/T3/t3-as` (AssemblyScript) + gotowy `src/T3/classmate/release.wasm` i `release.js` (bot innej drużyny, eksportuje `hanamikoji_action(history, cards, board)`).
2. `lazyfish-lc/hanamikoji-pair@185eeab4f02a0ed08d0bd7b00143c0e8114f3d97` — własny bot w `src/T3/t3-as` (AssemblyScript).

- [x] Skrypt `bots/setup_buaa_family.sh`: klon obu repo z przypiętym commitem, `npm install` + build AssemblyScript (`t3-as`), kopia `classmate/release.{js,wasm}`.
- [x] Trzy boty: `buaa_classmate` (release.wasm), `cl0udtide_buaa`, `lazyfish_buaa`.
- [x] Testy jednostkowe konwersji wspólne z BUAA + po jednej partii integracyjnej na bota.
- [x] Bramka wyjścia: wszystkie trzy boty grają legalnie, testy 21/21 przechodzą, wpisy w `bots.json` i `UPSTREAM.md`; smoke `results/t3-smoke/standings.md` (1. `buaa_classmate` 6 pkt, 2. `cl0udtide_buaa` 6 pkt, 3. `greedy` 5 pkt).

## Faza 2 — heurystyki WillDinauera

Źródło: `WillDinauer/Hanamikoji-Game@f4aa0182c76600eb2849a512bdb501ad45ca3bfd` (brak licencji).

Do przeniesienia w Pythonie: `MaxAgent`, `MinAgent`, `CleverAgent`, `DiverseAgent`, `RandomAgent` (pełna gra; `RandomAgent` można pominąć, jeśli duplikuje `random`, albo dodać pod własną nazwą).

- [x] Przeanalizować `HanamikojiEnvironment.py`/`Board.py` i sposób wyboru akcji w każdym agencie.
- [x] Port logiki decyzyjnej do `bots/will_agents.py` z wyborem przez argument, tak jak `felix_bots.py`; `DiverseAgent` pominięty (zachowuje się identycznie jak `RandomAgent`).
- [x] Testy legalności + smoke `results/will-smoke/standings.md` (1. `greedy` 7 pkt, 2. `will_max` 6 pkt); zostały `will_max`, `will_min`, `will_clever`, `will_random`.
- [x] Bramka wyjścia: cztery heurystyki grają legalnie, testy 25/25, wpisy w `bots.json` i `UPSTREAM.md`.

## Faza 3 — DQN WillDinauera

Źródło jak wyżej. 5 checkpointów: `Models/DQN_Model.pth`, `DQN_Model2.pth`, `DQN_Model6.pth`, `DQN_Model_baseline.pth`, `DQN_Model_vs_rand.pth`.

- [x] Zainstalować PyTorcha w osobnym venv (`bots/vendor/dqn-venv`, `torch==2.16.0+cpu` przez `bots/setup_will.sh`) i sprawdzić ładowanie checkpointów do `DeepQNetwork`.
- [x] Odtworzyć budowę wektora cech 40 wymiarów z `HanamikojiEnvironment`/`Board` dla naszego widoku gracza (`bots/will_dqn_format.py`).
- [x] Adapter `bots/will_dqn.py` + `bots/will_dqn_bot.sh` z wyborem checkpointu; zarejestrowane `will_dqn_baseline`, `will_dqn2`, `will_dqn6`, `will_dqn_vs_rand`. `DQN_Model.pth` pominięty: ma 512 wyjść zamiast 273 w tabeli akcji.
- [x] `timeout: 5.0` w `bots.json` dla botów DQN.
- [x] Bramka wyjścia: cztery checkpointy grają legalnie, testy 28/28; smoke `results/will-dqn-smoke/standings.md` (1. `greedy` 9 pkt, 2. `will_dqn_baseline` 7 pkt, 3. `random` 5 pkt).

## Faza 4 — EastDetective fuzzy AI

Źródło: `EastDetective/ProjectHanamikoji@e98e66864ed77c1da259eb9b26837c058c72a613` (brak licencji; Java, głównie `AiBrain.java` i `PlayerFightAi.java`, ok. 3,5 tys. linii z GUI JavaFX).

- [x] Wyciąć `AiBrain` z zależności JavaFX (bezgłowy `GiftHands` stub); sprawdzić, jak `PlayerFightAi` inicjalizuje tablice i odczytuje decyzję.
- [x] Wariant A: lekki wrapper Java CLI `EastWorker` tłumaczący nasz widok na `sentGift`/`artistStatus`/`hands` itd. i wywoływany z `bots/east_bot.py`; `AiBrain.java` dekodowany z BIG5 i patchowany przez `bots/setup_east.sh`.
- [x] Wariant B: niepotrzebny — wrapper działa.
- [x] Testy + smoke `results/east-smoke/standings.md` (1. `greedy` 8 pkt, 2. `east_fuzzy` 3 pkt, 3. `random` 1 pkt).
- [x] Bramka wyjścia: `east_fuzzy` gra legalnie, testy 32/32, wpis w `bots.json` i `UPSTREAM.md`.

## Faza 5 — Triw-12 Algo_normal / champion.c

Źródło: `Triw-12/hanamikoji_solve@e5c4d06832ea5e5a3f7fb46182bc6577f4bc3def` (brak licencji).

- [x] Przenieść `algos/Algo_normal/algo_normal.py` na nasz widok przez shim Prologin API (`bots/triw_api.py`, adapter `bots/triw_normal_bot.py`); setup w `bots/setup_triw.sh`.
- [x] Sprawdzić `algos/Algo_dénombrement_finaux/champion.c`: pełny bot C pod API Prologin; drugi port odłożony (wymaga shimu API w C).
- [x] Testy + smoke `results/triw-smoke/standings.md` (1. `greedy` 3 pkt, 2. `triw_normal` 3 pkt, 3. `random` 0 pkt).
- [x] Bramka wyjścia: `triw_normal` gra legalnie, testy 36/36, wpis w `bots.json` i `UPSTREAM.md`.

## Faza 6 — turniej zbiorczy i domknięcie

- [x] Pełny test `test_all_registered_bots_play_legally` na wszystkich botach; testy 37/37.
- [x] Turniej wszystkich 24 botów: 2 partie na parę (552 partie, `--jobs 28`, zero walkowerów), `results/final-round-robin/standings.md` — 1. `buaa_montecarlo` 44, 2. `buaa_classmate` 36, 3. `greedy` 35, 4. `claude_ai` 34, 5. `triw_normal` 33.
- [x] Playoff top 5: 10 partii na parę (100 gier, zero walkowerów), `results/final-playoff-top5/standings.md` — 1. `buaa_montecarlo` 30/40, 2. `claude_ai` 20, 3. `triw_normal` 18, 4. `buaa_classmate` 17, 5. `greedy` 15.
- [x] Aktualizacja `UPSTREAM.md`, `PLAN.md`, `PROTOCOL.md`, wyników w `results/` i commit.

## Szacunki i kolejność

1. Faza 0 + faza 1 (3 boty): 1–2 h.
2. Faza 2 (4–5 botów): 1–2 h.
3. Faza 3 (DQN): 2–3 h + instalacja PyTorcha.
4. Faza 4 (EastDetective): 3–5 h.
5. Faza 5 (Triw-12): 3–5 h.
6. Faza 6 (turniej): 0,5–1 h + czas partii z wolnymi botami.
