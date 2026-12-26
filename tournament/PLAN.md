# Hanamikoji Tournament — plan

Cel: zebrać znane boty do Hanamikoji, umożliwić im grę w turniejach przez wspólny kontrakt i wyznaczyć najlepsze boty.

Stack: Python 3 (stdlib) na silnik reguł i runner turniejowy; boty w dowolnym języku jako procesy mówiące JSON Lines po stdin/stdout.

## Fazy

### 1. Inwentaryzacja botów
- [x] Przejrzeć repozytoria:
  - [x] `ChrisBrooksbank/autoHanamikoji` (TypeScript)
  - [x] `peter-seres/pyhanamikoji` (Python)
  - [x] `Rosalind-savona/BUAA-2026-SE-PairProgramming-public` (Go, Monte Carlo)
  - [x] `AntoninLoubiere/Hanamikoji` (C++/Prologin)
  - [x] `D4sny/Hanamikoji_bot` (puste repozytorium)
  - [x] `probablynotmagic/HanamikojiClaude`
  - [x] `felixbauckholt/hanamikoji`
- [x] Dla każdego zapisać: licencja, język, kompletność reguł, sposób wycięcia lub opakowania AI, trudność adaptera. Wynik: `UPSTREAM.md`.
- [x] Hanamikoji Digital (itch.io) oznaczyć jako opcjonalny, trudniejszy cel.

### 2. Silnik reguł
- [x] Podstawowe 4 akcje (Secret, Trade-off, Gift, Competition), bez dodatku Avoid Misfortune.
- [x] Deterministyczny shuffle na seedzie.
- [x] Wiele rund do progu 4 gejsz lub 11 punktów.
- [x] Pełny log partii w JSONL.
- [x] Testy jednostkowe reguł i punktacji.

### 3. Kontrakt bota (v1)
- [x] Transport: JSON Lines po stdin/stdout, bez sieci.
- [x] Wiadomości: `hello`, `choose_action`, `respond_offer`, `game_over`. Opis: `PROTOCOL.md`.
- [x] Widok gracza zawiera tylko legalnie widoczne informacje: własna ręka, własne zakryte karty, publiczna plansza, dostępne akcje, pula nieznanych kart.
- [x] Silnik jako jedyne źródło pełnego stanu; bot nie może podejrzeć talii ani ręki przeciwnika.
- [x] Limit czasu na ruch; nielegalny ruch, timeout lub crash = walkower.
- [x] Mock bot w testach kontraktu (bazowe `random`/`greedy` + testy forfeit).

### 4. Adaptery botów
- [x] Struktura z przypiętym commitem i informacją o licencji (`UPSTREAM.md`, `bots.json`).
- [x] Baseline: `random` i `greedy`.
- [x] Adaptery: `felix_robert`, `felix_keri`, `felix_smarter_keri`, `felix_pink5`, `claude_ai`, `prologin_champion`, `auto_bot`, `pyhanamikoji`.
- [x] Adapter `buaa_montecarlo` (Go/Wasm) — historia bieżącej rundy w `round_history`, konwersja na format BUAA, build przez `bots/setup_buaa.sh`.

### 5. Runner turniejowy
- [x] Round-robin, K seedowanych partii na parę z zamianą pierwszego gracza.
- [x] Punktacja: wygrana = 1, remis = 0,5.
- [x] Wyniki w CSV/Markdown, replaye w JSONL.
- [x] Odtwarzanie partii z replayu (`python3 -m hanamikoji.replay <plik>`).

### 6. Turnieje
- [x] Smoke test: baseline'y i wszystkie porty (brak walkowerów).
- [x] Zamrożenie protokołu jako v1.
- [x] Pełny turniej: 20 partii na parę, seed 1, wynik w `results/round-robin-20/standings.md` (1. `claude_ai` 151 pkt, 2. `greedy` 149 pkt).
- [x] Turniej z `buaa_montecarlo`: wszystkie 11 botów, 2 partie na parę (`results/round-robin-2-all/standings.md` — 1. `greedy` 19 pkt, 2. `buaa_montecarlo` 18 pkt, 3. `claude_ai` 10 pkt).
- [x] Playoff top 3: 6 partii na parę (`results/playoff-top3/standings.md` — 1. `buaa_montecarlo` 9 pkt, 2. `claude_ai` 6 pkt, 3. `greedy` 3 pkt).

## Runda 2 — wyniki końcowe

- [x] Plan dodawania botów: `BOTS-PLAN.md` (fazy 0–6 wykonane).
- [x] 24 boty w `bots.json`, testy 37/37.
- [x] Finalny round-robin (2 partie na parę, 552 gry, zero walkowerów): `results/final-round-robin/standings.md` — 1. `buaa_montecarlo` 44, 2. `buaa_classmate` 36, 3. `greedy` 35, 4. `claude_ai` 34, 5. `triw_normal` 33, 6. `east_fuzzy` 27.
- [x] Playoff top 5 (10 partii na parę, 100 gier): `results/final-playoff-top5/standings.md` — 1. `buaa_montecarlo` 30/40, 2. `claude_ai` 20, 3. `triw_normal` 18, 4. `buaa_classmate` 17, 5. `greedy` 15.

## Szacunek
Silnik + protokół + runner: ok. 1 dzień. Adapter jednego bota: 1–3 h zależnie od jakości kodu źródłowego.
