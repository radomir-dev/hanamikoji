# Plan dodawania botów — runda 2

Cel: rozszerzyć turniej o dalszych kandydatów znalezionych w audycie GitHub z 2026-12-26. Stan wyjściowy: 11 botów w `bots.json`, protokół v1, historia rundy w widoku (`PROTOCOL.md`), testy 20/20.

## Wspólne kryteria ukończenia bota

- [ ] Przypięty commit i informacja o licencji w `UPSTREAM.md` oraz `bots.json`.
- [ ] Adapter w `bots/`, a dla kodu kompilowanego skrypt `bots/setup_<nazwa>.sh` budujący do `bots/vendor/` (katalog ignorowany).
- [ ] Testy konwersji/legalności + partia integracyjna bez walkowera; cały zestaw testów przechodzi.
- [ ] Smoke z `random`/`greedy`, wpis w `bots.json`, pełny test `test_all_registered_bots_play_legally`.
- [ ] Turniej zbiorczy i wpis wyniku w `PLAN.md`/wynikach.

## Fala 1 — szybkie zyski

### 1. Rodzina formatu BUAA/T3

Źródła (brak pliku licencji w obu repo):

1. `Cl0udTide/BUAA-SE-Hanamikoji@77820423267ab94bfa805e7eef090b274636fc1d` — własny bot w `src/T3/t3-as` (AssemblyScript) + gotowy `src/T3/classmate/release.wasm` i `release.js` (bot innej drużyny, eksportuje `hanamikoji_action(history, cards, board)`).
2. `lazyfish-lc/hanamikoji-pair@185eeab4f02a0ed08d0bd7b00143c0e8114f3d97` — własny bot w `src/T3/t3-as` (AssemblyScript).

Kroki:

- [ ] Wydzielić wspólną konwersję formatu T3 (`view_to_input`, `parse_reply`) z `bots/buaa_bot.py` do `bots/t3_format.py`; BUAA ma zostać jednym z użytkowników (2+ wywołań).
- [ ] Rozszerzyć `bots/buaa_worker.mjs` lub dodać wariant przyjmujący ścieżkę ładowanego mostka (`bridge.js` albo `release.js`).
- [ ] Skrypt `bots/setup_buaa_family.sh`: klon obu repo z przypiętym commitem, `npm install` + build AssemblyScript (`t3-as`), kopia `classmate/release.{js,wasm}`.
- [ ] Adaptery/worker do trzech botów: `buaa_classmate` (release.wasm), `cl0udtide_buaa`, `lazyfish_buaa`.
- [ ] Testy jednostkowe konwersji wspólne z BUAA + po jednej partii integracyjnej na bota.
- [ ] Turniej i wpis wyników.

### 2. `WillDinauer/Hanamikoji-Game` — agenci heurystyczni

Źródło: `WillDinauer/Hanamikoji-Game@f4aa0182c76600eb2849a512bdb501ad45ca3bfd` (brak licencji).

Do przeniesienia w Pythonie: `MaxAgent`, `MinAgent`, `CleverAgent`, `DiverseAgent`, `RandomAgent` (pełna gra; `RandomAgent` można pominąć, jeśli duplikuje `random`, albo dodać pod własną nazwą).

- [ ] Przeanalizować `HanamikojiEnvironment.py`/`Board.py` i sposób wyboru akcji w każdym agencie.
- [ ] Port logiki decyzyjnej do jednego pliku `bots/will_agents.py` z wyborem przez argument, tak jak `felix_bots.py`.
- [ ] Testy legalności + turniej; wpisać, które porty są warte zachowania.

## Fala 2 — modele neuronowe

### 3. `WillDinauer/Hanamikoji-Game` — `DQNAgent`

Źródło jak wyżej. 5 checkpointów: `Models/DQN_Model.pth`, `DQN_Model2.pth`, `DQN_Model6.pth`, `DQN_Model_baseline.pth`, `DQN_Model_vs_rand.pth`.

