# Cutline (SupplyOps AI v2.1) — Freight Forwarder & CHA Operations Hub

> **You approve the exception. Cutline clears the rest.**

**Cutline** (codebase v2.1, formerly codenamed *SupplyOps AI*) is a vertical AI operations desk and deterministic document-reconciliation engine built for **Mid-Sized Freight Forwarders and Customs House Agents (CHAs)** handling **100+ export/import shipments per month**.

It sits *above* existing forwarding ERPs (**Logi-Sys, CargoWise, Fresa, TallyPrime**) — ingesting uncorrected shipper/carrier drafts from email and WhatsApp, catching pre-cutoff discrepancies with exact deterministic rules, chasing amendments in one click, re-verifying revised PDFs automatically, and posting clean jobs straight into the ERP without manual re-typing.

---

## Table of Contents

1. [The Problem We Solve](#the-problem-we-solve)
2. [How Cutline Works (The 4-Step Loop)](#how-cutline-works-the-4-step-loop)
3. [Product Walkthrough & Interactive Demo](#product-walkthrough--interactive-demo)
4. [Deterministic Rule Engine Coverage](#deterministic-rule-engine-coverage)
5. [Architecture & Repository Layout](#architecture--repository-layout)
6. [Tech Stack](#tech-stack)
7. [Quick Start — Windows & macOS/Linux](#quick-start--windows--macoslinux)
8. [Development Mode & Environment Variables](#development-mode--environment-variables)
9. [REST API Reference](#rest-api-reference)
10. [Testing & Resetting Demo Data](#testing--resetting-demo-data)
11. [Statistical Validation & Roadmap](#statistical-validation--roadmap)

---

## The Problem We Solve

Every export/import job generates **4 to 5 interdependent documents** arriving asynchronously across shared ops inboxes and WhatsApp groups under tight vessel/airport gate-in cutoffs:

- **Commercial Invoice**
- **Packing List**
- **Draft Bill of Lading (BL) / Air Waybill (AWB)**
- **ICEGATE Draft Shipping Bill Checklist (Annexure-C)**
- **Optional Bank Letter of Credit (SWIFT MT700 / UCP 600)**

Documentation clerks manually eyeball weights, carton/pallet tallies, HS codes, and invoice numbers across PDFs and re-key them into Excel trackers and legacy ERPs. A single missed typo under 5 PM cutoff pressure causes immediate, quantifiable cash loss:

| Real-World Failure Mode | Typical Consequence | Cost Impact |
| :--- | :--- | :--- |
| **Draft BL gross weight transposition** (e.g., `12,040 kg` vs `12,400 kg`) | Carrier BL amendment fee + VGM mismatch hold + port demurrage | **$175 – $1,450+ / job** |
| **ICEGATE `SB005` invoice punctuation mismatch** (`KCM-26-27-0842` vs `KCM/26-27/0842`) | Automated IGST refund scroll blocked; manual customs officer recall | **$1,000 – $2,000+ cash-flow delay** |
| **RoDTEP claim flag left at default `RODTEPN`** | Permanent forfeiture of export duty remission scrip post-EGM | **1% – 4% of FOB value ($1,500+)** |
| **Carton / pallet count mismatch** (`46 PLT` on BL vs `48 PLT` on Packing List) | Customs exam hold + short-shipment query at destination port | **$600 – $2,500+ / job** |
| **Manual re-typing into ERP** (`Logi-Sys` / `CargoWise` / `Fresa`) | 35–45 minutes of clerk admin per shipment + double-entry errors | **High labor overhead & burnout** |

---

## How Cutline Works (The 4-Step Loop)

Cutline avoids naive "ask an LLM if this looks okay" checks. Instead, it separates **probabilistic extraction** from **deterministic Python verification** and **human sign-off**:

```mermaid
flowchart LR
    A["1. Collect<br/>Email & WhatsApp PDFs"] --> B["2. Extract & Gate<br/>Dual-Pass OCR + Vision<br/>Calibrated Confidence Gate"]
    B --> C["3. Verify<br/>Deterministic Python Rules<br/>Decimal Math + SB005 + RoDTEP"]
    C -->|Blockers Found| D["4. Chase Amendment<br/>1-Click Cited Notice to<br/>Shipper / Carrier"]
    D -->|Revised v2 PDF Arrives| B
    C -->|100% Clean + Human Sign-Off| E["5. Post to ERP<br/>Logi-Sys / CargoWise /<br/>Fresa / TallyPrime"]
```

1. **Collect:** Ingests multi-document packets from email, WhatsApp, or direct PDF upload and groups them under one shipment job reference.
2. **Calibrated Extraction Gate:** Extracts structured header and line fields into strict Pydantic schemas. Fields below the calibrated confidence threshold are flagged for a **3-second cropped PDF human glance** — never silently auto-approved.
3. **Deterministic Verification:** Pure Python (`Decimal` exact math + `RapidFuzz` entity matching + exact string/punctuation checks) cross-verifies every document and applies custom workspace guardrails.
4. **Chase & Post to ERP:** Drafts a clause-cited amendment notice for the shipper/carrier, automatically re-verifies revised PDFs when they arrive, and pushes human-approved clean jobs into the connected ERP with an immutable audit trail.

---

## Product Walkthrough & Interactive Demo

You can test the entire platform end-to-end **with zero API keys and zero real customer PDFs required**.

### 1. Editorial Product Showcase (`http://localhost:8000/#/`)
- **Interactive Split-Screen Hero:** Click any caught discrepancy (`TRD-003`, `ICE-SB005`, `ICE-RODTEP`) on the left to watch the live dark-chrome **Document Viewer** switch tabs and highlight the exact offending cell on the paper document.
- **Before & After Comparison:** Contrasts legacy ERP manual entry + `#VALUE!` Excel cut-off sheets against a tailored CHA Cut-Off Desk with port gate-in progress bars.
- **Interactive Workflow Swimlane Toggle:** Switch live between **"How it runs today"** (`44 mins / job · 14 manual steps · 4 typed in twice`) and **"With SupplyOps AI"** (`3.4 mins / job · 3 clicks · Nothing typed twice`).
- **Light & Dark Theme Toggle:** Standards-compliant `color-scheme` light/dark theme switcher (`document.documentElement` + `<meta name="color-scheme">` + isolated always-dark document viewer chrome).

### 2. Live Freight & CHA Ops Workspace (`http://localhost:8000/#/app`)
- **Cut-Off Queue:** Filterable shipment queue by pipeline stage, terminal gate-in readiness bars (`Nhava Sheva`, `Mundra`, `BLR/MAA Air Cargo`), and an **"Ask for any rule"** natural-language guardrail bar (e.g., `"Hold shipments over $45,000 for partner sign-off"`) that evaluates live across open jobs.
- **Split Verification & Chase Studio:**
  - **Live Ambient Timeline** tracking every intake, check, chase, and ERP event.
  - **Unified Shipper & Carrier Thread** (Email + WhatsApp messages & attachments).
  - **Calibrated Dual-Pass Confidence Chips** & **Deterministic Check Cards** synced to the right-hand **Dark-Chrome Document Viewer** (`Invoice`, `Packing List`, `Draft BL`, `ICEGATE SB`, `LC MT700`) with zoom controls and pulsing discrepancy callouts.
  - **Interactive Full-Loop Controls:** Click **1-Click Send Amendment Chase** → **Simulate Revised PDFs Arriving** (auto-corrects BL & Checklist and re-runs Python rules to 100% green) → **1-Click Approve & Post Clean Job to ERP**.
- **100-Job Backtest & Audit Trail:** Separates unbiased operational false-alarm metrics (**Dataset A**: 100 consecutive uncorrected drafts) from known-failure recall testing (**Dataset B**: 95% confidence lower bound), alongside a live immutable audit log.
- **Desk & Modules Settings + Live PDF Upload:** Configure company name, target ERP (`Logi-Sys`, `CargoWise`, `Fresa`, `TallyPrime`), ICEGATE/LC toggles, or upload real PDF/image packets when `GEMINI_API_KEY` is configured.

### Pre-Seeded Showcase Shipments

| Job Ref | Corridor | Carrier / Mode | Initial Stage | What It Demonstrates |
| :--- | :--- | :--- | :--- | :--- |
| **`JOB-NSA-0842`** | `INNSA → DEHAM` | Maersk Ocean FCL | `2 · Verify Blockers` | Catches **$4,677** risk: Draft BL weight transposition (`12,040` vs `12,400 kg`), ICEGATE `SB005` slash mismatch (`KCM-26-27-0842`), and `RODTEPN` scrip loss |
| **`JOB-MUN-1109`** | `INMUN → NLRTM` | Hapag-Lloyd FCL | `3 · Chasing Fix` | Catches pallet count mismatch (`46` vs `48 PLT`) + high-value partner guardrail; ready to test **Simulate Revised PDFs → Post to CargoWise** |
| **`JOB-BLR-0518`** | `INBLR → DEFRA` | Lufthansa Air Cargo | `4 · Ready for ERP` | All 8/8 checks passed clean; ready for 1-click ERP posting |
| **`JOB-MAA-0791`** | `INMAA → USLAX` | MSC Ocean FCL | `Posted to ERP` | Completed job posted cleanly to `Logi-Sys` with zero re-typed fields |

---

## Deterministic Rule Engine Coverage

### Primary Pack: Cross-Border Trade & Freight (`backend/app/packs/trade_freight/`)
- **`TRD-001` — Invoice Line-Item & Grand-Total Arithmetic:** Exact `Decimal` verification of `qty × unit_price`, subtotal sum, and freight/insurance addition.
- **`TRD-002` — Exporter & Consignee Identity Match:** Fuzzy entity comparison (`RapidFuzz`) across Commercial Invoice, Packing List, and Draft BL.
- **`TRD-003` — Gross Weight Verification (`Invoice / PKL ↔ Draft BL`):** Blocks VGM & carrier weight transpositions before cutoff.
- **`TRD-004` — Port of Loading / Discharge Match:** Ensures routing consistency across Invoice, BL, and optional LC.
- **`TRD-005` — Total Packages / Cartons / Pallets Tally:** Cross-checks physical packing count against Draft BL and ICEGATE Checklist.
- **`TRD-006` — Optional Bank LC (`UCP 600`) Pre-Check:** Validates latest shipment date (`:44C:`), Incoterms (`:45A:`), and amount tolerances (`:32B:`) when LC checking is enabled.
- **`ICE-SB005` — ICEGATE Invoice Number Exact Punctuation Guard:** Catches hyphen/slash/space mismatches between Commercial Invoice and Shipping Bill Checklist that block automated IGST refunds.
- **`ICE-RODTEP` — RoDTEP Export Incentive Flag Guard:** Flags `RODTEPN` on eligible HS chapters before Shipping Bill filing.
- **`GR-*` — Dynamic Workspace Guardrails:** Evaluates natural-language policies created via the `"Ask for any rule"` bar (e.g., value-threshold partner sign-off holds).

### Secondary Reference Pack: Manufacturing 3-Way Match (`backend/app/packs/manufacturing_rfq/`)
- Reconciles **Purchase Order ↔ Goods Receipt Note (GRN) ↔ Supplier Invoice** (`MFG-001`–`MFG-003`) to catch short-delivery overbilling and unit-price variance.

---

## Architecture & Repository Layout

```text
cutline/
├── .gitignore
├── README.md
├── docs/
│   └── SupplyOps_AI_Startup_Architecture.html   # Full printable A4 v2.1 startup blueprint
├── backend/
│   ├── .env.example                             # Environment template (copy to .env)
│   ├── requirements.txt                         # Python dependencies
│   ├── app/
│   │   ├── main.py                              # FastAPI routes + SPA static serving
│   │   ├── core/
│   │   │   ├── models.py                        # Pydantic v2 domain models & enums
│   │   │   ├── engine.py                        # Shared Decimal math, fuzzy match, risk summaries
│   │   │   ├── extractor.py                     # PyMuPDF + Gemini structured multimodal extraction
│   │   │   └── store.py                         # SQLite persistence (runs, workspaces, guardrails, audit)
│   │   └── packs/
│   │       ├── registry.py                      # Swappable domain pack loader
│   │       ├── trade_freight/
│   │       │   ├── schemas.py                   # Invoice, PackingList, DraftBL, ICEGATE, LC schemas
│   │       │   ├── rules.py                     # Deterministic trade & customs verification engine
│   │       │   └── sample_data.py               # 4 realistic multi-stage seeded export packets
│   │       └── manufacturing_rfq/               # Secondary 3-way match pack
│   └── tests/
│       └── test_rules.py                        # Deterministic rule & seed unit tests
└── frontend/
    ├── index.html                               # Fonts (Instrument Serif, Plus Jakarta Sans, JetBrains Mono) + FOUC theme script
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.ts                           # Dev proxy (/api -> http://127.0.0.1:8000)
    └── src/
        ├── App.tsx                              # Hash router (#/ Landing <-> #/app Ops Desk) + API state
        ├── index.css                            # Light/Dark color-scheme tokens, tactile buttons, dark PDF chrome
        ├── types.ts                             # TypeScript interfaces mirroring backend models
        └── components/
            ├── LandingShowcase.tsx              # Editorial hero, Before/After, Swimlane toggle, Corridors, Footer
            ├── OpsWorkspace.tsx                 # Cut-Off Queue, Split Verification Studio, 100-Job Backtest, Settings
            ├── DocumentViewer.tsx               # Always-dark multi-tab paper document renderer with pulsing callouts
            └── ThemeToggle.tsx                  # Standards-compliant Light/Dark toggle
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript 5.6, Vite 6, Tailwind CSS 3.4, Lucide Icons, `Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono` |
| **Backend API** | FastAPI (`>=0.115`), Uvicorn, Pydantic v2 (`>=2.9`) |
| **Verification Engine** | Python `decimal.Decimal` (exact financial/weight math), `RapidFuzz` (entity matching), strict regex/string compliance rules |
| **Document AI (Optional)** | `google-genai` (`gemini-2.5-flash` structured JSON extraction) + `PyMuPDF` (`pymupdf`) |
| **Persistence** | Local SQLite (`supply_ops_v2.db`, zero external DB setup required for local dev) |

---

## Quick Start — Windows & macOS/Linux

### Prerequisites
- **Git**
- **Python 3.10+**
- **Node.js 18+** (includes `npm`)

### Option A: Windows (PowerShell)

```powershell
# 1. Clone the repository
git clone https://github.com/prarthana2031/cutline.git
cd cutline

# 2. Install & build the React frontend bundle (served by FastAPI)
cd frontend
npm install
npm run build
cd ..

# 3. Create Python virtual environment & install backend dependencies
cd backend
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
copy .env.example .env

# 4. Start the unified FastAPI + React server
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Option B: macOS / Linux (Terminal)

```bash
# 1. Clone the repository
git clone https://github.com/prarthana2031/cutline.git
cd cutline

# 2. Install & build the React frontend bundle
cd frontend && npm install && npm run build && cd ..

# 3. Create Python virtual environment & install backend dependencies
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# 4. Start the unified server
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Open in Your Browser
- **Editorial Product Showcase:** http://localhost:8000/#/
- **Live Freight & CHA Ops Desk:** http://localhost:8000/#/app
- **Interactive OpenAPI / Swagger Docs:** http://localhost:8000/docs

---

## Development Mode & Environment Variables

### Hot-Reload Frontend Development (Two Terminals)
When actively editing React components in `frontend/src/`:

1. **Terminal 1 (Backend API on `:8000`):**
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
2. **Terminal 2 (Vite Dev Server on `:5173`, proxies `/api` → `:8000`):**
   ```powershell
   cd frontend
   npm run dev
   ```
   Open **http://localhost:5173**. When finished, run `npm run build` inside `frontend/` so FastAPI on `:8000` serves the latest production bundle.

### Environment Variables (`backend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | *(blank)* | Optional. Add a key from [Google AI Studio](https://aistudio.google.com/apikey) to enable live PDF/image upload extraction via `/api/reconcile/upload`. Leave blank to run all pre-seeded & simulated workflows with zero API charges. |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model used for structured document extraction when live uploads are enabled. |
| `SQLITE_DB_PATH` | `supply_ops_v2.db` | Local SQLite database file storing seeded shipments, workspace settings, custom guardrails, and audit logs. |

> **Security Note:** `.env` and `*.db` files are strictly ignored in `.gitignore` and must never be committed.

---

## REST API Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check, version (`2.1.0`), Gemini key status, available domain packs |
| `GET` | `/api/runs` | List active shipment reconciliation runs for a workspace |
| `GET` | `/api/runs/{run_id}` | Fetch full run details (documents, discrepancies, confidence chips, timeline, thread) |
| `POST` | `/api/demo/{pack_id}` | Generate and verify a fresh demo packet (`trade_freight` or `manufacturing_rfq`) |
| `POST` | `/api/runs/{run_id}/chase` | Dispatch amendment chase notice and transition job to `chase` stage |
| `POST` | `/api/runs/{run_id}/simulate-revised` | Simulate carrier/CHA returning corrected v2 PDFs and re-run deterministic rules |
| `POST` | `/api/runs/{run_id}/post-erp` | Record human approval, generate ERP job ID, and mark job `posted_to_erp` |
| `GET` / `POST` | `/api/guardrails` | List or add live natural-language operational rules (`"Ask for any rule"`) |
| `GET` | `/api/metrics/backtest` | Retrieve Dataset A / Dataset B backtest metrics & terminal cut-off readiness |
| `POST` | `/api/reconcile/upload` | Multipart real PDF/image extraction + deterministic reconciliation (requires `GEMINI_API_KEY`) |
| `POST` | `/api/reconcile/json` | Run deterministic reconciliation directly on structured JSON payloads |
| `GET` / `PUT` | `/api/workspaces/{workspace_id}` | Read or update desk name, connected ERP target, and active modules |
| `GET` | `/api/audit` | Retrieve immutable operations audit trail |

---

## Testing & Resetting Demo Data

### Run Backend Deterministic Rule & Seed Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest discover -v
```

### Type-Check & Build Frontend
```powershell
cd frontend
npm run build
```

### Reset Seeded Demo Shipments to Fresh State
If you ran all 4 seeded jobs through **Chase → Revised → Posted to ERP** and want to restore the fresh initial showcase state:
1. Stop the running `uvicorn` server (`Ctrl + C`).
2. Delete `backend/supply_ops_v2.db`.
3. Restart `uvicorn` — `LocalStore.ensure_seeded_runs()` automatically recreates all 4 pristine shipments.

---

## Statistical Validation & Roadmap

Cutline is engineered around explicit, falsifiable operational gates (detailed in [docs/SupplyOps_AI_Startup_Architecture.html](docs/SupplyOps_AI_Startup_Architecture.html)):

- **Unbiased Backtest Gate (Dataset A — 100 consecutive uncorrected drafts):**
  - False-alarm rate `< 0.25` per shipment
  - Median human clerk review `< 5.0` minutes per shipment
- **Recall Stress Gate (Dataset B — separate historical failure set):**
  - Tracked independently with 95% binomial confidence lower bounds rather than cherry-picked accuracy claims.

### Product Roadmap
1. **Phase 1 (Current — Live Demo & Pilot Ready):** Editorial showcase + Split Verification Studio, deterministic Trade/ICEGATE/optional-LC rule engine, natural-language guardrails, 4-step interactive loop, SQLite audit log, and Gemini live PDF extraction.
2. **Phase 2 (First 3–10 Paying Forwarder/CHA Pilots):** Inbound email (`Postmark` / Gmail/M365 webhook) & Meta WhatsApp Business API intake, real PDF bounding-box crop overlays (`react-pdf`), and first deep production ERP connector (`Logi-Sys` or `CargoWise` eAdaptor XML).
3. **Phase 3 (Scale):** Multi-corridor customs adapters (US CBP / EU ICS2 / UK CDS), Temporal multi-day amendment chasing workflows, and optional AR/demurrage recovery modules.
