# felix_keri behaviour spec

A fast, mostly random Hanamikoji bot with a fixed action priority. It plays the
first action kind available in the order secret, trade_off, gift, competition,
with deterministic choices for the first two and uniformly random card picks
for the last two. A boolean parameter `smarterReact` changes only how it answers
a gift offer; everything else is identical between the two variants.

## Choosing a normal action

Look at the action kinds still available to the player and take the first one
present in this priority order:

1. `secret`: play the highest card in hand.
2. `trade_off`: play the two lowest cards in hand.
3. `gift`: pick three cards uniformly at random from the hand (without
   replacement) and offer them.
4. `competition`: pick four cards uniformly at random from the hand (without
   replacement), split them into the first two and the last two as the two
   groups.

The hand is treated as a multiset of card types; duplicate card types are
separate picks. No search, opponent modelling or scoring is performed.

## Answering an offer

1. Competition: choose one of the two groups uniformly at random.
2. Gift with `smarterReact` off: choose one of the offered cards uniformly at
   random.
3. Gift with `smarterReact` on: choose the offered card with the highest card
   value; ties keep the earliest offered position.

## Determinism

Randomness is drawn from an engine-compatible PRNG seeded from a hash of the
visible position (player, round, turn count, active player, hand, available
actions, and the offer being answered). The same position therefore always
yields the same decision, which keeps tests reproducible while still spreading
choices across different positions like the original.

## Variants

1. `felix_keri`: `smarterReact = false`.
2. `felix_smarter_keri`: `smarterReact = true`.
