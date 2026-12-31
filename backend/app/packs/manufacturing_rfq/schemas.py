from __future__ import annotations

from typing import List
from pydantic import BaseModel, Field


class ProcurementLineItem(BaseModel):
    sku: str
    description: str
    quantity: float
    unit: str = "KG"
    unit_price: float = 0.0
    line_total: float = 0.0


class PurchaseOrder(BaseModel):
    po_number: str
    po_date: str
    supplier_name: str
    currency: str = "USD"
    tax_rate_pct: float = 18.0
    grand_total: float
    items: List[ProcurementLineItem] = Field(default_factory=list)


class GoodsReceiptNote(BaseModel):
    grn_number: str
    po_reference: str
    received_date: str
    supplier_name: str
    items: List[ProcurementLineItem] = Field(default_factory=list)


class SupplierInvoice(BaseModel):
    invoice_number: str
    po_reference: str
    invoice_date: str
    supplier_name: str
    currency: str = "USD"
    subtotal: float
    tax_amount: float
    grand_total: float
    items: List[ProcurementLineItem] = Field(default_factory=list)


class ManufacturingPacket(BaseModel):
    reference_code: str
    purchase_order: PurchaseOrder
    goods_receipt: GoodsReceiptNote
    supplier_invoice: SupplierInvoice
