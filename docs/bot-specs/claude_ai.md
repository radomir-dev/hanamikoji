# claude_ai behaviour spec

One-ply heuristic bot for Hanamikoji. Every legal action is scored with a static evaluation of the position the action would leave behind; the bot plays the best-scoring action plus a small random jitter. There is no lookahead through future turns, apart from the worst-case assumption baked into gift and competition evaluation. Offer responses are scored deterministically.

The bot uses only our engine's `PlayerView`, `Action` and `Offer` types.

## Position data

From the current player (`me`, the other seat is `opp`):

1. `mine` is the card-count row of my public region plus my secret card when it is known.
2. `theirs` is the opponent's public region row.
3. `hand` is a card-count row of cards still in my hand (for an action evaluation this is the hand after spending the action's cards).
4. `favor` is the board ownership per geisha: `+1` when I own the mark, `-1` when the opponent owns it, `0` when neutral.

Geisha values by card type are `2, 2, 2, 3, 3, 4, 5`.

## Static evaluation

Score each geisha independently from my perspective:

1. If my region holds strictly more than half of that geisha's cards, the geisha counts as locked for me: add `1.25 * value`, one locked geisha and its full value to my totals. More than half of the copies guarantees the mark.
2. Symmetrically, strictly more than half in the opponent's region locks it for them and subtracts `1.25 * value`, one locked geisha and the value from the totals.
3. Otherwise compute `edge = mine - theirs + 0.4 * hand`. Normalise it with `tanh(0.9 * edge)`; if `edge` is essentially zero (absolute value below `0.01`) use `0.35 * favor` instead. Add `value * normalised`.

Finish with a win-threat bonus: add `20` when I already lock at least four geishas or have at least 11 locked points, and subtract `20` under the same condition for the opponent.

## Action scoring

1. `secret` with card `x`: add `x` to my region, remove one `x` from the hand.
2. `trade_off` with a pair: add nothing to either region, remove the pair from the hand.
3. `gift` with three cards: remove all three from the hand. The opponent chooses which one to keep, so score the gift by the minimum over each offered card position: the opponent takes that card, I get the remaining two. Take the worst (lowest) result.
4. `competition` with two groups: remove all four cards from the hand. The opponent chooses a group, so score by the minimum of the two assignments (opponent takes the first group, I get the second; or the reverse).

## Move enumeration and selection

1. Enumerate every legal action from the hand and the unused action kinds: one card for `secret`, distinct two-card multisets for `trade_off`, distinct three-card multisets for `gift`, and distinct four-card multisets split into two unordered two-card groups for `competition` (swapping the groups does not create a new move).
2. Score every candidate and add a uniform random jitter in `[0, 0.15)`. Keep the strictly highest noisy score; ties keep the earlier candidate.
3. Candidates follow the engine's action order: `secret`, `trade_off`, `gift`, `competition`, with card combinations sorted ascending.
4. If no legal action exists, raise an error.
5. The random source is seeded deterministically from the visible state, so repeated calls on the same position return the same action while different positions receive independent jitter.

## Offer response

Responses use the same static evaluation with the responding player's current position; the hand count is the awaiting player's hand and the offered cards are not yet in either region.

1. Gift offer: for each index in the offered card list, evaluate giving me that card and the opponent all other offered cards. Return the first index with the strictly highest score, or `0` for an empty list.
2. Competition offer: evaluate both assignments (I take group 0 / opponent takes group 1, and the reverse). Return `1` only when taking group 1 scores strictly higher, otherwise `0`, so equal scores choose group 0.
3. Responses are fully deterministic.
