from __future__ import annotations

from decimal import Decimal, InvalidOperation
from typing import Tuple
from rapidfuzz import fuzz


def to_decimal(value: object, default: str = "0") -> Decimal:
    """Convert any numeric or formatted string into exact Decimal (never float math)."""
    if value is None:
        return Decimal(default)
    if isinstance(value, Decimal):
        return value
    cleaned = str(value).strip().replace(",", "").replace("$", "").replace("₹", "")
    if not cleaned:
        return Decimal(default)
    try:
        return Decimal(cleaned)
    except InvalidOperation:
        return Decimal(default)


def decimals_match(a: Decimal, b: Decimal, tolerance: Decimal = Decimal("0.01")) -> bool:
    return abs(a - b) <= tolerance


def fuzzy_name_match(a: str, b: str, threshold: int = 85) -> Tuple[bool, int]:
    """Compare entity or port names tolerating minor spacing/punctuation differences."""
    norm_a = " ".join((a or "").upper().split())
    norm_b = " ".join((b or "").upper().split())
    if not norm_a or not norm_b:
        return False, 0
    score = int(round(fuzz.token_sort_ratio(norm_a, norm_b)))
    return score >= threshold, score


def summarize_discrepancies(discrepancies: list) -> dict:
    critical = sum(1 for d in discrepancies if d.severity.value == "critical")
    warning = sum(1 for d in discrepancies if d.severity.value == "warning")
    passed = sum(1 for d in discrepancies if d.severity.value == "pass")
    total_risk = round(
        sum(d.estimated_risk_usd for d in discrepancies if d.severity.value != "pass"), 2
    )
    readiness = "BLOCKED" if critical > 0 else ("REVIEW_REQUIRED" if warning > 0 else "READY")
    return {
        "readiness": readiness,
        "critical_count": critical,
        "warning_count": warning,
        "passed_count": passed,
        "total_checks": len(discrepancies),
        "estimated_risk_usd": total_risk,
    }
