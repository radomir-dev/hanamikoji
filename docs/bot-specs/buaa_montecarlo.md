# buaa_montecarlo behaviour spec

Monte Carlo round bot for Hanamikoji. It looks at the player view, builds a hidden-information model of the current round, evaluates every legal move by sampling hidden cards and playing the rest of the round out randomly, and spends a fixed wall-clock budget repeating that comparison. Near the end of the round the random playout switches to exact minimax so the last few moves are evaluated without noise.

The bot only needs the structured `PlayerView` from our engine. It never depends on the text or wire format of any upstream adapter.

## Interface mapping

`chooseAction(view)` handles normal actions and is also used when `view.round_history` ends with an unresolved gift or competition (in that case the legal moves are responses). `respondOffer(view, offer)` picks the index the engine expects: a card index in `offer.cards` for a gift, or `0`/`1` for a competition group. Map the chosen response card or group back to the offer index by matching sorted card values.

## State rebuilt from the view

Working from the current player's perspective (`me` = `view.player`, `opponent` = other seat):

1. Board marks: owner per card type, converted to `+1` for me, `-1` for opponent, `0` when neutral.
2. Used actions per player: the four action kinds with card costs 1 (secret), 2 (trade_off), 3 (gift), 4 (competition).
3. My hand and my known secret are fully known. My public cards, opponent public cards, and my known discards are known. Opponent secret cards and opponent discards are known only as counts of unknown cards, taken from masked history entries.
4. The pending offer, if the last history entry is an unresolved gift or competition: its offered cards/groups and the fact that the current player must respond. Any resolved history contributes its known cards to the known region totals.
5. Known fixed cards = my hand + both public regions + my known secret + known discards + pending offer cards. Opponent secret and discard unknowns are not fixed.
6. Opponent hand size = 6 + (number of opponent action kinds already used) - (sum of their card costs). This is the hand size before their next draw; future draws come from the deck.
7. Deck and unknown pool: the unseen multiset is every card in the deck minus the known fixed cards. Its total must equal opponent hand size + opponent secret unknowns + opponent discard unknowns + 1 face-down removed card + deck size. Deck size = 20 - known fixed card count - opponent secret unknowns - opponent discard unknowns - opponent hand size. If these totals disagree, stop sampling and fall back to the first legal move.

Card types are the seven geisha with deck counts `[2, 2, 2, 3, 3, 4, 5]`.

## Legal moves

A move is represented as one of the four action kinds with a multiset of card types:

1. Normal action: for each action kind not yet used by me, enumerate every distinct multiset drawn from my hand of size 1 (secret), 2 (trade_off), 3 (gift), or 4 split into two unordered 2-card groups (competition). For competition, deduplicate group pairs that differ only by swapping the two groups and order the pair canonically (the group whose card string sorts first goes first).
2. Response: for a gift, one move per distinct card type present in the offered multiset; for a competition, the left group, plus the right group when it differs from the left.
3. Encode every move to a canonical text key: responses start with `-` followed by card letters; normal moves start with `1`..`4` followed by card letters (competition: left group then right group). Card letters are `A`..`G` in type order, repeated by count.
4. Rank candidates by key ascending. A single legal move is returned immediately.

## Sampling a world

Each sample iteration produces one consistent hidden allocation:

1. Take the unseen card pool and shuffle it with a deterministic 64-bit PRNG (splitmix-style: add a golden-ratio-like increment, then xorshift-multiply mixing). Use a fresh generator seeded from the state hash and the iteration seed.
2. Deal the shuffled pool in this order: first `opponent hand size` cards go to opponent's hand; next `opponent secret unknowns` cards go to opponent's hidden secret; next `opponent discard unknowns` cards are discarded; skip 1 card as the face-down removed card; the remainder is the deck.
3. Build the rollout world: board copies the view; my hand is my view hand; opponent hand is the dealt hand; my region starts with my public + my known secret; opponent region starts with opponent public + dealt opponent secret; used actions copy the view; deck is the remainder; active player is me; no draw is pending. If the view has a pending offer, attach it to the world.
4. State seed: a deterministic 64-bit mix of all visible state fields in a fixed order (my hand counts, my public, my secret known/unknown, opponent public, opponent secret known/unknown, discard known/unknown, board owners shifted into unsigned values, used-action flags for both players and all four kinds, and when present the pending actor, kind, cards, both groups and chosen cards). Hashing every field keeps repeated calls on the same position reproducible apart from the time budget.
5. Iteration seeds come successively from a master PRNG seeded by the state hash. Each iteration derives its world seed and its rollout seed by mixing the iteration seed with fixed distinct constants; the rollout seed is shared by all candidate moves in that iteration so candidates face the same continuation random numbers.

## Evaluating a candidate

1. Clone the sampled world and apply the candidate move for me.
2. Play the rest of the round out and score the resolved board.
3. Add the score to the candidate's running sum and increment its visits.

## Rollout continuation

