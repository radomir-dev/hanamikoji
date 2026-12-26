import json
import tempfile
import unittest
from pathlib import Path

from review import load_log
from review.events import BgaLogError, _direct_gift, extract_game
from review.store import list_logs, load_log_raw, log_id, save_log

ROOT = Path(__file__).resolve().parent.parent
FIXTURE = ROOT / "tests" / "fixtures" / "bga-rematch.logs"
JAS = "94290949"
STASZEK = "84939614"


class ReviewBgaLogTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.log = load_log(FIXTURE)
        cls.steps = cls.log["steps"]

    def _step(self, round_number, kind, actor=None, action=None):
        return next(
            step for step in self.steps
            if step["round"] == round_number and step["kind"] == kind
            and (actor is None or step["actor"] == actor)
            and (action is None or (step.get("action") or {}).get("action") == action)
        )

    def test_loads_three_rounds_and_final_score(self):
        self.assertEqual([player["name"] for player in self.log["players"]],
                         ["JasJones123", "staszek_alcatraz"])
        self.assertEqual([round_["number"] for round_ in self.log["rounds"]], [1, 2, 3])
        self.assertEqual([round_["first_player"] for round_ in self.log["rounds"]],
                         [JAS, STASZEK, JAS])
        self.assertEqual(len(self.steps), 63)
        self.assertEqual(self.log["final"], {
            "marks": [-1, 1, 0, 0, 0, 0, 1],
            "score": [12, 7],
            "geishas": [4, 2],
            "winner": 0,
        })

    def test_each_round_has_all_steps_and_empties_hands(self):
        for round_number in (1, 2, 3):
            steps = [step for step in self.steps if step["round"] == round_number]
            kinds = [step["kind"] for step in steps]
            self.assertEqual(kinds[0], "round_start")
            self.assertEqual(kinds[-1], "score")
            self.assertEqual(kinds.count("action"), 8)
            self.assertEqual(kinds.count("response"), 4)
            self.assertEqual(kinds.count("draw"), 7)
            self.assertEqual(steps[-1]["after"]["truth"]["hands"], [[], []])
            self.assertEqual(steps[-1]["after"]["truth"]["secrets"],
                             steps[-1]["revealed_secrets"])

    def test_direct_gift_gift_offers_three_cards_and_keeps_the_forced_choice(self):
        event = {
            "move_id": 12, "time": 1,
            "args": {
                "player_id": "a", "opponent_id": "b", "action_number": 3,
                "opponent_cards": [{"type": 6}], "placed_cards": [{"type": 6}, {"type": 6}],
            },
        }
        action, response = _direct_gift(event)
        self.assertEqual(action["action"], {"action": "gift", "cards": [6, 6, 6]})
        self.assertEqual(response["choice"], 0)
        self.assertEqual(response["chosen_cards"], [6])
        self.assertEqual(response["actor"], "b")

    def test_direct_gift_is_a_competition_without_choice(self):
        response = next(
            step for step in self.steps
            if step["round"] == 2 and step["kind"] == "response"
            and step["actor"] == STASZEK and step["choice"] == 0
            and step["chosen_cards"] == [3, 4]
        )
        self.assertEqual(response["before"]["views"][STASZEK]["pending"]["kind"],
                         "competition")

    def test_draw_is_known_only_to_drawer(self):
        draw = self._step(1, "draw", STASZEK)
        self.assertEqual(draw["card"], 6)
        before = draw["before"]["views"][STASZEK]
        after = draw["after"]["views"][STASZEK]
        self.assertEqual(after["hand"].count(6), before["hand"].count(6) + 1)
        self.assertEqual(after["drawn_card"], 6)
        other_before = draw["before"]["views"][JAS]
        other_after = draw["after"]["views"][JAS]
        self.assertIsNone(other_after["drawn_card"])
        self.assertEqual(other_after["hand"], other_before["hand"])
        self.assertEqual(other_after["unseen_counts"], other_before["unseen_counts"])
        self.assertEqual(other_after["hand_counts"][1], before["hand_counts"][1] + 1)

    def test_hidden_secret_stays_hidden_until_score(self):
        secret = self._step(1, "action", JAS, "secret")
        self.assertEqual(secret["action"], {"action": "secret", "card": 5})
        truth = secret["after"]["truth"]
        self.assertEqual(truth["secrets"][0], 5)
        view = secret["after"]["views"][STASZEK]
        self.assertIsNone(view["secret"])
        self.assertTrue(view["opponent_hidden"]["secret"])
        self.assertEqual(view["round_history"][-1]["cards"], [None])
        score = self._step(1, "score")
        self.assertEqual(score["revealed_secrets"], [5, 6])
        revealed = score["after"]["views"][STASZEK]
        self.assertFalse(revealed["opponent_hidden"]["secret"])
        self.assertEqual(revealed["public"], score["after"]["truth"]["public"])

    def test_discards_are_visible_only_to_owner(self):
        discard = self._step(1, "action", STASZEK, "trade_off")
        self.assertEqual(discard["action"], {"action": "trade_off", "cards": [2, 6]})
        own = discard["after"]["views"][STASZEK]
        other = discard["after"]["views"][JAS]
        self.assertEqual(own["discards"], [2, 6])
        self.assertEqual(other["opponent_hidden"]["discards"], 2)
        self.assertEqual(other["discards"], [])
        self.assertEqual(discard["after"]["truth"]["discards"][1], [2, 6])

    def test_unseen_counts_cover_only_hidden_slots(self):
        ids = [player["id"] for player in self.log["players"]]
        for step in self.steps:
            for player_id, view in step["after"]["views"].items():
                other = 1 - ids.index(player_id)
                expected = (
                    view["hand_counts"][other]
                    + (1 if view["opponent_hidden"]["secret"] else 0)
                    + view["opponent_hidden"]["discards"]
                    + view["draw_pile_remaining"]
                    + 1
                )
                self.assertEqual(sum(view["unseen_counts"]), expected,
                                 f"step {step['index']} player {player_id}")
                self.assertTrue(all(count >= 0 for count in view["unseen_counts"]))

    def test_rejects_truncated_log(self):
        payload = json.loads(FIXTURE.read_text(encoding="utf-8"))
        payload["data"]["logs"] = payload["data"]["logs"][:10]
        with self.assertRaises(BgaLogError):
            load_log_from_payload(payload)

    def test_rejects_unknown_structure(self):
        with self.assertRaises(BgaLogError):
            extract_game({"data": {"logs": []}})


