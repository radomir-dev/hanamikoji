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
- [ ] Adapter `BUAA-2026` Monte Carlo (Go/Wasm) — wymaga tłumaczenia historii ruchów na format Prologin; odłożone jako trudniejsze.

### 5. Runner turniejowy
- [x] Round-robin, K seedowanych partii na parę z zamianą pierwszego gracza.
- [x] Punktacja: wygrana = 1, remis = 0,5.
- [x] Wyniki w CSV/Markdown, replaye w JSONL.
- [x] Odtwarzanie partii z replayu (`python3 -m hanamikoji.replay <plik>`).

### 6. Turnieje
- [x] Smoke test: baseline'y i wszystkie porty (brak walkowerów).
- [x] Zamrożenie protokołu jako v1.
- [x] Pełny turniej: 20 partii na parę, seed 1, wynik w `results/round-robin-20/standings.md` (1. `claude_ai` 151 pkt, 2. `greedy` 149 pkt).

## Szacunek
Silnik + protokół + runner: ok. 1 dzień. Adapter jednego bota: 1–3 h zależnie od jakości kodu źródłowego.
