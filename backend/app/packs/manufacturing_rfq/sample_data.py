from __future__ import annotations

from .schemas import (
    GoodsReceiptNote,
    ManufacturingPacket,
    ProcurementLineItem,
    PurchaseOrder,
    SupplierInvoice,
)


def get_demo_manufacturing_packet() -> ManufacturingPacket:
    """
    Realistic factory procurement 3-way match packet containing 2 overbilling errors:
    1. SKU AL-6061-BAR: Warehouse received 1,850 KG on GRN, supplier billed 2,000 KG (+$630)
    2. SKU CNC-BRG-44: PO rate is $12.00/PCS, supplier billed $13.20/PCS (+$600)
    """
    return ManufacturingPacket(
        reference_code="PO-MFG-2026-4419",
        purchase_order=PurchaseOrder(
            po_number="PO/26-27/4419",
            po_date="2026-12-10",
            supplier_name="Deccan Precision Alloys Pvt. Ltd.",
            currency="USD",
            tax_rate_pct=18.0,
            grand_total=16992.0,
            items=[
                ProcurementLineItem(
                    sku="AL-6061-BAR",
                    description="Aluminum 6061-T6 Extruded Round Bar 40mm",
                    quantity=2000,
                    unit="KG",
                    unit_price=4.20,
                    line_total=8400.0,
                ),
                ProcurementLineItem(
                    sku="CNC-BRG-44",
                    description="Precision Sealed Ball Bearing 44mm",
                    quantity=500,
                    unit="PCS",
                    unit_price=12.00,
                    line_total=6000.0,
                ),
            ],
        ),
        goods_receipt=GoodsReceiptNote(
            grn_number="GRN-8821",
            po_reference="PO/26-27/4419",
            received_date="2026-12-20",
            supplier_name="Deccan Precision Alloys Pvt. Ltd.",
            items=[
                ProcurementLineItem(
                    sku="AL-6061-BAR",
                    description="Aluminum 6061-T6 Extruded Round Bar 40mm",
                    quantity=1850,  # Short delivery: 150 KG missing
                    unit="KG",
                ),
                ProcurementLineItem(
                    sku="CNC-BRG-44",
                    description="Precision Sealed Ball Bearing 44mm",
                    quantity=500,
                    unit="PCS",
                ),
            ],
        ),
        supplier_invoice=SupplierInvoice(
            invoice_number="DPA/INV/90412",
            po_reference="PO/26-27/4419",
            invoice_date="2026-12-21",
            supplier_name="Deccan Precision Alloys Pvt. Ltd.",
            currency="USD",
            subtotal=15000.0,
            tax_amount=2700.0,
            grand_total=17700.0,
            items=[
                ProcurementLineItem(
                    sku="AL-6061-BAR",
                    description="Aluminum 6061-T6 Extruded Round Bar 40mm",
                    quantity=2000,  # Billed full 2000 KG despite 1850 KG received
                    unit="KG",
                    unit_price=4.20,
                    line_total=8400.0,
                ),
                ProcurementLineItem(
                    sku="CNC-BRG-44",
                    description="Precision Sealed Ball Bearing 44mm",
                    quantity=500,
                    unit="PCS",
                    unit_price=13.20,  # Overcharged $1.20/unit above PO
                    line_total=6600.0,
                ),
            ],
        ),
    )
