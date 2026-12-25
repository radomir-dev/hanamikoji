import unittest
from pathlib import Path

from hanamikoji.match import play_match
from hanamikoji.tournament import load_registry

ROOT = Path(__file__).resolve().parent.parent
T3_BRIDGES = {
    "buaa_classmate": ROOT / "bots/vendor/cl0udtide/src/T3/classmate/release.js",
    "cl0udtide_buaa": ROOT / "bots/vendor/cl0udtide/src/T3/t3-as/build/release.js",
    "lazyfish_buaa": ROOT / "bots/vendor/lazyfish/src/T3/t3-as/build/release.js",
}


class T3BotsTest(unittest.TestCase):
    def test_adapters_play_legally(self):
        registry = {entry["name"]: entry for entry in load_registry(ROOT / "bots.json")}
        for index, (name, bridge) in enumerate(T3_BRIDGES.items()):
            if not bridge.exists():
                continue
            with self.subTest(bot=name):
                result = play_match(
                    [registry["random"], registry[name]], 40 + index, 5.0, str(ROOT), max_rounds=30
                )
                self.assertEqual(result["reason"], "normal", result["detail"])


if __name__ == "__main__":
    unittest.main()
