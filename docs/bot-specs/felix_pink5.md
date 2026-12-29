# felix_pink5 behaviour spec

Greedy heuristic bot focused on the five-point geisha (the "pink" geisha, card type index 6, the last type). Everything it does is driven by the balance of pink cards between the two public areas. It never searches and uses no randomness: the same view and offer always produce the same choice.

## State it reads

1. From `PlayerView`: the player's seat, hand, own secret card, both public area rows, and available action names.
2. From the offer passed to `respondOffer`: the offered cards or the two groups.
3. Pink edge = pink count in the bot's public row + 1 when the bot's secret is pink, minus pink count in the opponent's public row.
4. A scored move is evaluated as `pinkEdge + ownAdded - oppAdded`, where `ownAdded` and `oppAdded` are counts of pink cards the bot expects to land in each area.

## Choosing a normal action

1. Generate legal actions in the engine's order: secret for each distinct hand card, trade-off pairs, gift triples, then competition partitions of four cards into two pairs.
2. Score each action:
   - Secret card `c`: pink edge plus 1 when `c` is pink (the secret will be placed at round end).
   - Trade-off: pink edge unchanged.
   - Gift of three cards: for every distinct card type present in the gift, assume the opponent takes one copy of that type and the remaining cards go to the bot; the score is the minimum over those possibilities of pink edge plus pink cards remaining minus 1 when the taken type is pink.
   - Competition of two groups: for both possible opponent choices, assume the opponent takes one group and the other group goes to the bot; the score is the minimum over the two possibilities of pink edge plus pinks in the bot's group minus pinks in the opponent's group.
3. Pick the highest score; the earliest action in enumeration order wins a tie. The base pink edge is identical for every candidate, so ranking depends only on the pink additions each move estimates.
4. If no legal action exists, raise an error rather than inventing one.

## Choosing an offer response

1. Use the same scoring helper; the returned integer is an index into the offer (`cards[i]` for a gift, `groups[i]` for a competition) as the engine expects.
2. For a gift index `i`, score pink edge plus pinks among all offered cards except index `i`, minus 1 when `cards[i]` is pink.
3. For a competition index `i`, score pink edge plus pinks in `groups[1 - i]` minus pinks in `groups[i]`.
4. The response formulas count the unselected gift cards, or the unchosen competition group, on the bot's own side and the selected option on the opponent's side. This matches the original bot's scoring; as a result it prefers the first option containing the fewest pink cards.
5. Pick the highest score; the lowest index wins a tie.
