from __future__ import annotations

from decimal import Decimal
from typing import List, Tuple

from app.core.engine import decimals_match, fuzzy_name_match, to_decimal
from app.core.models import Discrepancy, Severity
from .schemas import ManufacturingPacket


def run_manufacturing_rules(packet: ManufacturingPacket) -> Tuple[List[Discrepancy], str]:
    """
    Deterministic 3-Way Match Engine (PO <-> GRN/Delivery Challan <-> Supplier Invoice).
    Prevents supplier overbilling, short-delivery payments, and tax calculation errors.
    """
    po = packet.purchase_order
    grn = packet.goods_receipt
    inv = packet.supplier_invoice
    results: List[Discrepancy] = []

    po_by_sku = {item.sku.upper(): item for item in po.items}
    grn_by_sku = {item.sku.upper(): item for item in grn.items}

    # 1. Supplier Name Alignment
    sup_ok, sup_score = fuzzy_name_match(po.supplier_name, inv.supplier_name, 85)
    results.append(
        Discrepancy(
            rule_id="MFG-001",
            title="Supplier Identity Verification" if sup_ok else "Supplier Name Mismatch (PO vs. Invoice)",
            severity=Severity.PASS if sup_ok else Severity.CRITICAL,
            documents=["Purchase Order", "Supplier Invoice"],
            field="supplier_name",
            expected=po.supplier_name,
            actual=inv.supplier_name,
            message=(
                f"Supplier verified ({sup_score}% match)."
                if sup_ok
                else "Invoicing entity does not match approved PO supplier—potential invoice fraud risk."
            ),
            estimated_risk_usd=0.0 if sup_ok else float(to_decimal(inv.grand_total)),
            suggested_action="" if sup_ok else "Hold payment and verify vendor master bank details out-of-band.",
        )
    )

    # 2. Quantity Check: Billed Qty (Invoice) <= Physically Received Qty (GRN)
    qty_issues = []
    qty_overbill_usd = Decimal("0")
    for inv_item in inv.items:
        sku = inv_item.sku.upper()
        grn_item = grn_by_sku.get(sku)
        billed_qty = to_decimal(inv_item.quantity)
        rcvd_qty = to_decimal(grn_item.quantity) if grn_item else Decimal("0")
        if billed_qty > rcvd_qty:
            excess = billed_qty - rcvd_qty
            qty_overbill_usd += excess * to_decimal(inv_item.unit_price)
            qty_issues.append(f"{sku}: billed {billed_qty}, received {rcvd_qty}")

    if qty_issues:
        results.append(
            Discrepancy(
                rule_id="MFG-002",
                title="Short-Delivery Overbilling (Invoice Qty > GRN Qty)",
                severity=Severity.CRITICAL,
                documents=["Goods Receipt (GRN)", "Supplier Invoice"],
                field="quantity",
                expected="Billed Qty <= Received GRN Qty",
                actual="; ".join(qty_issues),
                message="Supplier billed for more units than warehouse physically received.",
                estimated_risk_usd=float(qty_overbill_usd.quantize(Decimal("0.01"))),
                suggested_action="Issue debit note or request revised supplier invoice matching GRN quantities.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="MFG-002",
                title="Quantity Match (Invoice vs. GRN)",
                severity=Severity.PASS,
                documents=["Goods Receipt (GRN)", "Supplier Invoice"],
                field="quantity",
                expected="Billed <= Received",
                actual=f"All {len(inv.items)} SKUs verified",
                message="Invoiced quantities do not exceed physically received stock.",
            )
        )

    # 3. Unit Price Check: Invoice Unit Price <= Contracted PO Unit Price
    price_issues = []
    price_variance_usd = Decimal("0")
    for inv_item in inv.items:
        sku = inv_item.sku.upper()
        po_item = po_by_sku.get(sku)
        if not po_item:
            price_issues.append(f"{sku}: unapproved SKU not on PO #{po.po_number}")
            price_variance_usd += to_decimal(inv_item.line_total)
            continue
        po_price = to_decimal(po_item.unit_price)
        inv_price = to_decimal(inv_item.unit_price)
        if inv_price > po_price:
            diff = (inv_price - po_price) * to_decimal(inv_item.quantity)
            price_variance_usd += diff
            price_issues.append(f"{sku}: PO {po_price} vs Invoice {inv_price}")

    if price_issues:
        results.append(
            Discrepancy(
                rule_id="MFG-003",
                title="Contract Unit Price Overcharge (Invoice > PO)",
                severity=Severity.CRITICAL,
                documents=["Purchase Order", "Supplier Invoice"],
                field="unit_price",
                expected="Invoice unit price <= PO unit price",
                actual="; ".join(price_issues),
                message="Supplier billed higher unit rate than agreed Purchase Order price.",
                estimated_risk_usd=float(price_variance_usd.quantize(Decimal("0.01"))),
                suggested_action="Reject price hike and request credit note aligned to contracted PO rate.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="MFG-003",
                title="Contract Unit Price Alignment",
                severity=Severity.PASS,
                documents=["Purchase Order", "Supplier Invoice"],
                field="unit_price",
                expected="Matches PO rates",
                actual=f"All {len(inv.items)} SKUs within PO price",
                message="All billed unit prices match contracted Purchase Order rates.",
            )
        )

    # 4. Exact Tax & Grand Total Verification
    computed_sub = sum(
        (to_decimal(i.quantity) * to_decimal(i.unit_price) for i in inv.items),
        Decimal("0"),
    ).quantize(Decimal("0.01"))
    expected_tax = (computed_sub * to_decimal(po.tax_rate_pct) / Decimal("100")).quantize(
        Decimal("0.01")
    )
    actual_tax = to_decimal(inv.tax_amount).quantize(Decimal("0.01"))
    expected_grand = (computed_sub + expected_tax).quantize(Decimal("0.01"))
    actual_grand = to_decimal(inv.grand_total).quantize(Decimal("0.01"))

    if not (
        decimals_match(expected_tax, actual_tax, Decimal("1.00"))
        and decimals_match(expected_grand, actual_grand, Decimal("1.00"))
    ):
        results.append(
            Discrepancy(
                rule_id="MFG-004",
                title="Tax / Grand Total Arithmetic Mismatch",
                severity=Severity.WARNING,
                documents=["Supplier Invoice"],
                field="grand_total",
                expected=f"Subtotal {computed_sub} + Tax {expected_tax} = {expected_grand}",
                actual=f"Tax {actual_tax} | Grand Total {actual_grand}",
                message="Invoice tax or grand total does not match computed PO tax rate.",
                estimated_risk_usd=float(abs(actual_grand - expected_grand)),
                suggested_action="Confirm GST/VAT rate and recalculate invoice total prior to ERP posting.",
            )
        )
    else:
        results.append(
            Discrepancy(
                rule_id="MFG-004",
                title="Tax & Grand Total Verification",
                severity=Severity.PASS,
                documents=["Supplier Invoice"],
                field="grand_total",
                expected=f"{inv.currency} {expected_grand}",
                actual=f"{inv.currency} {actual_grand}",
                message="Subtotal, tax, and grand total verified.",
            )
        )

    issues = [r for r in results if r.severity != Severity.PASS]
    if issues:
        lines = "\n".join(
            f"- [{i.severity.value.upper()}] {i.title}: Expected {i.expected}, found {i.actual}. Action: {i.suggested_action}"
            for i in issues
        )
        draft_msg = (
            f"Hi {po.supplier_name} Accounts Team,\n\n"
            f"Our 3-way reconciliation for PO #{po.po_number} / Invoice #{inv.invoice_number} "
            f"found {len(issues)} discrepancy item(s) holding payment:\n\n"
            f"{lines}\n\n"
            f"Please issue a revised invoice / credit note so we can release payment on schedule.\n"
            f"Regards,\nProcurement & AP Team"
        )
    else:
        draft_msg = (
            f"3-Way Match passed for PO #{po.po_number} / Invoice #{inv.invoice_number}. "
            f"Cleared for ERP posting and scheduled payment."
        )

    return results, draft_msg