def load_log_from_payload(payload):
    from review.replay import build_log
    return build_log(extract_game(payload))


class ReviewStoreTest(unittest.TestCase):
    def setUp(self):
        self.raw = json.loads(FIXTURE.read_text(encoding="utf-8"))
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.store = Path(self.tmp.name)

    def test_uses_table_id_and_deduplicates_identical_content(self):
        first = save_log(self.raw, self.store)
        self.assertEqual(first, {"id": "table-968845101", "duplicate": False})
        second = save_log(json.loads(FIXTURE.read_text(encoding="utf-8")), self.store)
        self.assertEqual(second, {"id": "table-968845101", "duplicate": True})
        self.assertEqual(load_log_raw("table-968845101", self.store), self.raw)
        entries = list_logs(self.store)
        self.assertEqual(entries, [{
            "id": "table-968845101",
            "table_id": "968845101",
            "players": ["JasJones123", "staszek_alcatraz"],
        }])

    def test_same_table_with_different_content_replaces_file(self):
        save_log(self.raw, self.store)
        changed = json.loads(json.dumps(self.raw))
        changed["status"] = 2
        result = save_log(changed, self.store)
        self.assertEqual(result, {"id": "table-968845101", "duplicate": False})
        self.assertEqual(load_log_raw("table-968845101", self.store)["status"], 2)

    def test_falls_back_to_content_hash_without_table_id(self):
        bare = {"status": 1, "data": {"players": [], "logs": [{"move_id": 1}]}}
        reordered = {"data": {"logs": [{"move_id": 1}], "players": []}, "status": 1}
        ident = log_id(bare)
        self.assertTrue(ident.startswith("hash-"))
        self.assertEqual(ident, log_id(reordered))
        save_log(bare, self.store)
        self.assertEqual(list_logs(self.store)[0]["id"], ident)

    def test_rejects_unknown_or_unsafe_id(self):
        for ident in ("missing", "../escape", "", None):
            with self.assertRaises(BgaLogError):
                load_log_raw(ident, self.store)


if __name__ == "__main__":
    unittest.main()
