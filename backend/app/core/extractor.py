from __future__ import annotations

import json
import os
import re
from typing import List, Tuple, Type, TypeVar

import fitz  # PyMuPDF
from pydantic import BaseModel

from app.core.models import FieldConfidence

T = TypeVar("T", bound=BaseModel)

# Critical scalar fields cross-checked between Pass-1 native PDF text and Pass-2 Gemini extraction.
CRITICAL_FIELDS_BY_SLOT = {
    "commercial_invoice": [
        ("invoice_number", "Invoice No"),
        ("grand_total", "Grand Total"),
        ("gross_weight_kg", "Gross Weight"),
        ("total_packages", "Packages"),
    ],
    "packing_list": [
        ("packing_list_number", "Packing List No"),
        ("gross_weight_kg", "PKL Gross Weight"),
        ("total_packages", "PKL Packages"),
    ],
    "bill_of_lading": [
        ("bl_number", "BL Number"),
        ("gross_weight_kg", "BL Gross Weight"),
        ("total_packages", "BL Packages"),
    ],
    "icegate_checklist": [
        ("declared_invoice_number", "Checklist Invoice No"),
        ("rodtep_flag", "RoDTEP Flag"),
        ("fob_value_usd", "FOB Value"),
    ],
    "letter_of_credit": [
        ("lc_number", "LC Number"),
        ("max_amount", "LC Max Amount"),
        ("latest_shipment_date", "Latest Shipment Date"),
    ],
}


def extract_pdf_text(pdf_bytes: bytes) -> str:
    """Pass 1: Extract raw native text from a PDF using PyMuPDF."""
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    pages = []
    for idx, page in enumerate(doc):
        pages.append(f"--- PAGE {idx + 1} ---\n{page.get_text('text')}")
    doc.close()
    return "\n".join(pages).strip()


def _normalize_for_match(val: str) -> str:
    return re.sub(r"[\s,]", "", (val or "").strip().lower())


def cross_check_extracted_fields(
    doc_key: str,
    parsed_doc: BaseModel,
    native_pdf_text: str,
) -> List[FieldConfidence]:
    """
    Compare Pass-2 Gemini structured fields against Pass-1 native PDF text.
    Note: This is a deterministic text-presence agreement check, NOT a statistically
    calibrated probability. Scanned/image-only PDFs (empty native text) are always
    flagged `needs_human_glance=True` for critical fields.
    """
    fields = CRITICAL_FIELDS_BY_SLOT.get(doc_key, [])
    norm_text = _normalize_for_match(native_pdf_text)
    has_native_text = len(norm_text) > 20
    data = parsed_doc.model_dump()
    checks: List[FieldConfidence] = []

    for field_key, label in fields:
        if field_key not in data or data[field_key] is None:
            continue
        raw_val = str(data[field_key])
        candidates = {_normalize_for_match(raw_val)}
        # Also allow integer form when float ends in .0 (e.g. 12400.0 -> 12400)
        if raw_val.endswith(".0"):
            candidates.add(_normalize_for_match(raw_val[:-2]))

        agreed = has_native_text and any(c and c in norm_text for c in candidates)
        checks.append(
            FieldConfidence(
                doc_key=doc_key,
                field_key=field_key,
                label=label,
                value=raw_val,
                # Heuristic agreement score (1.0 when native text confirms, 0.0 when unconfirmed/scanned)
                ocr_confidence=1.0 if agreed else 0.0,
                dual_pass_agreed=agreed,
                needs_human_glance=not agreed,
            )
        )
    return checks


def extract_structured_document(
    file_bytes: bytes,
    filename: str,
    schema_cls: Type[T],
    doc_label: str,
    doc_key: str = "",
) -> Tuple[T, List[FieldConfidence]]:
    """
    Two-stage extraction pipeline for uploaded PDFs/images:
      1. Pass 1 (PyMuPDF): Extracts native PDF text when available.
      2. Pass 2 (Gemini structured output): Extracts typed Pydantic fields.
      3. Agreement check: Flags any critical field unconfirmed by native text
         (including all scanned/image-only PDFs) for mandatory human glance.

    Requires GEMINI_API_KEY in environment for live uploads.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Add it to backend/.env for live PDF extraction, "
            "or use the 1-Click Live Demo endpoints to test the rule engine without an API key."
        )

    from google import genai
    from google.genai import types

    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    client = genai.Client(api_key=api_key)

    lower = filename.lower()
    native_text = ""
    if lower.endswith(".pdf"):
        mime_type = "application/pdf"
        try:
            native_text = extract_pdf_text(file_bytes)
        except Exception:
            native_text = ""
    elif lower.endswith(".png"):
        mime_type = "image/png"
    elif lower.endswith((".jpg", ".jpeg")):
        mime_type = "image/jpeg"
    else:
        mime_type = "application/pdf"

    prompt = (
        f"You are a precision supply-chain document parser. Extract all fields for this "
        f"{doc_label} strictly as shown on the document. Do NOT correct typos, weights, "
        f"codes, or math errors—preserve exact values so downstream deterministic rules "
        f"can catch discrepancies."
    )

    response = client.models.generate_content(
        model=model_name,
        contents=[
            types.Part.from_bytes(data=file_bytes, mime_type=mime_type),
            prompt,
        ],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=schema_cls,
            temperature=0.0,
        ),
    )

    raw_json = response.text
    if not raw_json:
        raise ValueError(f"Empty extraction response for {filename}")

    parsed = schema_cls.model_validate(json.loads(raw_json))
    confidences = cross_check_extracted_fields(doc_key, parsed, native_text) if doc_key else []
    return parsed, confidences
