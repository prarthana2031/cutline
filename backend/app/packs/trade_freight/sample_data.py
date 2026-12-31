from __future__ import annotations

from typing import List
from app.core.engine import summarize_discrepancies
from app.core.models import (
    ApprovalStatus,
    FieldConfidence,
    PipelineStage,
    ReconciliationRun,
    ThreadMessage,
    TimelineEvent,
)
from .rules import run_trade_rules
from .schemas import (
    BillOfLading,
    CommercialInvoice,
    IcegateChecklist,
    InvoiceLineItem,
    LetterOfCredit,
    PackingList,
    TradePacket,
)


def get_demo_trade_packet() -> TradePacket:
    return build_seed_shipments()[0][0]


def build_seed_shipments() -> List[tuple[TradePacket, dict]]:
    """
    Five realistic freight-forwarder / CHA shipments across active stages
    (Verify, Chase, Ready, Posted, Collect) so the Ops Desk feels alive immediately.
    """
    # 1. Primary Hero Shipment — Blocked with real Draft BL weight transposition + ICEGATE SB005 & RoDTEP errors
    pkt_1 = TradePacket(
        reference_code="JOB-NSA-0842",
        commercial_invoice=CommercialInvoice(
            invoice_number="KCM/26-27/0842",
            invoice_date="2026-12-29",
            exporter_name="Kaveri Cotton Mills Pvt. Ltd., Tiruppur",
            consignee_name="Nordic Apparel GmbH, Hamburg, Germany",
            port_of_loading="Nhava Sheva (INNSA)",
            port_of_discharge="Hamburg (DEHAM)",
            incoterms="CIF",
            currency="USD",
            total_packages=320,
            gross_weight_kg=12400.0,
            net_weight_kg=11680.0,
            subtotal=69250.0,
            freight_and_insurance=2450.0,
            grand_total=71700.0,
            line_items=[
                InvoiceLineItem(
                    description="100% Organic Cotton Crewneck T-Shirts 180 GSM",
                    hs_code="61091000",
                    quantity=5000,
                    unit="PCS",
                    unit_price=9.50,
                    line_total=47500.0,
                ),
                InvoiceLineItem(
                    description="Organic Cotton Brushed Fleece Hoodies 320 GSM",
                    hs_code="61102000",
                    quantity=1500,
                    unit="PCS",
                    unit_price=14.50,
                    line_total=21750.0,
                ),
            ],
        ),
        packing_list=PackingList(
            packing_list_number="PKL/26-27/0842",
            invoice_reference="KCM/26-27/0842",
            consignee_name="Nordic Apparel GmbH, Hamburg, Germany",
            total_packages=320,
            gross_weight_kg=12400.0,
            net_weight_kg=11680.0,
            total_cbm=44.8,
        ),
        bill_of_lading=BillOfLading(
            bl_number="MAEU269481022",
            carrier_name="Maersk Line",
            vessel_voyage="MAERSK SEOUL / 649W",
            shipper_name="Kaveri Cotton Mills Pvt. Ltd.",
            consignee_name="Nordic Apparel GmbH, Hamburg, Germany",
            notify_party="Nordic Apparel GmbH",
            port_of_loading="Nhava Sheva (INNSA)",
            port_of_discharge="Hamburg (DEHAM)",
            shipped_on_board_date="2026-12-31",
            total_packages=320,
            gross_weight_kg=12040.0,  # Transposed digits: 12040 vs 12400!
            container_number="MSKU8492014",
            goods_description="320 CARTONS ORGANIC COTTON KNITTED T-SHIRTS AND HOODIES",
        ),
        icegate_checklist=IcegateChecklist(
            checklist_sb_ref="CHK-SB-994120",
            declared_invoice_number="KCM-26-27-0842",  # Hyphens instead of slashes -> SB005 IGST freeze!
            ad_code="6390009",
            iec_code="3208014421",
            fob_value_usd=69250.0,
            rodtep_flag="RODTEPN",  # Left as N instead of Y -> forfeits ~$1,577 scrip!
            dbk_serial="610901A",
            port_code="INNSA1",
            total_packages=320,
            gross_weight_kg=12400.0,
        ),
        letter_of_credit=LetterOfCredit(
            lc_number="DEUTDEFF99104",
            issuing_bank="Deutsche Bank AG, Hamburg",
            applicant_name="Nordic Apparel GmbH",
            beneficiary_name="Kaveri Cotton Mills Pvt. Ltd.",
            currency="USD",
            max_amount=75000.0,
            amount_tolerance_pct=5.0,
            port_of_loading="Nhava Sheva",
            port_of_discharge="Hamburg",
            incoterms="CIF",
            latest_shipment_date="2027-01-05",
            expiry_date="2027-01-25",
            required_goods_keywords=["Organic Cotton", "T-Shirts", "Hoodies"],
        ),
    )
    meta_1 = {
        "shipper_name": "Kaveri Cotton Mills",
        "consignee_name": "Nordic Apparel GmbH",
        "corridor": "INNSA → DEHAM",
        "port_terminal": "Nhava Sheva (JNPT)",
        "cutoff_label": "Today · 17:00 IST",
        "cutoff_hours_left": 3.5,
        "vessel_flight": "MAERSK SEOUL / 649W",
        "container_awb": "MSKU8492014 (40' HC)",
        "erp_target": "Logi-Sys",
        "review_minutes": 3.2,
        "stage": PipelineStage.VERIFY,
        "status": ApprovalStatus.PENDING_REVIEW,
        "confidences": [
            FieldConfidence(doc_key="commercial_invoice", field_key="invoice_number", label="Invoice No.", value="KCM/26-27/0842", ocr_confidence=0.99, dual_pass_agreed=True),
            FieldConfidence(doc_key="bill_of_lading", field_key="gross_weight_kg", label="BL Gross Weight", value="12,040.0 kg", ocr_confidence=0.91, dual_pass_agreed=False, needs_human_glance=True),
            FieldConfidence(doc_key="icegate_checklist", field_key="declared_invoice_number", label="Checklist Inv No.", value="KCM-26-27-0842", ocr_confidence=0.98, dual_pass_agreed=True),
            FieldConfidence(doc_key="icegate_checklist", field_key="rodtep_flag", label="RoDTEP Claim", value="RODTEPN", ocr_confidence=0.97, dual_pass_agreed=True),
            FieldConfidence(doc_key="commercial_invoice", field_key="grand_total", label="Invoice Total", value="USD 71,700.00", ocr_confidence=0.99, dual_pass_agreed=True),
        ],
        "timeline": [
            TimelineEvent(time_label="09:14 AM", actor="Shipper", title="Shipper forwarded Invoice & Packing List", detail="Kaveri Cotton docs@kaverimills.in · 2 PDFs ingested", tone="neutral"),
            TimelineEvent(time_label="09:41 AM", actor="Carrier", title="Maersk issued Draft BL #MAEU269481022", detail="Ingested via check@desk.supplyops.ai", tone="neutral"),
            TimelineEvent(time_label="09:42 AM", actor="SupplyOps AI", title="3 critical blockers flagged (BL weight, SB005, RoDTEP)", detail="1 low-confidence cell routed to cropped review", tone="alert"),
        ],
        "messages": [
            ThreadMessage(
                id="msg_1",
                channel="Email",
                sender="R. Natarajan <exportdocs@kaverimills.in>",
                role="inbound",
                timestamp="09:14 AM",
                subject="Pre-alert docs — Container MSKU8492014 (Hamburg)",
                body="Please find attached Final Commercial Invoice KCM/26-27/0842 and Packing List for 320 cartons. Kindly file Shipping Bill today before 5 PM cutoff.",
                attachments=["Invoice_KCM_0842.pdf", "PackingList_0842.pdf"],
            ),
            ThreadMessage(
                id="msg_2",
                channel="WhatsApp",
                sender="Maersk Export Desk (JNPT)",
                role="inbound",
                timestamp="09:41 AM",
                subject="Draft BL Copy",
                body="Sharing Draft BL MAEU269481022 + CHA Checklist draft CHK-SB-994120. Confirm SI within 3 hours to avoid late amendment fee.",
                attachments=["Draft_BL_MAEU269481022.pdf", "ICEGATE_Checklist_994120.pdf"],
            ),
        ],
    }

    # 2. Chasing Amendment Shipment (Auto-parts Mundra -> Rotterdam)
    pkt_2 = TradePacket(
        reference_code="JOB-MUN-1109",
        commercial_invoice=CommercialInvoice(
            invoice_number="BFP/EXP/1109",
            invoice_date="2026-12-28",
            exporter_name="Bharat Forgings & Gears Ltd., Pune",
            consignee_name="RheinDrive Automotive B.V., Rotterdam",
            port_of_loading="Mundra (INMUN)",
            port_of_discharge="Rotterdam (NLRTM)",
            incoterms="FOB",
            currency="USD",
            total_packages=48,
            gross_weight_kg=18650.0,
            net_weight_kg=17900.0,
            subtotal=94400.0,
            grand_total=94400.0,
            line_items=[
                InvoiceLineItem(
                    description="CNC Machined Transmission Pinion Shafts",
                    hs_code="87084000",
                    quantity=4000,
                    unit="PCS",
                    unit_price=23.60,
                    line_total=94400.0,
                )
            ],
        ),
        packing_list=PackingList(
            packing_list_number="PKL-1109",
            invoice_reference="BFP/EXP/1109",
            consignee_name="RheinDrive Automotive B.V., Rotterdam",
            total_packages=48,
            gross_weight_kg=18650.0,
            net_weight_kg=17900.0,
            total_cbm=26.4,
        ),
        bill_of_lading=BillOfLading(
            bl_number="HLCU91827340",
            carrier_name="Hapag-Lloyd",
            vessel_voyage="EXPRESS BERLIN / 412E",
            shipper_name="Bharat Forgings & Gears Ltd.",
            consignee_name="RheinDrive Automotive B.V.",
            port_of_loading="Mundra (INMUN)",
            port_of_discharge="Rotterdam (NLRTM)",
            shipped_on_board_date="2026-12-31",
            total_packages=46,  # Short 2 pallets on BL!
            gross_weight_kg=18650.0,
            container_number="HLXU3301982",
            goods_description="46 PALLETS AUTOMOTIVE TRANSMISSION SHAFTS",
        ),
        icegate_checklist=IcegateChecklist(
            checklist_sb_ref="CHK-SB-994305",
            declared_invoice_number="BFP/EXP/1109",
            fob_value_usd=94400.0,
            rodtep_flag="RODTEPY",
            port_code="INMUN1",
            total_packages=48,
            gross_weight_kg=18650.0,
        ),
    )
    meta_2 = {
        "shipper_name": "Bharat Forgings & Gears",
        "consignee_name": "RheinDrive Automotive B.V.",
        "corridor": "INMUN → NLRTM",
        "port_terminal": "Mundra (CT2)",
        "cutoff_label": "Today · 20:00 IST",
        "cutoff_hours_left": 6.5,
        "vessel_flight": "EXPRESS BERLIN / 412E",
        "container_awb": "HLXU3301982 (20' HD)",
        "erp_target": "CargoWise",
        "review_minutes": 2.6,
        "stage": PipelineStage.CHASE,
        "status": ApprovalStatus.AMENDMENT_CHASING,
        "confidences": [
            FieldConfidence(doc_key="bill_of_lading", field_key="total_packages", label="BL Pallet Count", value="46 pallets", ocr_confidence=0.98, dual_pass_agreed=True),
            FieldConfidence(doc_key="packing_list", field_key="total_packages", label="PKL Pallet Count", value="48 pallets", ocr_confidence=0.99, dual_pass_agreed=True),
        ],
        "timeline": [
            TimelineEvent(time_label="08:20 AM", actor="Shipper", title="Packet ingested (Invoice, PKL, Checklist)", detail="48 pallets declared", tone="neutral"),
            TimelineEvent(time_label="10:05 AM", actor="SupplyOps AI", title="Pallet count mismatch caught (48 vs 46 on Draft BL)", detail="Estimated customs hold risk $1,100", tone="alert"),
            TimelineEvent(time_label="10:11 AM", actor="Ops Manager", title="Approved & dispatched carrier amendment request", detail="Waiting for Hapag-Lloyd revised Draft BL", tone="action"),
        ],
        "messages": [
            ThreadMessage(
                id="msg_21",
                channel="Email",
                sender="SupplyOps AI (Approved by Priya M.)",
                role="outbound",
                timestamp="10:11 AM",
                subject="Amendment Request — Draft BL HLCU91827340 (46 -> 48 Pallets)",
                body="Hi Hapag-Lloyd Mundra Docs,\nDraft BL HLCU91827340 shows 46 pallets while Packing List & Dock Tally confirm 48 pallets (18,650 kg). Please issue amended Draft BL before 20:00 cutoff.",
                attachments=[],
            )
        ],
    }

    # 3. Clean Ready-to-Post Shipment (Pharma Air Cargo BLR -> FRA)
    pkt_3 = TradePacket(
        reference_code="JOB-BLR-0518",
        commercial_invoice=CommercialInvoice(
            invoice_number="AZP/26/5518",
            invoice_date="2026-12-30",
            exporter_name="AuroZest Formulations Ltd., Bengaluru",
            consignee_name="Mediklin Pharma GmbH, Frankfurt",
            port_of_loading="Bengaluru Air Cargo (INBLR)",
            port_of_discharge="Frankfurt (DEFRA)",
            incoterms="CIP",
            currency="USD",
            total_packages=24,
            gross_weight_kg=840.0,
            net_weight_kg=780.0,
            subtotal=42000.0,
            freight_and_insurance=1800.0,
            grand_total=43800.0,
            line_items=[
                InvoiceLineItem(
                    description="Sterile Ophthalmic Drops USP 10ml Batch #991",
                    hs_code="30049099",
                    quantity=12000,
                    unit="VIALS",
                    unit_price=3.50,
                    line_total=42000.0,
                )
            ],
        ),
        packing_list=PackingList(
            packing_list_number="PKL-5518",
            invoice_reference="AZP/26/5518",
            consignee_name="Mediklin Pharma GmbH, Frankfurt",
            total_packages=24,
            gross_weight_kg=840.0,
            net_weight_kg=780.0,
            total_cbm=4.2,
        ),
        bill_of_lading=BillOfLading(
            bl_number="020-88412094",
            carrier_name="Lufthansa Cargo",
            vessel_voyage="LH8401 / 31DEC",
            shipper_name="AuroZest Formulations Ltd.",
            consignee_name="Mediklin Pharma GmbH, Frankfurt",
            port_of_loading="Bengaluru (INBLR)",
            port_of_discharge="Frankfurt (DEFRA)",
            shipped_on_board_date="2026-12-31",
            total_packages=24,
            gross_weight_kg=840.0,
            container_number="AWB 020-88412094",
            goods_description="24 ENVIROTAINER BOXES STERILE OPHTHALMIC DROPS (+2C TO +8C)",
        ),
        icegate_checklist=IcegateChecklist(
            checklist_sb_ref="CHK-SB-994410",
            declared_invoice_number="AZP/26/5518",
            fob_value_usd=42000.0,
            rodtep_flag="RODTEPY",
            port_code="INBLR4",
            total_packages=24,
            gross_weight_kg=840.0,
        ),
    )
    meta_3 = {
        "shipper_name": "AuroZest Formulations",
        "consignee_name": "Mediklin Pharma GmbH",
        "corridor": "INBLR → DEFRA",
        "port_terminal": "Bengaluru Air Cargo",
        "cutoff_label": "Today · 22:30 IST",
        "cutoff_hours_left": 9.0,
        "vessel_flight": "LH8401 Cargo",
        "container_awb": "AWB 020-88412094",
        "erp_target": "Logi-Sys",
        "review_minutes": 1.8,
        "stage": PipelineStage.READY,
        "status": ApprovalStatus.APPROVED,
        "confidences": [
            FieldConfidence(doc_key="commercial_invoice", field_key="invoice_number", label="Invoice No.", value="AZP/26/5518", ocr_confidence=0.99, dual_pass_agreed=True),
            FieldConfidence(doc_key="bill_of_lading", field_key="gross_weight_kg", label="AWB Gross Wt", value="840.0 kg", ocr_confidence=0.99, dual_pass_agreed=True),
        ],
        "timeline": [
            TimelineEvent(time_label="07:50 AM", actor="Shipper", title="Cold-chain Air AWB packet received", detail="4 PDFs verified", tone="neutral"),
            TimelineEvent(time_label="07:51 AM", actor="SupplyOps AI", title="All 8 deterministic & ICEGATE checks PASSED", detail="0 discrepancies · 1.8 min human glance", tone="good"),
            TimelineEvent(time_label="08:15 AM", actor="Ops Manager", title="Approved for Logi-Sys ERP posting", detail="Signed off by Vivek S.", tone="good"),
        ],
        "messages": [],
    }

    # 4. Already Posted to ERP (Home Textiles Chennai -> Los Angeles)
    pkt_4 = TradePacket(
        reference_code="JOB-MAA-0791",
        commercial_invoice=CommercialInvoice(
            invoice_number="VHT/26-27/0791",
            invoice_date="2026-12-27",
            exporter_name="Vaigai Home Textiles, Karur",
            consignee_name="Pacific Linen Co., Los Angeles, USA",
            port_of_loading="Chennai (INMAA)",
            port_of_discharge="Los Angeles (USLAX)",
            incoterms="FOB",
            currency="USD",
            total_packages=210,
            gross_weight_kg=6720.0,
            net_weight_kg=6300.0,
            subtotal=38500.0,
            grand_total=38500.0,
            line_items=[
                InvoiceLineItem(
                    description="Woven Cotton Table Linens & Napkin Sets",
                    hs_code="63025100",
                    quantity=7000,
                    unit="SETS",
                    unit_price=5.50,
                    line_total=38500.0,
                )
            ],
        ),
        packing_list=PackingList(
            packing_list_number="PKL-0791",
            invoice_reference="VHT/26-27/0791",
            consignee_name="Pacific Linen Co., Los Angeles, USA",
            total_packages=210,
            gross_weight_kg=6720.0,
            net_weight_kg=6300.0,
            total_cbm=29.5,
        ),
        bill_of_lading=BillOfLading(
            bl_number="CMDU7741290",
            carrier_name="CMA CGM",
            vessel_voyage="APL ANTWERP / 0TU4QE",
            shipper_name="Vaigai Home Textiles",
            consignee_name="Pacific Linen Co., Los Angeles, USA",
            port_of_loading="Chennai (INMAA)",
            port_of_discharge="Los Angeles (USLAX)",
            shipped_on_board_date="2026-12-30",
            total_packages=210,
            gross_weight_kg=6720.0,
            container_number="CMAU5521908",
            goods_description="210 CARTONS WOVEN COTTON TABLE LINENS",
        ),
        icegate_checklist=IcegateChecklist(
            checklist_sb_ref="CHK-SB-993802",
            declared_invoice_number="VHT/26-27/0791",
            fob_value_usd=38500.0,
            rodtep_flag="RODTEPY",
            port_code="INMAA1",
            total_packages=210,
            gross_weight_kg=6720.0,
        ),
    )
    meta_4 = {
        "shipper_name": "Vaigai Home Textiles",
        "consignee_name": "Pacific Linen Co.",
        "corridor": "INMAA → USLAX",
        "port_terminal": "Chennai (CITPL)",
        "cutoff_label": "Cleared · Posted",
        "cutoff_hours_left": 24.0,
        "vessel_flight": "APL ANTWERP",
        "container_awb": "CMAU5521908 (40' STD)",
        "erp_target": "Fresa",
        "review_minutes": 2.1,
        "stage": PipelineStage.POSTED,
        "status": ApprovalStatus.POSTED_TO_ERP,
        "erp_job_id": "FRESA-JOB-2026-88412",
        "confidences": [],
        "timeline": [
            TimelineEvent(time_label="Yesterday", actor="SupplyOps AI", title="Amended BL verified clean after 1 chase cycle", detail="Saved $175 carrier fee", tone="good"),
            TimelineEvent(time_label="Yesterday", actor="ERP Bridge", title="Posted Job #FRESA-JOB-2026-88412", detail="Zero fields re-typed", tone="good"),
        ],
        "messages": [],
    }

    return [(pkt_1, meta_1), (pkt_2, meta_2), (pkt_3, meta_3), (pkt_4, meta_4)]


