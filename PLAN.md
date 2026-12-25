# Hanamikoji Tournament — plan

Cel: zebrać znane boty do Hanamikoji, umożliwić im grę w turniejach przez wspólny kontrakt i wyznaczyć najlepsze boty.

Stack: Python 3 (stdlib) na silnik reguł i runner turniejowy; boty w dowolnym języku jako procesy mówiące JSON Lines po stdin/stdout.

## Fazy

### 1. Inwentaryzacja botów
- [ ] Przejrzeć repozytoria:
  - [ ] `ChrisBrooksbank/autoHanamikoji` (TypeScript)
  - [ ] `peter-seres/pyhanamikoji` (Python)
  - [ ] `Rosalind-savona/BUAA-2026-SE-PairProgramming-public` (Go, Monte Carlo)
  - [ ] `AntoninLoubiere/Hanamikoji` (C++/Prologin)
  - [ ] `D4sny/Hanamikoji_bot`
  - [ ] `probablynotmagic/HanamikojiClaude`
  - [ ] `felixbauckholt/hanamikoji`
- [ ] Dla każdego zapisać: licencja, język, kompletność reguł, sposób wycięcia lub opakowania AI, trudność adaptera.
- [ ] Hanamikoji Digital (itch.io) oznaczyć jako opcjonalny, trudniejszy cel.

### 2. Silnik reguł
- [ ] Podstawowe 4 akcje (Secret, Trade-off, Gift, Competition), bez dodatku Avoid Misfortune.
- [ ] Deterministyczny shuffle na seedzie.
- [ ] Wiele rund do progu 4 gejsz lub 11 punktów.
- [ ] Pełny log partii w JSONL.
- [ ] Testy jednostkowe reguł i punktacji.

### 3. Kontrakt bota (v1)
- [ ] Transport: JSON Lines po stdin/stdout, bez sieci.
- [ ] Wiadomości: `hello`, `choose_action`, `respond_offer`, `game_over`.
- [ ] Widok gracza zawiera tylko legalnie widoczne informacje: własna ręka, własne zakryte karty, publiczna plansza, dostępne akcje, pula nieznanych kart.
- [ ] Silnik jako jedyne źródło pełnego stanu; bot nie może podejrzeć talii ani ręki przeciwnika.
- [ ] Limit czasu na ruch; nielegalny ruch, timeout lub crash = walkower.
- [ ] Mock bot w testach kontraktu.

### 4. Adaptery botów
- [ ] Struktura `bots/<nazwa>/` z przypiętym commitem i informacją o licencji.
- [ ] Baseline: `random` i `greedy`.
- [ ] Adapter każdego wybranego bota (30–150 linii): port logiki decyzyjnej albo wrapper tłumaczący protokół.

### 5. Runner turniejowy
- [ ] Round-robin, K seedowanych partii na parę z zamianą pierwszego gracza.
- [ ] Punktacja: wygrana = 1, remis = 0,5.
- [ ] Wyniki w CSV/Markdown, replaye w JSONL.
- [ ] Odtwarzanie partii z replayu.

### 6. Turnieje
- [ ] Smoke test: baseline'y i 2–3 boty.
- [ ] Zamrożenie protokołu jako v1.
- [ ] Pełny turniej i ranking najlepszych botów.

## Szacunek
Silnik + protokół + runner: ok. 1 dzień. Adapter jednego bota: 1–3 h zależnie od jakości kodu źródłowego.
