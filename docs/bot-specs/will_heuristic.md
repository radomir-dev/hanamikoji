# will_heuristic behaviour spec

Simple heuristic Hanamikoji bot with four variants of one core: `max`, `min`, `clever` and `random`. It ignores the board, history and visible state except for the current hand, the available action kinds and the pending offer. Card strength is the card's geisha index, which is monotonic with geisha value.

## Interface mapping

`chooseAction(view)` selects a normal action from `view.hand` and `view.actions_available`. Action kinds map to sizes: secret holds 1 card, trade_off 2, gift 3, competition 4 split into two groups of 2. `respondOffer(view, offer)` returns the index the engine expects: a card index in `offer.cards` for a gift, or `0`/`1` for a competition group.

## Choosing a normal action

The hand is treated as a sorted list of card values. Available action kinds are kept in the canonical order secret, trade_off, gift, competition. Selection then depends on the mode:

1. `max`: pick an available action kind uniformly, then choose the cards with the largest total value for that kind.
2. `min`: pick an available action kind uniformly, then choose the cards with the smallest total value for that kind.
3. `clever`: pick an available action kind with a fixed bias that depends on how many kinds remain, then choose cards like `max`.
4. `random`: pick uniformly across every card-index selection: index subsets of the right size for secret, trade_off and gift; for competition every 4-index subset paired in its three distinct ways. This weights duplicate cards the same way as picking positions in the hand.

For `max` and `min` the extreme selection is the requested number of highest or lowest cards. A competition takes those four cards in sorted order and pairs adjacent cards: the two lowest form the first group and the two highest the second.

The `clever` bias weights are expressed as integer shares out of the row sum. Columns are secret, trade_off, gift, competition:

1. Four kinds available: `[9, 54, 24, 11]`.
2. Three kinds available: `[35, 17, 30, 17]`.
3. Two kinds available: `[38, 14, 24, 22]`.
4. One kind available: `[17, 13, 20, 48]`.

Only the columns of currently available kinds are considered and their weights are normalised.

## Responding to an offer

`max` and `clever` answer as follows:

1. Gift: take the earliest card with the highest value (ties go to the lower index); if every offered card is the lowest card value, take the last index.
2. Competition: take the first group only when its total value is strictly greater than the second group's total, otherwise take the second group (ties go to the second group).

`min` answers:

1. Gift: always take the last index.
2. Competition: take the first group only when its total value is strictly less than the second group's total, otherwise take the second group (ties go to the second group).

`random` picks a uniform gift card index or competition group index.

## Randomness

All choices use one seeded pseudo-random generator per bot instance. Two instances with the same seed given the same sequence of requests produce the same decisions.