def seed_initial_runs() -> List[ReconciliationRun]:
    runs: List[ReconciliationRun] = []
    for idx, (pkt, meta) in enumerate(build_seed_shipments(), start=1):
        discrepancies, draft = run_trade_rules(pkt)
        summary = summarize_discrepancies(discrepancies)
        runs.append(
            ReconciliationRun(
                run_id=f"run_seed_{idx:02d}",
                workspace_id="ws_default",
                pack_id="trade_freight",
                reference_code=pkt.reference_code,
                shipper_name=meta["shipper_name"],
                consignee_name=meta["consignee_name"],
                corridor=meta["corridor"],
                port_terminal=meta["port_terminal"],
                cutoff_label=meta["cutoff_label"],
                cutoff_hours_left=meta["cutoff_hours_left"],
                vessel_flight=meta["vessel_flight"],
                container_awb=meta["container_awb"],
                erp_target=meta["erp_target"],
                review_minutes=meta["review_minutes"],
                stage=meta["stage"],
                status=meta["status"],
                erp_job_id=meta.get("erp_job_id"),
                summary=summary,
                discrepancies=discrepancies,
                field_confidences=meta["confidences"],
                extracted_documents=pkt.model_dump(),
                timeline=meta["timeline"],
                messages=meta["messages"],
                draft_amendment_message=draft,
            )
        )
    return runs
