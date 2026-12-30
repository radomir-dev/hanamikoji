import unittest

from hanamikoji import ceiling


class CeilingTest(unittest.TestCase):
    def test_round_outcomes_are_feasible_and_allow_ties(self):
        outcomes = ceiling.round_outcomes()
        self.assertTrue(any(-1 in out for out in outcomes))
        self.assertNotIn((0, 0, 0, 0, 0, 0, 0), outcomes)
        for out in outcomes:
            self.assertEqual(len(out), 7)
            self.assertTrue(set(out) <= {-1, 0, 1})

    def test_scoring_and_end_conditions(self):
        marks = (0, 0, 0, 0, -1, -1, -1)
        self.assertEqual(ceiling.geishas(marks, 0), 4)
        self.assertEqual(ceiling.score(marks, 0), 9)
        self.assertTrue(ceiling.ended(marks))

        high = (0, 0, 0, 0, 0, 0, -1)
        self.assertEqual(ceiling.score(high, 0), 16)
        self.assertEqual(ceiling.geishas(high, 0), 6)
        self.assertTrue(ceiling.ended(high))

        self.assertFalse(ceiling.ended((-1,) * 7))

    def test_next_marks_keeps_owner_on_tie(self):
        marks = (0, 1, -1, 0, -1, 1, -1)
        out = (-1, 0, 1, -1, 0, -1, -1)
        self.assertEqual(ceiling.next_marks(marks, out), (0, 0, 1, 0, 0, 1, -1))

    def test_ceilings_report_max_points_and_geishas(self):
        result = ceiling.ceilings()
        points_marks, points, point_geishas, point_round = result["points"]
        geisha_marks, geisha_points, geishas, geisha_round = result["geishas"]
        self.assertEqual(max(points), 18)
        self.assertEqual(max(point_geishas), 6)
        self.assertEqual(max(geishas), 6)
        self.assertEqual(max(geisha_points), 16)
        self.assertTrue(ceiling.ended(points_marks))
        self.assertTrue(ceiling.ended(geisha_marks))
        self.assertEqual(point_round, 2)
        self.assertEqual(geisha_round, 2)


if __name__ == "__main__":
    unittest.main()
