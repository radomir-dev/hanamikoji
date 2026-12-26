# Hanamikoji bot protocol v1

Transport: JSON Lines over stdin/stdout (one JSON object per line, no network). The runner starts one bot process per game with the repository root as cwd and kills it after `game_over`.

## Messages

1. Runner sends `{"type":"hello","protocol":1,"time_limit_ms":<int>}`; bot replies `{"name":"<name>","version":"<version>"}`.
2. Runner sends `{"type":"choose_action","id":<int>,"state":<view>}`; bot replies `{"type":"action","id":<int>,"action":<action>}`.
3. Runner sends `{"type":"respond_offer","id":<int>,"state":<view>,"offer":<offer>}`; bot replies `{"type":"choice","id":<int>,"choice":<int>}`.
4. Runner sends `{"type":"game_over","winner_seat":<int>,"reason":"normal"|"forfeit","score":[<int>,<int>]}`.

`id` must be echoed. Every reply must arrive within `time_limit_ms`; timeout, crash, invalid JSON, wrong id/type or an illegal move loses the game by forfeit.

## Actions

Cards are integers `0..6` (geishas with values `[2,2,2,3,3,4,5]`). Hand order is sorted and duplicates are allowed.

1. Secret: `{"action":"secret","card":<int>}`
2. Trade-off: `{"action":"trade_off","cards":[<int>,<int>]}`
3. Gift: `{"action":"gift","cards":[<int>,<int>,<int>]}`
4. Competition: `{"action":"competition","groups":[[<int>,<int>],[<int>,<int>]]}`

For `respond_offer`:

1. Gift offer: `{"kind":"gift","cards":[<int>,<int>,<int>]}`; reply `choice` is `0..2` (index into `cards`) and that card goes to the responder, the other two to the active player.
2. Competition offer: `{"kind":"competition","groups":[[<int>,<int>],[<int>,<int>]]}`; reply `choice` is `0` or `1` and that group goes to the responder, the other to the active player.

## State view

`state` is filtered per player; the engine is the only process that knows the full deck, opponent hand and hidden cards.

| Field | Meaning |
|---|---|
| `player` | this bot's seat (0 or 1) |
| `round`, `turns_taken`, `first_player`, `active_player` | round number (1-based), completed turns in round (0..8), starter of round, current turn seat |
| `geisha_values`, `geisha_owner` | values `[2,2,2,3,3,4,5]` and markers (`-1` none, `0`, `1`) |
| `score` | current charm points per seat |
| `hand`, `drawn_card` | own cards and the card drawn at the start of this turn (if choosing an action) |
| `secret`, `discards` | own face-down secret card and own discarded cards |
| `public` | visible placed-card counts per seat per geisha (`public[seat][geisha]`) |
| `actions_used`, `actions_available` | action tokens per seat and own unused actions |
| `draw_pile_remaining` | cards left in this round's draw pile |
| `unseen_counts` | counts per geisha of cards this player cannot see (opponent hand/secret/discards, removed card, draw pile), excluding face-up offers |
| `round_history` | ordered actions of the current round: `{seat, action, cards, choice?}` or `{seat, action, groups, choice?}`; opponent `secret`/`trade_off` cards are masked as `null`; `choice` is the index selected for Gift/Competition offers (`null` while pending) |

Scoring: after both players take four turns, each geisha won this round moves to the player with more cards (ties leave the marker unchanged). First player to 4 geishas or 11 points wins; if one has 4 geishas and the other 11+ points, the points leader wins. A `max_rounds` safety cap resolves remaining rounds by points, then geishas, then draw.

## Registry

`bots.json` lists `name`, `command`, `language`, `source` and optional `timeout` (seconds, overrides CLI `--timeout` for that bot; used by `buaa_montecarlo`, whose Monte Carlo budget is 1.8 s per move). The initial `hello` handshake has a minimum 15 s startup grace independent of the per-move timeout. The runner supports `--jobs N` to play matches in parallel; per-game seeds and replay filenames stay deterministic.
