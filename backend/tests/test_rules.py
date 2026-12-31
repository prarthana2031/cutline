import unittest

from app.core.engine import summarize_discrepancies
from app.core.extractor import cross_check_extracted_fields
from app.core.models import GuardrailRule
from app.packs.trade_freight.rules import run_trade_rules
from app.packs.trade_freight.sample_data import get_demo_trade_packet, seed_initial_runs
from app.packs.manufacturing_rfq.rules import run_manufacturing_rules
from app.packs.manufacturing_rfq.sample_data import get_demo_manufacturing_packet


def test_trade_demo_catches_bl_and_icegate_discrepancies():
    packet = get_demo_trade_packet()
    discrepancies, draft = run_trade_rules(packet)
    summary = summarize_discrepancies(discrepancies)
    rule_ids = {d.rule_id: d.severity.value for d in discrepancies}

    assert summary["readiness"] == "BLOCKED"
    assert rule_ids["TRD-003"] == "critical"      # Gross weight 12040 vs 12400
    assert rule_ids["TRD-004"] == "pass"          # Party names aligned
    assert rule_ids["ICE-SB005"] == "critical"    # KCM/26-27/0842 vs KCM-26-27-0842
    assert rule_ids["ICE-RODTEP"] == "critical"   # RODTEPN on eligible Ch. 61
    # Verify RoDTEP estimate is based on FOB (69,250 * 2.4% = 1662.0), not CIF grand_total
    rodtep_disc = next(d for d in discrepancies if d.rule_id == "ICE-RODTEP")
    assert rodtep_disc.estimated_risk_usd == 1662.0
    assert "MAEU269481022" in draft


def test_rodtep_skips_non_listed_chapters():
    packet = get_demo_trade_packet()
    for item in packet.commercial_invoice.line_items:
        item.hs_code = "30049099"  # Pharma chapter not in indicative demo list
    discrepancies, _ = run_trade_rules(packet)
    rodtep_disc = next(d for d in discrepancies if d.rule_id == "ICE-RODTEP")
    assert rodtep_disc.severity.value == "pass"


def test_lc_amount_tolerance_and_guardrail_enforcement():
    packet = get_demo_trade_packet()
    assert packet.letter_of_credit is not None
    packet.letter_of_credit.max_amount = 50000.0
    packet.letter_of_credit.amount_tolerance_pct = 5.0  # Max allowed = 52,500
    guardrails = [
        GuardrailRule(
            id="gr_999",
            prompt_text="Hold shipments above $60,000 for partner sign-off",
            rule_type="max_value_hold",
            threshold_usd=60000.0,
            active=True,
        )
    ]
    discrepancies, _ = run_trade_rules(packet, guardrails=guardrails)
    rule_ids = {d.rule_id: d.severity.value for d in discrepancies}
    assert rule_ids["UCP-600-AMT"] == "warning"
    assert rule_ids["GR-999"] == "warning"


def test_dual_pass_text_agreement_checker():
    packet = get_demo_trade_packet()
    inv = packet.commercial_invoice
    native_text = f"COMMERCIAL INVOICE {inv.invoice_number} TOTAL {inv.grand_total} WEIGHT {inv.gross_weight_kg} PKGS {inv.total_packages}"
    agreed_checks = cross_check_extracted_fields("commercial_invoice", inv, native_text)
    assert agreed_checks and all(c.dual_pass_agreed and not c.needs_human_glance for c in agreed_checks)

    scanned_checks = cross_check_extracted_fields("commercial_invoice", inv, "")
    assert scanned_checks and all(not c.dual_pass_agreed and c.needs_human_glance for c in scanned_checks)


def test_manufacturing_demo_catches_overbilling():
    packet = get_demo_manufacturing_packet()
    discrepancies, draft = run_manufacturing_rules(packet)
    summary = summarize_discrepancies(discrepancies)
    rule_ids = {d.rule_id: d.severity.value for d in discrepancies}

    assert summary["readiness"] == "BLOCKED"
    assert rule_ids["MFG-002"] == "critical"
    assert rule_ids["MFG-003"] == "critical"
    assert summary["estimated_risk_usd"] >= 1200.0
    assert "PO/26-27/4419" in draft


def test_seeded_shipment_desk_has_four_realistic_jobs():
    runs = seed_initial_runs()
    assert len(runs) == 4
    refs = {r.reference_code for r in runs}
    assert "JOB-NSA-0842" in refs
    assert "JOB-MUN-1109" in refs


class RuleEngineTestSuite(unittest.TestCase):
    def test_trade_rules(self):
        test_trade_demo_catches_bl_and_icegate_discrepancies()

    def test_rodtep_chapter_gate(self):
        test_rodtep_skips_non_listed_chapters()

    def test_lc_tolerance_and_guardrails(self):
        test_lc_amount_tolerance_and_guardrail_enforcement()

    def test_dual_pass_text_checker(self):
        test_dual_pass_text_agreement_checker()

    def test_manufacturing_rules(self):
        test_manufacturing_demo_catches_overbilling()

    def test_seeded_runs(self):
        test_seeded_shipment_desk_has_four_realistic_jobs()


if __name__ == "__main__":
    unittest.main()
