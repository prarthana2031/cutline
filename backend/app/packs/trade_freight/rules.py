from __future__ import annotations

import re
from datetime import date
from decimal import Decimal
from typing import List, Optional, Tuple

from app.core.engine import decimals_match, fuzzy_name_match, to_decimal
from app.core.models import Discrepancy, GuardrailRule, Severity
from .schemas import TradePacket


# Indicative chapter-level RoDTEP rates for demo verification only.
# Production deployments MUST load the official DGFT Appendix 4R ITC-HS schedule
# validated by a licensed CHA / trade-compliance specialist.
INDICATIVE_RODTEP_CHAPTER_RATES = {
    "61": Decimal("0.024"),  # Knitted apparel & clothing accessories
    "62": Decimal("0.024"),  # Woven apparel
    "63": Decimal("0.022"),  # Made-up textile articles
    "87": Decimal("0.010"),  # Auto components / vehicles
}


def _parse_iso_date(value: str) -> date | None:
    try:
        return date.fromisoformat((value or "").strip()[:10])
    except ValueError:
        return None


def run_trade_rules(
    packet: TradePacket,
    enable_lc: bool = True,
    enable_icegate: bool = True,
    guardrails: Optional[List[GuardrailRule]] = None,
) -> Tuple[List[Discrepancy], str]:
    """
    Deterministic validation engine for Freight Forwarders & CHAs.
    Covers Invoice <-> Packing List <-> Draft BL <-> ICEGATE Draft Checklist (+ optional LC).
    """
    inv = packet.commercial_invoice
    pkl = packet.packing_list
    bl = packet.bill_of_lading
    chk = packet.icegate_checklist if enable_icegate else None
    lc = packet.letter_of_credit if enable_lc else None
    results: List[Discrepancy] = []

    # 1. Exact Line-Item Math (qty * unit_price == line_total)
    computed_subtotal = Decimal("0")
    line_math_errors = []
    for idx, item in enumerate(inv.line_items, start=1):
        expected_line = (to_decimal(item.quantity) * to_decimal(item.unit_price)).quantize(
            Decimal("0.01")
        )
        actual_line = to_decimal(item.line_total).quantize(Decimal("0.01"))
        computed_subtotal += actual_line
        if not decimals_match(expected_line, actual_line, Decimal("0.02")):
            line_math_errors.append(
                f"Line {idx}: {int(item.quantity)} x ${item.unit_price:.2f} = ${expected_line}, shown ${actual_line}"
            )

    if line_math_errors:
        results.append(
            Discrepancy(
                rule_id="TRD-001",
                title="Commercial Invoice Line-Item Arithmetic Mismatch",
                severity=Severity.CRITICAL,
                documents=["Commercial Invoice"],
                target_doc_key="commercial_invoice",
                field="line_items",
                expected="Qty x Unit Price == Line Total",
                actual="; ".join(line_math_errors),
                message="Arithmetic discrepancy on Commercial Invoice blocks customs valuation and bank negotiation.",
                estimated_risk_usd=450.0,
                suggested_action="Request corrected Commercial Invoice from shipper.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="TRD-001",
                title="Invoice Line-Item Math",
                severity=Severity.PASS,
                documents=["Commercial Invoice"],
                target_doc_key="commercial_invoice",
                field="line_items",
                expected="Exact Decimal line math",
                actual=f"All {len(inv.line_items)} lines verified",
                message="Every line item quantity x unit price equals line total.",
            )
        )

    # 2. Invoice Grand Total Self-Consistency Trap
    expected_grand = (
        computed_subtotal + to_decimal(inv.freight_and_insurance)
    ).quantize(Decimal("0.01"))
    actual_grand = to_decimal(inv.grand_total).quantize(Decimal("0.01"))
    if inv.line_items and not decimals_match(expected_grand, actual_grand, Decimal("0.05")):
        results.append(
            Discrepancy(
                rule_id="TRD-002",
                title="Invoice Grand Total Checksum Mismatch",
                severity=Severity.CRITICAL,
                documents=["Commercial Invoice"],
                target_doc_key="commercial_invoice",
                field="grand_total",
                expected=f"{inv.currency} {expected_grand:,.2f}",
                actual=f"{inv.currency} {actual_grand:,.2f}",
                message="Sum of lines + freight/insurance disagrees with declared Grand Total.",
                estimated_risk_usd=350.0,
                suggested_action="Reconcile invoice subtotal and grand total before filing.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="TRD-002",
                title="Invoice Grand Total Checksum",
                severity=Severity.PASS,
                documents=["Commercial Invoice"],
                target_doc_key="commercial_invoice",
                field="grand_total",
                expected=f"{inv.currency} {expected_grand:,.2f}",
                actual=f"{inv.currency} {actual_grand:,.2f}",
                message="Invoice grand total checksum verified.",
            )
        )

    # 3. Gross Weight Cross-Check (Invoice <-> Packing List <-> Draft BL)
    gw_inv = to_decimal(inv.gross_weight_kg)
    gw_pkl = to_decimal(pkl.gross_weight_kg)
    gw_bl = to_decimal(bl.gross_weight_kg)
    if not (
        decimals_match(gw_inv, gw_pkl, Decimal("0.5"))
        and decimals_match(gw_pkl, gw_bl, Decimal("0.5"))
    ):
        results.append(
            Discrepancy(
                rule_id="TRD-003",
                title="Gross Weight Transposition on Draft Bill of Lading",
                severity=Severity.CRITICAL,
                documents=["Commercial Invoice", "Packing List", "Draft BL"],
                target_doc_key="bill_of_lading",
                field="gross_weight_kg",
                expected=f"{gw_pkl:,.1f} kg (Packing List & Invoice)",
                actual=f"Draft BL: {gw_bl:,.1f} kg",
                message="Draft BL gross weight differs from Packing List—causes port VGM hold & $125–$250 carrier BL amendment fee.",
                estimated_risk_usd=1450.0,
                suggested_action=f"Send carrier amendment for Draft BL #{bl.bl_number} to update gross weight to {gw_pkl:,.1f} kg.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="TRD-003",
                title="Gross Weight Alignment",
                severity=Severity.PASS,
                documents=["Commercial Invoice", "Packing List", "Draft BL"],
                target_doc_key="bill_of_lading",
                field="gross_weight_kg",
                expected=f"{gw_pkl:,.1f} kg",
                actual=f"{gw_bl:,.1f} kg",
                message="Gross weight matches across Invoice, Packing List, and Draft BL.",
            )
        )

    # 4. Exporter & Consignee Identity Match (Invoice <-> Draft BL)
    exp_ok, exp_score = fuzzy_name_match(inv.exporter_name, bl.shipper_name, 80)
    con_ok, con_score = fuzzy_name_match(inv.consignee_name, bl.consignee_name, 80)
    if not (exp_ok and con_ok):
        results.append(
            Discrepancy(
                rule_id="TRD-004",
                title="Shipper / Consignee Party Name Mismatch",
                severity=Severity.CRITICAL,
                documents=["Commercial Invoice", "Draft BL"],
                target_doc_key="bill_of_lading",
                field="consignee_name",
                expected=f"{inv.exporter_name} -> {inv.consignee_name}",
                actual=f"{bl.shipper_name} -> {bl.consignee_name} (scores: {exp_score}/{con_score})",
                message="Exporter or Consignee name diverges between Commercial Invoice and Draft BL.",
                estimated_risk_usd=800.0,
                suggested_action="Align legal Shipper and Consignee names across Invoice and Draft BL.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="TRD-004",
                title="Shipper & Consignee Alignment",
                severity=Severity.PASS,
                documents=["Commercial Invoice", "Draft BL"],
                target_doc_key="bill_of_lading",
                field="consignee_name",
                expected=inv.consignee_name,
                actual=bl.consignee_name,
                message="Shipper and Consignee party names match across Invoice and Draft BL.",
            )
        )

    # 5. Package / Carton Count Across Shipping Docs
    if not (inv.total_packages == pkl.total_packages == bl.total_packages):
        results.append(
            Discrepancy(
                rule_id="TRD-005",
                title="Total Package / Carton Count Mismatch",
                severity=Severity.CRITICAL,
                documents=["Commercial Invoice", "Packing List", "Draft BL"],
                target_doc_key="bill_of_lading",
                field="total_packages",
                expected=f"{pkl.total_packages} cartons",
                actual=f"Inv: {inv.total_packages} | BL: {bl.total_packages}",
                message="Piece count mismatch triggers customs short-shipment query and physical exam.",
                estimated_risk_usd=1100.0,
                suggested_action="Confirm physical dock tally and align package count before manifest lock.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="TRD-005",
                title="Package / Carton Count",
                severity=Severity.PASS,
                documents=["Commercial Invoice", "Packing List", "Draft BL"],
                target_doc_key="packing_list",
                field="total_packages",
                expected=f"{pkl.total_packages} cartons",
                actual=f"{bl.total_packages} cartons",
                message="Carton counts match across all transport documents.",
            )
        )

    # 6. HS / HSN Tariff Code Format Check (Numeric Length Only — Not Legal Classification)
    bad_hs = []
    for item in inv.line_items:
        digits = re.sub(r"[\s.\-]", "", item.hs_code or "")
        if not (digits.isdigit() and len(digits) in (6, 8, 10)):
            bad_hs.append(f"'{item.hs_code}' ({item.description[:22]})")
    if bad_hs:
        results.append(
            Discrepancy(
                rule_id="TRD-006",
                title="Malformed HS / HSN Numeric Code Format",
                severity=Severity.CRITICAL,
                documents=["Commercial Invoice"],
                target_doc_key="commercial_invoice",
                field="hs_code",
                expected="6, 8, or 10-digit numeric HS/HSN code",
                actual="; ".join(bad_hs),
                message="HS code format check failed (numeric length validation; legal tariff classification still requires CHA review).",
                estimated_risk_usd=650.0,
                suggested_action="Correct numeric ITC-HS code format on Commercial Invoice & Checklist.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="TRD-006",
                title="HS / HSN Code Format Check",
                severity=Severity.PASS,
                documents=["Commercial Invoice"],
                target_doc_key="commercial_invoice",
                field="hs_code",
                expected="6/8/10-digit numeric format",
                actual=", ".join(i.hs_code for i in inv.line_items),
                message="All line items carry valid numeric HS code format (format check only).",
            )
        )

    # 6. ICEGATE Draft Checklist Checks (SB005 & RoDTEP — Huge CHA/Exporter Pain!)
    if chk:
        if chk.declared_invoice_number.strip() != inv.invoice_number.strip():
            results.append(
                Discrepancy(
                    rule_id="ICE-SB005",
                    title="ICEGATE SB005 Risk: Invoice Number Punctuation Mismatch",
                    severity=Severity.CRITICAL,
                    documents=["Commercial Invoice", "ICEGATE Checklist"],
                    target_doc_key="icegate_checklist",
                    field="declared_invoice_number",
                    expected=inv.invoice_number,
                    actual=chk.declared_invoice_number,
                    message="Hyphen/slash mismatch between Invoice and Shipping Bill Checklist causes GSTR-1 matching failure (SB005) and freezes IGST refund.",
                    estimated_risk_usd=1650.0,
                    suggested_action=f"Edit ICEGATE Checklist invoice number to exact '{inv.invoice_number}' before Shipping Bill filing.",
                )
            )
        else:
            results.append(
                Discrepancy(
                    rule_id="ICE-SB005",
                    title="ICEGATE SB005 Invoice Match",
                    severity=Severity.PASS,
                    documents=["Commercial Invoice", "ICEGATE Checklist"],
                    target_doc_key="icegate_checklist",
                    field="declared_invoice_number",
                    expected=inv.invoice_number,
                    actual=chk.declared_invoice_number,
                    message="Exact character-for-character invoice match with GSTR-1 / ICEGATE.",
                )
            )

        # Check indicative chapter eligibility before flagging RODTEPN,
        # and calculate indicative scrip on FOB value (not CIF grand_total).
        eligible_rates = [
            INDICATIVE_RODTEP_CHAPTER_RATES[re.sub(r"\D", "", item.hs_code or "")[:2]]
            for item in inv.line_items
            if re.sub(r"\D", "", item.hs_code or "")[:2] in INDICATIVE_RODTEP_CHAPTER_RATES
        ]
        if eligible_rates and chk.rodtep_flag.strip().upper() != "RODTEPY":
            fob_basis = to_decimal(chk.fob_value_usd) if chk.fob_value_usd > 0 else computed_subtotal
            indicative_rate = max(eligible_rates)
            est_scrip = float((fob_basis * indicative_rate).quantize(Decimal("0.01")))
            results.append(
                Discrepancy(
                    rule_id="ICE-RODTEP",
                    title="RoDTEP Export Incentive Disabled on Eligible Chapter",
                    severity=Severity.CRITICAL,
                    documents=["ICEGATE Checklist"],
                    target_doc_key="icegate_checklist",
                    field="rodtep_flag",
                    expected="RODTEPY (Verify DGFT Appendix 4R)",
                    actual=chk.rodtep_flag,
                    message=(
                        f"Filing EGM with RODTEPN risks forfeiting RoDTEP scrip on eligible HS chapters "
                        f"(indicative ~{float(indicative_rate * 100):.1f}% of FOB ${float(fob_basis):,.2f}; "
                        f"confirm exact ITC-HS rate in DGFT Appendix 4R)."
                    ),
                    estimated_risk_usd=est_scrip,
                    suggested_action="Verify HS eligibility in DGFT Appendix 4R and set RoDTEP to 'RODTEPY' prior to filing.",
                )
            )
        elif eligible_rates:
            results.append(
                Discrepancy(
                    rule_id="ICE-RODTEP",
                    title="RoDTEP Incentive Claim Flag",
                    severity=Severity.PASS,
                    documents=["ICEGATE Checklist"],
                    target_doc_key="icegate_checklist",
                    field="rodtep_flag",
                    expected="RODTEPY",
                    actual=chk.rodtep_flag,
                    message="RoDTEP export incentive claimed on checklist (verify final rate against Appendix 4R).",
                )
            )
        else:
            results.append(
                Discrepancy(
                    rule_id="ICE-RODTEP",
                    title="RoDTEP Eligibility Not Flagged (Non-Listed Chapter)",
                    severity=Severity.PASS,
                    documents=["ICEGATE Checklist"],
                    target_doc_key="icegate_checklist",
                    field="rodtep_flag",
                    expected="Verify chapter eligibility manually",
                    actual=chk.rodtep_flag,
                    message="HS chapters are outside the demo eligible-chapter list; no RoDTEP blocker raised.",
                )
            )

    # 7. Port Routing Alignment
    pol_ok, _ = fuzzy_name_match(inv.port_of_loading, bl.port_of_loading, 78)
    pod_ok, _ = fuzzy_name_match(inv.port_of_discharge, bl.port_of_discharge, 78)
    if not (pol_ok and pod_ok):
        results.append(
            Discrepancy(
                rule_id="TRD-008",
                title="Port of Loading / Discharge Routing Mismatch",
                severity=Severity.CRITICAL,
                documents=["Commercial Invoice", "Draft BL"],
                target_doc_key="bill_of_lading",
                field="port_of_discharge",
                expected=f"{inv.port_of_loading} -> {inv.port_of_discharge}",
                actual=f"{bl.port_of_loading} -> {bl.port_of_discharge}",
                message="Discharge/loading ports disagree between Commercial Invoice and Draft BL.",
                estimated_risk_usd=1200.0,
                suggested_action="Align port names/UNLOCODEs across Invoice and Draft BL.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="TRD-008",
                title="Port Routing Alignment",
                severity=Severity.PASS,
                documents=["Commercial Invoice", "Draft BL"],
                target_doc_key="bill_of_lading",
                field="port_of_discharge",
                expected=f"{inv.port_of_loading} -> {inv.port_of_discharge}",
                actual=f"{bl.port_of_loading} -> {bl.port_of_discharge}",
                message="Loading and discharge UN/LOCODE ports verified.",
            )
        )

    # 8. Optional Letter of Credit (UCP 600) Checks
    if lc:
        if (inv.incoterms or "").strip().upper() != (lc.incoterms or "").strip().upper():
            results.append(
                Discrepancy(
                    rule_id="UCP-600-INC",
                    title="Optional LC Check: Incoterms Mismatch",
                    severity=Severity.WARNING,
                    documents=["Commercial Invoice", "Letter of Credit"],
                    target_doc_key="letter_of_credit",
                    field="incoterms",
                    expected=f"{lc.incoterms.upper()} (LC #{lc.lc_number})",
                    actual=f"{inv.incoterms.upper()} (Invoice)",
                    message="Invoice Incoterms differ from attached LC copy—notify exporter before bank presentation.",
                    estimated_risk_usd=500.0,
                    suggested_action=f"Confirm with exporter whether Invoice should state '{lc.incoterms.upper()}'.",
                )
            )

        ship_dt = _parse_iso_date(bl.shipped_on_board_date)
        latest_dt = _parse_iso_date(lc.latest_shipment_date)
        if ship_dt and latest_dt and ship_dt > latest_dt:
            days_late = (ship_dt - latest_dt).days
            results.append(
                Discrepancy(
                    rule_id="UCP-600-20",
                    title="Optional LC Check: BL On-Board Date Past LC Cutoff",
                    severity=Severity.WARNING,
                    documents=["Draft BL", "Letter of Credit"],
                    target_doc_key="letter_of_credit",
                    field="shipped_on_board_date",
                    expected=f"<= {lc.latest_shipment_date}",
                    actual=f"{bl.shipped_on_board_date} (+{days_late}d)",
                    message="On-board date exceeds LC latest shipment date.",
                    estimated_risk_usd=750.0,
                    suggested_action="Alert exporter to obtain buyer LC amendment if negotiating under LC.",
                )
            )

        # UCP 600 Art. 30 amount tolerance check
        tol_factor = Decimal("1") + (to_decimal(lc.amount_tolerance_pct) / Decimal("100"))
        max_lc_allowed = (to_decimal(lc.max_amount) * tol_factor).quantize(Decimal("0.01"))
        if actual_grand > max_lc_allowed:
            over_amt = actual_grand - max_lc_allowed
            results.append(
                Discrepancy(
                    rule_id="UCP-600-AMT",
                    title="Optional LC Check: Invoice Total Exceeds LC Max Tolerance",
                    severity=Severity.WARNING,
                    documents=["Commercial Invoice", "Letter of Credit"],
                    target_doc_key="letter_of_credit",
                    field="grand_total",
                    expected=f"<= {lc.currency} {max_lc_allowed:,.2f} (+{lc.amount_tolerance_pct}% tol)",
                    actual=f"{inv.currency} {actual_grand:,.2f} (+{over_amt:,.2f} over)",
                    message="Commercial Invoice grand total exceeds LC maximum amount including UCP 600 tolerance.",
                    estimated_risk_usd=float(over_amt),
                    suggested_action="Alert exporter before bank presentation to adjust invoice or request LC amendment.",
                )
            )

    # 9. Custom Workspace Guardrails (Plyxl "Ask for anything" live rules!)
    for gr in guardrails or []:
        if not gr.active:
            continue
        if gr.rule_type == "max_value_hold" and gr.threshold_usd:
            if float(actual_grand) > gr.threshold_usd:
                results.append(
                    Discrepancy(
                        rule_id=f"GR-{gr.id[-3:].upper()}",
                        title=f"Custom Policy Hold: Shipment > ${gr.threshold_usd:,.0f}",
                        severity=Severity.WARNING,
                        documents=["Workspace Guardrail"],
                        target_doc_key="commercial_invoice",
                        field="grand_total",
                        expected=f"<= ${gr.threshold_usd:,.0f} auto-release",
                        actual=f"${float(actual_grand):,.2f}",
                        message=f"Rule by {gr.created_by}: \"{gr.prompt_text}\"",
                        estimated_risk_usd=0.0,
                        suggested_action=f"Requires senior sign-off from {gr.created_by} before ERP posting.",
                    )
                )

    issues = [r for r in results if r.severity != Severity.PASS]
    if issues:
        bullets = "\n".join(
            f"• [{i.rule_id}] {i.title}\n  Expected: {i.expected} | Found: {i.actual}\n  Fix: {i.suggested_action}"
            for i in issues
        )
        draft_msg = (
            f"Subject: URGENT Pre-Cutoff Amendment — {packet.reference_code} (BL #{bl.bl_number})\n\n"
            f"Hi Shipping / Documentation Team,\n\n"
            f"Pre-filing verification flagged {len(issues)} item(s) on {packet.reference_code} before gate-in / ICEGATE submission:\n\n"
            f"{bullets}\n\n"
            f"Please reply with the amended draft PDF(s) prior to today's cutoff so we can lock filing without amendment/demurrage fees.\n\n"
            f"Regards,\nForwarding Operations Desk"
        )
    else:
        draft_msg = (
            f"All {len(results)} deterministic & checklist validations PASSED for {packet.reference_code} "
            f"(Invoice #{inv.invoice_number} / BL #{bl.bl_number}). Ready for 1-click ERP post."
        )

    return results, draft_msg
