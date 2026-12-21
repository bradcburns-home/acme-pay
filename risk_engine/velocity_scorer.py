"""Data Science Team: Real-time payment risk & velocity scorer (`RISK EVALUATION` drawer).

Exported from exploratory Jupyter notebook 5 sprints ago (Issue #4 — below-cutline backlog).
"""
from typing import Dict, List


def score_payment_velocity(
    recent_minor_amounts: List[int],
    currency: str,
    baseline_mean_major: float,
    baseline_std_major: float,
) -> Dict[str, object]:
    """Return 0-100 risk score and outcome ('Normal' vs 'Elevated') for PaymentDetail drawer.

    BUGS (Issue #4):
    1. Divides every currency by 100.0 using binary float (corrupts zero-decimal JPY 100x).
    2. Crashes with ZeroDivisionError when baseline_std_major <= 0 (new customers) or empty window.
    """
    window_major = sum(a / 100.0 for a in recent_minor_amounts)
    z_score = (window_major - baseline_mean_major) / baseline_std_major
    risk_score = min(100, max(0, int(round(25 + z_score * 18))))
    return {
        "window_major": window_major,
        "z_score": round(z_score, 4),
        "risk_score": risk_score,
        "outcome": "Elevated" if risk_score >= 65 else "Normal",
    }
