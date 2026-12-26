import unittest
from pathlib import Path

from bots import triw_api
from bots.triw_normal_bot import ALGO_PATH
from hanamikoji import rules
from hanamikoji.match import play_match
from hanamikoji.tournament import load_registry

ROOT = Path(__file__).resolve().parent.parent


class TriwApiTest(unittest.TestCase):
    def test_view_backed_accessors(self):
        game = rules.Game(21, max_rounds=10)
        state = game.view(0)
        triw_api._set_context(state)
        self.assertEqual(triw_api.id_joueur(), triw_api.joueur.JOUEUR_1)
        self.assertEqual(triw_api.id_adversaire(), triw_api.joueur.JOUEUR_2)
        self.assertEqual(triw_api.manche(), 0)
        self.assertEqual(triw_api.tour(), 0)
        self.assertEqual(triw_api.cartes_en_main(), state["hand"])
        self.assertEqual(triw_api.carte_piochee(), state["drawn_card"])
        self.assertEqual(triw_api.nb_cartes(triw_api.id_joueur()), len(state["hand"]))
        self.assertEqual(triw_api.nb_cartes(triw_api.id_adversaire()), len(game.hands[1]))
        self.assertEqual(triw_api.possession_geisha(0), triw_api.joueur.EGALITE)
        self.assertFalse(
            triw_api.est_jouee_action(triw_api.id_joueur(), triw_api.action.VALIDER)
        )
        self.assertFalse(
            triw_api.est_jouee_action(triw_api.id_adversaire(), triw_api.action.PREMIER_JOUEUR)
        )
        self.assertEqual(
            triw_api.tour_precedent(),
            triw_api.action_jouee(triw_api.action.PREMIER_JOUEUR, -1, -1, -1, -1),
        )

    def test_offer_accessors_and_recording(self):
        triw_api._set_context(
            {"player": 0}, {"kind": "gift", "cards": [2, 3, 4]}
        )
        self.assertEqual(
            triw_api.tour_precedent(),
            triw_api.action_jouee(triw_api.action.CHOIX_TROIS, 2, 3, 4, -1),
        )
        self.assertEqual(triw_api.repondre_choix_trois(1), triw_api.error.OK)
        self.assertEqual(triw_api._take_choice(), 1)
        self.assertEqual(triw_api.repondre_choix_trois(0), triw_api.error.ACTION_DEJA_JOUEE)
        triw_api._set_context(
            {"player": 1}, {"kind": "competition", "groups": [[0, 1], [5, 6]]}
        )
        self.assertEqual(
            triw_api.tour_precedent(),
            triw_api.action_jouee(triw_api.action.CHOIX_PAQUETS, 0, 1, 5, 6),
        )
        self.assertEqual(triw_api.action_choix_paquets(0, 1, 5, 6), triw_api.error.OK)
        self.assertEqual(
            triw_api._take_choice(),
            {"action": "competition", "groups": [[0, 1], [5, 6]]},
        )

    def test_action_recording(self):
        triw_api._set_context({"player": 0, "actions_used": [[], []]})
        self.assertEqual(triw_api.action_valider(4), triw_api.error.OK)
        self.assertEqual(triw_api._take_choice(), {"action": "secret", "card": 4})
        self.assertTrue(
            triw_api.est_jouee_action(triw_api.id_joueur(), triw_api.action.VALIDER)
        )


@unittest.skipUnless(ALGO_PATH.exists(), "run bots/setup_triw.sh first")
class TriwIntegrationTest(unittest.TestCase):
    def test_triw_vs_random(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        result = play_match(
            [registry["random"], registry["triw_normal"]],
            80,
            10.0,
            str(ROOT),
            max_rounds=30,
        )
        self.assertEqual(result["reason"], "normal", result["detail"])


if __name__ == "__main__":
    unittest.main()
