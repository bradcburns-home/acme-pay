"""Data Science Team: Real-time payment risk & velocity scorer (`RISK EVALUATION` drawer).

Hardened with ISO 4217 minor-unit exponents, Decimal precision, and zero-variance / empty-window guards.
"""
from decimal import Decimal, ROUND_HALF_EVEN
from typing import Dict, List

ISO_4217_EXPONENTS: Dict[str, int] = {
    "USD": 2,
    "EUR": 2,
    "GBP": 2,
    "JPY": 0,
}


def score_payment_velocity(
    recent_minor_amounts: List[int],
    currency: str,
    baseline_mean_major: float,
    baseline_std_major: float,
) -> Dict[str, object]:
    """Return 0-100 risk score and outcome ('Normal' vs 'Elevated') for PaymentDetail drawer."""
    exp = ISO_4217_EXPONENTS.get(currency.upper(), 2)
    scale = Decimal(10) ** exp
    window_major = (
        sum((Decimal(int(a)) / scale for a in recent_minor_amounts), Decimal("0"))
        if recent_minor_amounts
        else Decimal("0")
    )

    if not recent_minor_amounts:
        return {
            "window_major": window_major,
            "z_score": 0.0,
            "risk_score": 15,
            "outcome": "Normal",
        }

    mean_dec = Decimal(str(baseline_mean_major))
    std_dec = Decimal(str(baseline_std_major))
    if std_dec <= Decimal("0"):
        z_dec = Decimal("0") if window_major <= mean_dec else Decimal("1.5")
    else:
        z_dec = (window_major - mean_dec) / std_dec

    raw_score = (Decimal("25") + z_dec * Decimal("18")).quantize(
        Decimal("1"), rounding=ROUND_HALF_EVEN
    )
    risk_score = min(100, max(0, int(raw_score)))
    return {
        "window_major": window_major,
        "z_score": float(round(z_dec, 4)),
        "risk_score": risk_score,
        "outcome": "Elevated" if risk_score >= 65 else "Normal",
    }
