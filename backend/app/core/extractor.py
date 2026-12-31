from __future__ import annotations

import json
import os
from typing import Type, TypeVar

import fitz  # PyMuPDF
from pydantic import BaseModel

T = TypeVar("T", bound=BaseModel)


def extract_pdf_text(pdf_bytes: bytes) -> str:
    """Extract raw text from a PDF using PyMuPDF (fast pre-check for native PDFs)."""
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    pages = []
    for idx, page in enumerate(doc):
        pages.append(f"--- PAGE {idx + 1} ---\n{page.get_text('text')}")
    doc.close()
    return "\n".join(pages).strip()


def extract_structured_document(
    file_bytes: bytes,
    filename: str,
    schema_cls: Type[T],
    doc_label: str,
) -> T:
    """
    Extract a typed Pydantic document from a PDF or image using the Gemini API
    (`google-genai` SDK) with structured JSON output.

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
    if lower.endswith(".pdf"):
        mime_type = "application/pdf"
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

    return schema_cls.model_validate(json.loads(raw_json))
