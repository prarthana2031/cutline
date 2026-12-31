from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Tuple, Type
from pydantic import BaseModel

from app.core.models import Discrepancy
from .trade_freight.rules import run_trade_rules
from .trade_freight.sample_data import get_demo_trade_packet
from .trade_freight.schemas import (
    BillOfLading,
    CommercialInvoice,
    IcegateChecklist,
    LetterOfCredit,
    PackingList,
    TradePacket,
)
from .manufacturing_rfq.rules import run_manufacturing_rules
from .manufacturing_rfq.sample_data import get_demo_manufacturing_packet
from .manufacturing_rfq.schemas import (
    GoodsReceiptNote,
    ManufacturingPacket,
    PurchaseOrder,
    SupplierInvoice,
)


@dataclass
class DomainPack:
    pack_id: str
    name: str
    tagline: str
    document_slots: List[Dict[str, Any]]
    packet_schema: Type[BaseModel]
    doc_schemas: Dict[str, Type[BaseModel]]
    run_rules: Callable[..., Tuple[List[Discrepancy], str]]
    get_demo_packet: Callable[[], BaseModel]


PACKS: Dict[str, DomainPack] = {
    "trade_freight": DomainPack(
        pack_id="trade_freight",
        name="Freight Forwarder & CHA Desk",
        tagline="Collect drafts, verify BL & ICEGATE checklist mismatches, chase amendments, and post cleanly into Logi-Sys / CargoWise / Fresa.",
        document_slots=[
            {"key": "commercial_invoice", "label": "Commercial Invoice", "required": True},
            {"key": "packing_list", "label": "Packing List", "required": True},
            {"key": "bill_of_lading", "label": "Draft Bill of Lading (BL / AWB)", "required": True},
            {"key": "icegate_checklist", "label": "ICEGATE Draft Checklist (SB)", "required": False},
            {"key": "letter_of_credit", "label": "Letter of Credit (Optional LC)", "required": False},
        ],
        packet_schema=TradePacket,
        doc_schemas={
            "commercial_invoice": CommercialInvoice,
            "packing_list": PackingList,
            "bill_of_lading": BillOfLading,
            "icegate_checklist": IcegateChecklist,
            "letter_of_credit": LetterOfCredit,
        },
        run_rules=run_trade_rules,
        get_demo_packet=get_demo_trade_packet,
    ),
    "manufacturing_rfq": DomainPack(
        pack_id="manufacturing_rfq",
        name="Year-2 Option: Manufacturing 3-Way Match",
        tagline="PO <-> GRN <-> Supplier Invoice 3-way reconciliation (kept modular under the hood, paused for Year 1).",
        document_slots=[
            {"key": "purchase_order", "label": "Purchase Order (PO)", "required": True},
            {"key": "goods_receipt", "label": "Goods Receipt Note (GRN)", "required": True},
            {"key": "supplier_invoice", "label": "Supplier Tax Invoice", "required": True},
        ],
        packet_schema=ManufacturingPacket,
        doc_schemas={
            "purchase_order": PurchaseOrder,
            "goods_receipt": GoodsReceiptNote,
            "supplier_invoice": SupplierInvoice,
        },
        run_rules=run_manufacturing_rules,
        get_demo_packet=get_demo_manufacturing_packet,
    ),
}


def list_packs() -> List[Dict[str, Any]]:
    return [
        {
            "pack_id": p.pack_id,
            "name": p.name,
            "tagline": p.tagline,
            "document_slots": p.document_slots,
        }
        for p in PACKS.values()
    ]


def get_pack(pack_id: str) -> DomainPack:
    if pack_id not in PACKS:
        raise KeyError(f"Unknown domain pack '{pack_id}'. Available: {list(PACKS.keys())}")
    return PACKS[pack_id]