A rollout state tracks board, both hands, both area card-count arrays, used actions per player, the pending offer, the active player, a needs-draw flag, and the deck.

1. The round is finished when all eight action slots are used and no offer is pending.
2. If at most 2 unused action slots remain across both players, stop rolling out randomly and solve the rest exactly (see below).
3. If an offer is pending, generate a uniformly random legal response for the active player and apply it. If no response exists, stop.
4. Otherwise, if the active player needs a draw and the deck is non-empty, pop the last deck card into their hand and clear the flag.
5. Generate a uniformly random legal normal action for the active player, weighted over all distinct legal moves (all multiset choices across every unused action kind, with competition pairs deduplicated up to group order). If none exists, stop.
6. Applying a normal action removes its cards from the actor's hand and marks the kind used. Secret adds its cards to the actor's region, passes the turn, and requests a draw. Trade_off adds nothing, passes the turn, and requests a draw. Gift and competition attach a pending offer for the opponent, make the opponent active, and do not request a draw.
7. Applying a response gives the chosen card(s) to the chooser's region, gives the remaining gift cards or the unchosen competition group to the provider's region, clears the pending offer, makes the chooser active, and requests a draw.
8. When sampling the random response: gift picks uniformly among card types with count in the offer; competition picks one of the two groups uniformly, or the left group only when both groups are identical.

## Exact endgame

When the cutover triggers, recurse from the current rollout state:

1. If finished, score the resolved board.
2. If an offer is pending, enumerate the legal responses; no moves means score now. Maximise over responses when the active player is me and minimise when the active player is the opponent.
3. Otherwise, perform the pending draw if any, then enumerate all legal normal moves; no moves means score now. Again maximise for me and minimise for the opponent, recursing on cloned states.

## Scoring the resolved board

Resolve each geisha: strictly more cards in my region gives me the mark, strictly fewer gives it to the opponent, equal counts leave the existing board mark unchanged. Then compute from my perspective:

1. `myScore`, `oppScore`: sum of geisha values (2,2,2,3,3,4,5) for card types owned by each side. `myCount`, `oppCount`: number of owned geishas.
2. `scoreDiff = myScore - oppScore`, `countDiff = myCount - oppCount`.
3. Tier bias from board ownership (+1 me, -1 opponent, 0 neutral): `32*G + 16*F + 8*(D+E) + 4*(A+B+C)` using card type order A..G.
4. `base = 5000*scoreDiff + 200*countDiff + tierBias`.
5. If `myScore >= 11` or (`myCount >= 4` and `oppScore < 11`), return `1_000_000 + base`.
6. If `oppScore >= 11` or (`oppCount >= 4` and `myScore < 11`), return `-1_000_000 + base`.
7. Otherwise return `base`.

Aggregate candidate comparison: candidate A beats B when `A.sum * B.visits > B.sum * A.visits`; if equal, the lexicographically smaller canonical key wins.

## Root loop and budget

1. Budget is 1.8 seconds per decision using a monotonic clock.
2. Before each iteration, check the deadline. Also stop if the previous iteration's duration would not fit in the remaining time.
3. When there are at least 96 candidates, run a warmup of up to 10 iterations, capped by the sample limit if a test limit is configured. Once at least 8 warmup iterations have completed, prune the candidate list.
4. Prune: sort candidates by aggregate comparison; first pass keeps the best candidate of each action kind (up to the keep count) for diversity, second pass fills remaining slots by rank from the rest. Keep count is 24 when the list had at least 96 candidates, 18 when at least 48, otherwise 12. If the list fits the keep count, leave it unchanged.
5. Continue sampling the retained candidates after pruning until the deadline, previous-iteration check, or optional sample limit triggers.
6. If no sample completed, return the best-ranked legal move. Otherwise return the candidate with the best aggregate comparison over all retained candidates, ties broken by canonical key.

Pseudo-structure:

```
choose(view):
  moves = legalMoves(view) ranked by key
  if moves.length == 1: return moves[0]
  candidates = moves with zeroed sum/visits
  if candidates.length >= 96:
    warmup up to 10 samples
    if samples >= 8: candidates = prune(candidates)
  while budget remains and sample fits:
    world = sampleWorld(stateHash, iterationSeed)
    for each candidate: apply, score rollout, add sum, visits += 1
  return best candidate by aggregate comparison, else moves[0]
```

## Performance notes

1. Sampling builds the pool and shuffles once per iteration; each candidate clones the world and shares the rollout seed.
2. The exact solver is only entered with at most two action slots left, which keeps the branching small; no memoisation is required.
3. Keep the hot loop allocation-light: fixed-size seven-element arrays for card counts, typed arrays optional.

## Own implementation decisions

1. The 64-bit splitmix-style generator drives the world shuffle and iteration seeds; the rollout continuation uses a faster 32-bit Park-Miller generator seeded from the shared rollout seed, and multiset enumeration prunes directly by hand counts. Both keep rollouts deterministic and comparable across candidates while raising samples per budget.
