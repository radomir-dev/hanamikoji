# felix_robert behaviour spec

Uniform random bot for Hanamikoji. It keeps no state about the game and evaluates nothing: every legal action kind and every card selection within that kind is equally likely, using only the structured `PlayerView` and `Offer` from our engine.

## Interface mapping

`chooseAction(view)` picks an action from `view.actions_available` and cards from `view.hand`. `respondOffer(view, offer)` picks one of the offered options: an index into the offered cards for a gift, or a group index for a competition.

## Choosing an action

1. Pick one action kind uniformly from `view.actions_available`.
2. Sample cards uniformly without replacement from the positions of `view.hand`, so a card type appears with probability proportional to how many copies the hand holds.
3. `secret` takes 1 card and returns it as `card`.
4. `trade_off` takes 2 cards and returns them as `cards`.
5. `gift` takes 3 cards and returns them as `cards`.
6. `competition` takes 4 cards in order and splits them into two groups of two: the first two picks and the last two picks.

## Choosing a response

1. For a gift, pick uniformly one of the three offered card positions, even when some cards have the same type.
2. For a competition, pick uniformly group 0 or group 1, even when both groups contain the same cards.
3. Return the index directly; the engine resolves which cards move to which player.

## Randomness

A single pseudo-random source is consumed in decision order. The implementation uses the engine's MT19937 `Random`; the exported `bot` owns one generator with a fixed seed, and a factory accepts a supplied random source so tests can reproduce and inspect decisions. Two bots built from equally seeded sources produce identical actions and responses for the same sequence of calls.
