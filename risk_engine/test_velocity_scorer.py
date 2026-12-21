import unittest
from decimal import Decimal
from velocity_scorer import score_payment_velocity


class TestVelocityScorer(unittest.TestCase):
    def test_standard_usd_velocity(self):
        res = score_payment_velocity([6400, 3600], "USD", 80.0, 20.0)
        self.assertEqual(res["outcome"], "Normal")
        self.assertTrue(0 <= int(res["risk_score"]) <= 100)

    def test_zero_decimal_jpy_uses_iso_4217_minor_units(self):
        # 500 JPY minor units is ¥500, NOT ¥5.00
        res = score_payment_velocity([500, 500], "JPY", 950.0, 100.0)
        self.assertEqual(Decimal(str(res["window_major"])), Decimal("1000"))

    def test_new_customer_zero_std_and_empty_window_do_not_crash(self):
        empty = score_payment_velocity([], "USD", 50.0, 0.0)
        self.assertEqual(empty["outcome"], "Normal")
        zero_std = score_payment_velocity([6400], "USD", 64.0, 0.0)
        self.assertEqual(zero_std["outcome"], "Normal")


if __name__ == "__main__":
    unittest.main()