- [ ] Zainstalować PyTorcha w osobnym venv (nie w systemowym Pythonie) i sprawdzić, czy checkpointy ładują się do `DeepQNetwork`.
- [ ] Odtworzyć budowę wektora cech wejściowych z `HanamikojiEnvironment`/`Board` dla naszego widoku gracza.
- [ ] Adapter `bots/will_dqn_bot.py` (albo skrypt w venv) z wyborem checkpointu przez argument; porównać wszystkie 5 i zarejestrować najlepszy lub każdy jako osobnego bota.
- [ ] Ustawić `timeout` w `bots.json`, jeśli inferencja jest wolniejsza; testy + turniej.

## Fala 3 — trudniejsze porty

### 4. `EastDetective/ProjectHanamikoji` — fuzzy logic AI

Źródło: `EastDetective/ProjectHanamikoji@e98e66864ed77c1da259eb9b26837c058c72a613` (brak licencji; Java, głównie `AiBrain.java` i `PlayerFightAi.java`, ok. 3,5 tys. linii z GUI JavaFX).

- [ ] Wyciąć `AiBrain` z zależności JavaFX; sprawdzić, jak `PlayerFightAi` inicjalizuje tablice i odczytuje decyzję.
- [ ] Wariant A: lekki wrapper Java CLI tłumaczący nasz widok na `sentGift`/`artistStatus`/`hands` itd. i wywoływany z workera jak BUAA.
- [ ] Wariant B: port logiki rozmytej do Pythona, jeśli wrapper okaże się zbyt kruchy.
- [ ] Testy + turniej.

### 5. `Triw-12/hanamikoji_solve` — `Algo_normal` / `champion.c`

Źródło: `Triw-12/hanamikoji_solve@e5c4d06832ea5e5a3f7fb46182bc6577f4bc3def` (brak licencji).

- [ ] Przenieść `algos/Algo_normal/algo_normal.py` z API Prologin na nasz widok (`round_history`, `public`, `marks`, `actions_used`) albo uruchomić przez silnik Prologin z `AntoninLoubiere/Hanamikoji`.
- [ ] Sprawdzić, czy `algos/Algo_dénombrement_finaux/champion.c` jest pełnym botem, i ewentualnie dodać drugi port.
- [ ] Testy + turniej.

## Odrzucone / poza zakresem

1. `Pyrexiaa/Hanamikoji_bot` — polityki Nasha tylko dla wariantu Tiny Hanamikoji (3 gejsze, neutralne znaczniki); nie gra pełnej gry.
2. `dfomin/hanamikoji-ai` + engine — tylko `RandomPlayer` i szkielet treningu na `DummyEnv`; brak wytrenowanego modelu.
3. `ANekhai/blossom-view-rl` — `AiAgent.choose` to `pass`, brak wag; tylko `RandomAgent`.
4. `JHunter101/hanamikoji-assistant` — asystent UI/kafelków, nie przeciwnik.
5. `maxjiang216/hanamikoji-ai` — narzędzia kombinatoryczne i analiza osiągalnych stanów, nie bot.
6. `Vikeromeister/Hanamikoji`, `kshps92-cpu/Hanamikoji`, `tk211020/Hanamikoji`, `clark726/hanamikoji` — gry/UI bez bota.
7. `dForDeveloper/hanamikoji` — online multiplayer, brak AI.
8. `Hanamikoji Digital` (itch.io) — nadal opcjonalny cel ekstrakcji AI z builda przeglądarkowego.

## Szacunki i kolejność

1. Rodzina T3 (3 boty): 1–2 h.
2. WillDinauer heurystyki (4–5 botów): 1–2 h.
3. WillDinauer DQN (1 adapter, 5 checkpointów): 2–3 h + instalacja PyTorcha.
4. EastDetective fuzzy Java: 3–5 h.
5. Triw-12 Algo_normal / champion.c: 3–5 h.
