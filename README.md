# SupplyOps AI — Freight Forwarder & CHA Operations Hub (v2.1)

An operational desk and deterministic document-reconciliation engine built for **Mid-Sized Freight Forwarders & Customs House Agents (CHAs)** handling 100+ export/import jobs per month:

- **Full 4-Step Operational Loop:** **Collect → Verify → Chase Amendment → Post Clean Job to ERP** (`Logi-Sys`, `CargoWise`, `Fresa`, `TallyPrime`).
- **Editorial Showcase + Industrial Ops Desk (`frontend/`):**
  - **`#/` Product Showcase:** Editorial typography (`Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono`), interactive split-screen hero with clickable rule-to-PDF highlights, **Before & After** legacy ERP + `#VALUE!` Excel vs. Cut-Off Desk, interactive **How it runs today ↔ With SupplyOps AI** swimlane diagram, and Light/Dark theme support.
  - **`#/app` Live Ops Workspace:**
    - **Cut-Off Queue:** Terminal gate-in readiness bars (`Nhava Sheva`, `Mundra`, `BLR/MAA Air Cargo`), `"Ask for any rule"` natural-language guardrail bar, and SLA countdowns.
    - **Split Verification & Chase Studio:** Ambient shipment timeline, unified Shipper/Carrier Email + WhatsApp thread, calibrated dual-pass confidence chips, deterministic checks (`ICEGATE SB005` invoice punctuation, `RoDTEP` `RODTEPN` loss prevention, `BL vs. Packing List` weight/package mismatches, optional `UCP 600` LC checks), 1-click amendment chasing, **Simulate Revised PDFs Arriving**, and 1-click ERP posting alongside an always-dark live multi-tab Document Viewer.
    - **100-Job Backtest & Audit Trail:** Unbiased 100-consecutive-drafts false-alarm scorecard (`0.18` FP/shipment vs. `0.25` Go/No-Go gate, `3.4 min` median human review) separated from the known-failure stress set (`98.4%` observed recall with `95%` confidence lower bound) plus immutable audit logs.
    - **Desk & Modules:** Configure target ERP bridge, dual-pass confidence threshold, optional LC checks, and ICEGATE pre-flight checks.
- **Zero Customer PDFs Required to Demo:** Pre-seeded with 4 realistic multi-stage export shipments (`JOB-NSA-0842`, `JOB-MUN-1109`, `JOB-BLR-0518`, `JOB-MAA-0791`) plus interactive revision & ERP posting simulation. Optional `GEMINI_API_KEY` unlocks live PDF/image extraction.

---

## Quick Start — Single-Server Mode (`http://localhost:8000`)

The built React bundle in `frontend/dist` is served directly by FastAPI alongside `/api/*`:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open **http://localhost:8000**:
- **`http://localhost:8000/#/`** — Editorial Product Showcase & interactive workflow comparison
- **`http://localhost:8000/#/app`** — Live Freight & CHA Cut-Off Desk
- **`http://localhost:8000/docs`** — OpenAPI / Swagger documentation

*(First-time Python environment setup if `.venv` does not exist yet:)*
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
copy .env.example .env   # Optional: set GEMINI_API_KEY for live PDF uploads
```

---

## Frontend Development & Rebuild (`frontend/`)

```powershell
cd frontend
npm install

# Hot-reload dev server on http://localhost:5173 (proxies /api -> http://127.0.0.1:8000)
npm run dev

# Rebuild production bundle served by FastAPI
npm run build
```

---

## Run Deterministic Rule & Seed Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -v
```
