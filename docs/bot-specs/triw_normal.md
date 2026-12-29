# triw_normal behaviour spec

Deterministic heuristic bot for Hanamikoji. It looks only at the structured player view and pending offer, ranks one-turn candidates with cheap majority projections and shallow worst-case simulations, and picks the first applicable rule in a fixed priority list. No randomness, sampling or clock is involved, so the same view and offer always give the same move.

## Interface mapping

`chooseAction(view)` selects a normal action from cards the player holds and action kinds not yet used this round. `respondOffer(view, offer)` returns the engine's offer index: a position in `offer.cards` for a gift, or `0`/`1` for a competition group. All legal candidate moves are restored from the view on every call; no state is carried between calls.

## Position model

For the acting seat it reads its public region, the opponent's public region, its own known discards, its known secret card, used action kinds per seat and the board owners. The deck count of a geisha is the geisha's value: the seven values `[2, 2, 2, 3, 3, 4, 5]`. Discarding known copies of a geisha reduces its remaining card pool.

For a geisha, the owner is the seat marked on the board, or neutral. Given its remaining pool size `n`:

1. Neutral geisha needs a strict majority on both sides: `floor(n / 2) + 1`.
2. Owned geisha needs `ceil(n / 2)` for its owner and `floor(n / 2) + 1` for the challenger.

A projection adds optional extra cards to either side and may replace the discard counts or the secret card. It also assumes a fixed eight-card validation capacity per seat: remaining capacity is `8 - validated cards - added cards`, where the acting seat's validated count includes one slot when the secret action has already been used, while the opponent's validated count only counts public cards.

Absolute possession evaluates a geisha in four steps:

1. If my projected count reaches my threshold, the geisha is mine (`+1`).
2. Otherwise, if the opponent's projected count reaches their threshold, it is theirs (`-1`).
3. Otherwise, if I can no longer reach the needed margin even spending all remaining capacity (counting an existing tie as lost when the opponent owns the geisha), it is theirs.
4. Otherwise, if the opponent cannot reach the margin with their remaining capacity (ties lost when I own it), it is mine. Otherwise it is undecided (`0`).

Relative possession first returns a non-zero absolute result; otherwise it compares current projected counts, with an existing owner keeping a tie, and returns `+1`/`-1`/`0`.

A simulation sums geisha values for every geisha each projection awards:
Absolute mode sums only guaranteed results; if the resulting score reaches 11, that side is boosted to `10000` (acting seat) or `1000` (opponent), with the acting-seat check taking precedence when both qualify. Relative mode sums current-leaning results and applies no boost. Candidate comparisons everywhere use the difference `myScore - opponentScore`.

## Normal action priority

The bot tries these rules in order and returns the first that yields a move:

1. **Three equal cards:** if the gift action is unused and the hand holds three copies of a geisha, gift those three copies (lowest geisha index first).
2. **Matching pairs:** if competition is unused, scan geisha types held at least twice and not owned by the opponent. Consider the first two candidates; project giving one copy of each to both sides. Drop a candidate whose geisha becomes guaranteed to the opponent in that projection. If both survive, offer two identical groups, each containing one copy of both geisha types.
3. **Securing discard:** if trade-off is unused, scan distinct card pairs in descending hand order. If discarding both cards makes both geisha types guaranteed mine (`+1`) while neither is already guaranteed without the discard, discard that pair.
4. **Gift by worst case:** if gift is unused, choose a three-card multiset from the hand. The opponent is assumed to choose whichever one card leaves me the worst relative simulation difference; pick the triple that maximises that worst-case difference. Enumerate hand positions in descending order, keeping the first best.
5. **Secret by claim state:** if secret is unused, repeatedly take the highest-value group of card types in hand whose absolute possession is undecided. A single candidate is played unless it is owned by the opponent and not yet guaranteed mine; otherwise it is skipped. For several candidates play one already owned by me, else one with neutral ownership, else one that becomes guaranteed mine when treated as my secret; skip the group if none qualifies. If no group qualifies, play the strongest card type still in hand.
6. **Securing discard fallback:** if trade-off is unused, again look for a pair whose discard guarantees both types and play the first found. Otherwise remember the highest-valued card type that becomes guaranteed mine (`+1`) under discarding it with some other held card and is not already guaranteed to the opponent. If one was found, discard it with the lowest remaining card in hand.
7. **Discard by simulation:** if trade-off is unused, try every hand pair as the discard set and pick the pair with the largest absolute simulation difference, overriding the discard counts with that pair.
8. **Competition:** if competition is unused:
   - with a hand containing 3 or 4 copies of a type, offer the first four cards in ascending order as two pairs; the split is forced;
   - otherwise with a type held exactly twice, take the highest-index duplicated type and the two lowest remaining cards. Project the split (one duplicate in each pair) and the grouped (two duplicates together) offers using absolute possession of that type. If splitting guarantees the opponent that geisha while the grouped offer is non-zero, offer them grouped; if splitting guarantees it for me, offer them split; otherwise evaluate both offers;
   - otherwise take the four lowest cards in ascending order and evaluate their three distinct two-pair splits.
   Each candidate offer is scored by the worse of its two possible outcomes (one group for me and the other for the opponent, or vice versa) under absolute simulation, and the highest worst-case split wins, with the first evaluated kept on ties. Group cards are returned as generated.

If the view is for a competition, pairs come from the lowest four cards; a hand with fewer than four cards cannot occur while competition is available.

## Response choice

1. **Gift:** if all offered cards are equal, choose index `0`. Otherwise evaluate each index by treating the chosen card as mine and the other two as the opponent's in a relative simulation, and pick the first index with the largest difference.
2. **Competition:** if both groups have the same card multiset, choose `0`. Otherwise evaluate each group as mine and the other group as the opponent's in a relative simulation, and pick the first index with the largest difference.

## Test-facing properties

1. Every returned action is legal for the view's hand and unused actions; every response index is a valid offer choice.
2. The bot is a pure function of its inputs: repeated calls on the same position return identical moves, and seeded games produce identical play.
3. Rule priorities and the worst-case projection logic determine choices; no external state, randomness or timing affects decisions.
