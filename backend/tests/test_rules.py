import unittest

from app.core.engine import summarize_discrepancies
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
    assert rule_ids["ICE-SB005"] == "critical"    # KCM/26-27/0842 vs KCM-26-27-0842
    assert rule_ids["ICE-RODTEP"] == "critical"   # RODTEPN vs RODTEPY
    assert "MAEU269481022" in draft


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

    def test_manufacturing_rules(self):
        test_manufacturing_demo_catches_overbilling()

    def test_seeded_runs(self):
        test_seeded_shipment_desk_has_four_realistic_jobs()


if __name__ == "__main__":
    unittest.main()
