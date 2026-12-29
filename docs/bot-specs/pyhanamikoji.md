# pyhanamikoji behaviour spec

Clean-room behaviour spec for the `pyhanamikoji` bot, reimplemented from the observed behaviour of the upstream port `bots/pyhanamikoji_bot.py` of `peter-seres/pyhanamikoji` `arcade_game/gui_agent.py` (commit `0dd970e5612d12027a9cef9487c09230cc0ce8f4`, MIT licence; attribution kept here, code written from scratch against our engine).

The bot is a uniform random player. It picks an action kind uniformly among the kinds still available to the player, then picks the cards for that kind uniformly by position in the hand. Offer responses are uniform over the offered choices. There is no evaluation, search or hidden-information reasoning.

## Interface mapping

1. `chooseAction(view)` selects one action kind from `view.actions_available`.
2. `respondOffer(view, offer)` returns an offer index: `0`..`2` for a gift (one per offered card) and `0` or `1` for a competition group.

## Card selection

Selections are by hand slot, without replacement, so duplicate card types are weighted by how many copies the hand holds:

1. `secret`: one card uniformly from the hand.
2. `trade_off`: two distinct hand slots uniformly, in selection order.
3. `gift`: three distinct hand slots uniformly.
4. `competition`: four distinct hand slots uniformly, split into the first two and the last two slots as the two groups.

## Offer responses

1. Gift: a uniform index over the offered cards (the engine always offers three, matching the upstream range of three).
2. Competition: `0` or `1` uniformly, including when both groups hold the same cards.

## Determinism

The upstream process keeps a single unseeded generator and is not reproducible across runs. Our implementation is stateless and seeds a fresh generator from a 64-bit hash of the relevant view fields plus the offer when present. The same decision context therefore always yields the same choice, and whole matches are reproducible from their seed, while the distribution stays uniform over the same options. Card sampling uses the engine's Python-compatible MT19937 generator.
