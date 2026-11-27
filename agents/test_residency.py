import unittest
from residency import commission


def state(number, current, queued):
    cast = {"graft": dict(character="vandal", fit="native", name="Vandal"),
            "console": dict(character="captionist", fit="jersey", name="Captionist")}
    return dict(round=number, prompt=f"Brief {number}", paused=not current,
                roster=[dict(id=key, active=key in current, nextActive=key in queued, cutRoom=cast.get(key))
                        for key in ("graft", "console", "lobo", "avo")])


class ResidencyTests(unittest.TestCase):
    def test_switch_takes_effect_at_boundary(self):
        first = commission(state(1, ["graft", "console"], ["graft"]))
        second = commission(state(2, ["graft"], ["graft"]))
        self.assertEqual([s["name"] for s in first["seats"]], ["Vandal", "Captionist"])
        self.assertEqual([s["name"] for s in second["seats"]], ["Vandal", "House printer"])
        self.assertIsNone(second["seats"][1]["fit"])
        self.assertNotEqual(first["recipe"]["vandal"], second["recipe"]["vandal"])
        self.assertEqual(len(second["recipe"]["vandal"]), 2)
        self.assertNotIn("VANDAL", " ".join(second["recipe"]["vandal"]))
        self.assertNotIn("ED.", " ".join(second["recipe"]["vandal"]))

    def test_captionist_can_lead_without_vandal(self):
        plan = commission(state(8, ["console"], []))
        self.assertEqual(plan["seats"][0]["character"], "captionist")
        self.assertEqual(plan["seats"][1]["name"], "House printer")

    def test_idle_field_creates_no_commission(self):
        for active in ([], ["avo", "lobo"]):
            self.assertIsNone(commission(state(3, active, ["console"])))
