from __future__ import annotations

from typing import List, Optional
from pydantic import BaseModel, Field


class InvoiceLineItem(BaseModel):
    description: str
    hs_code: str = Field(description="6 or 8 digit HS/HSN tariff code")
    quantity: float
    unit: str = "PCS"
    unit_price: float
    line_total: float


class CommercialInvoice(BaseModel):
    invoice_number: str
    invoice_date: str  # YYYY-MM-DD
    exporter_name: str
    consignee_name: str
    port_of_loading: str
    port_of_discharge: str
    incoterms: str  # FOB, CIF, CFR, DAP
    currency: str = "USD"
    total_packages: int
    gross_weight_kg: float
    net_weight_kg: float
    subtotal: float
    freight_and_insurance: float = 0.0
    grand_total: float
    line_items: List[InvoiceLineItem] = Field(default_factory=list)


class PackingList(BaseModel):
    packing_list_number: str
    invoice_reference: str
    consignee_name: str
    total_packages: int
    gross_weight_kg: float
    net_weight_kg: float
    total_cbm: float = 0.0


class BillOfLading(BaseModel):
    bl_number: str
    carrier_name: str = "Maersk Line"
    vessel_voyage: str = "MAERSK SEOUL / 649W"
    shipper_name: str
    consignee_name: str
    notify_party: Optional[str] = None
    port_of_loading: str
    port_of_discharge: str
    shipped_on_board_date: str  # YYYY-MM-DD
    total_packages: int
    gross_weight_kg: float
    container_number: Optional[str] = None
    goods_description: str


class IcegateChecklist(BaseModel):
    checklist_sb_ref: str
    declared_invoice_number: str  # Must match CommercialInvoice.invoice_number char-for-char (SB005!)
    ad_code: str = "6390009"
    iec_code: str = "3208014421"
    fob_value_usd: float
    rodtep_flag: str = "RODTEPY"  # RODTEPY vs RODTEPN
    dbk_serial: str = "610901A"
    port_code: str = "INNSA1"
    total_packages: int
    gross_weight_kg: float


class LetterOfCredit(BaseModel):
    lc_number: str
    issuing_bank: str = "Deutsche Bank AG, Hamburg"
    applicant_name: str
    beneficiary_name: str
    currency: str = "USD"
    max_amount: float
    amount_tolerance_pct: float = 0.0
    port_of_loading: str
    port_of_discharge: str
    incoterms: str
    latest_shipment_date: str  # YYYY-MM-DD
    expiry_date: str  # YYYY-MM-DD
    partial_shipments_allowed: bool = False
    required_goods_keywords: List[str] = Field(default_factory=list)


class TradePacket(BaseModel):
    reference_code: str
    commercial_invoice: CommercialInvoice
    packing_list: PackingList
    bill_of_lading: BillOfLading
    icegate_checklist: Optional[IcegateChecklist] = None
    letter_of_credit: Optional[LetterOfCredit] = None
