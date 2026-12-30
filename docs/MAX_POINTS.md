# Ile maksymalnie punktów można zdobyć w Hanamikoji?

Zawsze zastanawiałem się, ile punktów da się wycisnąć z Hanamikoji, gdy nikt nie musi grać „normalnie”. W zwykłej grze wynik jest wypadkową tasowania, ukrytych kart i decyzji przeciwnika. Tutaj pytanie brzmi inaczej: **jaka jest górna granica, jeśli obaj gracze współpracują, znają całą talię i sami ustalają początkowe ustawienie oraz kartę do pudełka?**

Odpowiedź: **maksymalnie 18 punktów i 6 gejsz jednego gracza**. Co ciekawe, oba maksima można osiągnąć w tym samym układzie.

## Model

W jednej rundzie gracze mają po 8 kart w swoich stosach, 4 karty są spalane przez Eliminacje, a 1 trafia do pudełka. Pełna talia ma 21 kart: gejsze warte 2, 2, 2, 3, 3, 4 i 5 punktów.

Przy pełnej współpracy i dowolnie ustawionej talii każdy podział 16 kart na stosy 8/8 jest osiągalny. Dla każdej gejszy wybieramy więc liczby kart `(a, b)` trafiających do stosów graczy, takie że:

- `a + b` nie przekracza liczby kopii danej gejszy w talii,
- `sum(a) = 8` i `sum(b) = 8`.

Gejszę zdobywa gracz z większą liczbą kart; przy remisie właściciel gejszy się nie zmienia. Takich różnych wyników pojedynczej rundy jest 1571. Przeszukanie wszystkich osiągalnych stanów gejsz daje 1135 stanów, z czego 792 są stanami końcowymi. Każda gra kończy się najpóźniej w drugiej rundzie.

## Wyniki

| Cel | Maksimum | Szczegóły |
|---|---:|---|
| Punkty jednego gracza | **18** | 6 gejsz; rywal ma 3 punkty i 1 gejszę |
| Gejsze jednego gracza | **6** | 16–18 punktów zależnie od zdobytych gejsz |
| Gejsze obu graczy razem | 7 | wszystkie gejsze, 21 punktów łącznie (podział 5/2 gejsze, 14/7 punktów) |
| Wynik przegranego | 10 punktów, 3 gejsze | wygrany ma 11 punktów i 4 gejsze, już w pierwszej rundzie |

Siedem gejsz jednego gracza jest niemożliwe: gdyby wygrywał każdą gejszę, różnica jego kart nad kartami przeciwnika wyniosłaby co najmniej 7, a obaj mają po 8 kart w stosach.

Dziewiętnaście punktów jest arytmetycznie możliwe przy sześciu gejszach (2+2+3+3+4+5), ale w przeszukaniu nieosiągalne. Maksymalny wynik to 18 punktów.

## Konkretny układ na 18 punktów

Oznaczmy gejsze jako `G0,G1,G2` (po 2 punkty), `G3,G4` (po 3 punkty), `G5` (4 punkty) i `G6` (5 punktów). `P0` wygrywa, `P1` przegrywa. `P0` zaczyna pierwszą rundę, więc `P1` zaczyna drugą. Przy odwrotnym starcie wystarczy zamienić graczy miejscami.

W obu rundach karta do pudełka to `G0`. Kolejność akcji każdego gracza to Sekret, Kompromis, Podwójny Podarunek, Eliminacja.

### Runda 1

Ręce początkowe:

- `P0`: `[G0,G1,G2,G3,G4,G6]`
- `P1`: `[G4,G5,G5,G6,G6,G6]`

Dobieranie jest naprzemienne, począwszy od `P0`: `G3, G5, G6, G5, G1, G3, G2, G4`. Innymi słowy `P0` dobiera `G3,G6,G1,G2`, a `P1` dobiera `G5,G5,G3,G4`.

| Tura gracza | `P0` | `P1` |
|---:|---|---|
| 1 | Sekret `G0` | Sekret `G4` |
| 2 | Kompromis `[G3,G4,G6]` — `P1` bierze `G6` | Kompromis `[G5,G5,G6]` — `P0` bierze `G6` |
| 3 | Podwójny Podarunek `[[G1,G2],[G3,G6]]` — `P1` bierze `[G3,G6]` | Podwójny Podarunek `[[G6,G6],[G5,G5]]` — `P0` bierze `[G5,G5]` |
| 4 | Eliminacja `[G1,G2]` | Eliminacja `[G3,G4]` |

Po rundzie `P0` ma `G0,G1,G2`, `P1` ma `G6`, a `G3,G4,G5` są remisowe. Wynik: 6:5 punktów i 3:1 gejsze, więc gra trwa.

### Runda 2

Ręce początkowe:

- `P0`: `[G1,G3,G4,G5,G6,G6]`
- `P1`: `[G1,G3,G3,G4,G5,G6]`

Dobieranie zaczyna `P1`: `G2 (P1), G2 (P0), G5 (P1), G4 (P0), G6 (P1), G0 (P0), G6 (P1), G5 (P0)`.

| Tura gracza | `P0` | `P1` |
|---:|---|---|
| 1 | Sekret `G1` | Sekret `G1` |
| 2 | Kompromis `[G3,G4,G5]` — `P1` bierze `G3` | Kompromis `[G3,G4,G5]` — `P0` bierze `G4` |
| 3 | Podwójny Podarunek `[[G6,G6],[G2,G4]]` — `P1` bierze `[G2,G4]` | Podwójny Podarunek `[[G3,G6],[G2,G5]]` — `P0` bierze `[G2,G5]` |
| 4 | Eliminacja `[G0,G5]` | Eliminacja `[G6,G6]` |

W drugiej rundzie `P1` wygrywa `G3`, a `P0` wygrywa `G4,G5,G6`; remisy na `G0,G1,G2` zostawiają te gejsze u `P0`. Ostatecznie `P0` ma `G0,G1,G2,G4,G5,G6`, czyli 2+2+2+3+4+5 = **18 punktów i 6 gejsz**, a `P1` ma `G3`, czyli 3 punkty i 1 gejszę.

## Czy to jeden przypadek?

Nie, to cała klasa układów. Dla 18 punktów istnieją 4 końcowe konfiguracje gejsz: wybór zwycięzcy i wybór, którą z dwóch gejsz po 3 punkty zatrzymuje przegrany. Dla jednej konfiguracji jest 191 różnych par (stan po pierwszej rundzie, wynik drugiej rundy), a dla wszystkich czterech 764. Do tego dochodzi wiele podziałów kart w rundach: dla dwóch wyników użytych w powyższym przykładzie jest 13 i 16 możliwych podziałów 8/8.

## Zastrzeżenie

To nie jest bot ani strategia do zwykłej gry. Model zakłada pełną współpracę, otwarte karty i swobodne ustawienie talii, więc wyliczone 18 punktów jest górną granicą osiągalną tylko w takich warunkach. W normalnej grze z tasowaniem i przeciwnikiem grającym przeciwko nam taki wynik nie jest gwarantowany.

## Odtworzenie

Wyniki liczy moduł `hanamikoji/ceiling.py`:

```sh
python3 -m hanamikoji.ceiling
python3 -m unittest tests.test_ceiling
```
