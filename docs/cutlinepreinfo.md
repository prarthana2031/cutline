# Cutline — Complete Founder's Playbook (On-Field, Tech Stack & Business Stack)

> **Mission:** Eliminate pre-cutoff export/import documentation errors, BL amendment fees, ICEGATE holds, and ERP double-entry for mid-sized Freight Forwarders and Customs House Agents (CHAs).

---

## 1. On-Field Reality: How a CHA & Forwarder Desk Actually Operates

Before writing another line of code or walking into an office at **Kulur Commerce Centre** or **Kottara Chowki**, you need to understand the exact human workflow and vocabulary on a forwarding desk.

### Who Sits in a Mid-Sized CHA / Forwarder Office (15–80 Staff)
| Role | What They Actually Do | Why They Care About Cutline |
| :--- | :--- | :--- |
| **Managing Partner / Director (F-Card Holder)** | Owns the customs broker license, handles key exporter relationships, absorbs penalties/client churn. | **The Economic Buyer.** Loses sleep over big clients leaving after a missed vessel cutoff, stuck IGST refund (`SB005`), or forfeited `RoDTEP` scrip. |
| **Export/Import Docs Manager (G-Card Holder)** | Supervises 4–15 documentation clerks; signs off on ICEGATE checklists & Draft BLs before submission. | **The Champion.** Drowns in 4 PM–7 PM cutoff chaos checking 30–80 jobs/day across WhatsApp & email. |
| **Documentation Clerk / Executive** | Downloads PDFs, types data into `Logi-Sys` / `Visual Impex` / `CargoWise`, generates draft checklist, chases shippers for corrections. | **The Daily User.** Spends 35–45 mins per job copy-pasting and eyeballing tiny numbers. Hates learning complex new software; loves anything that removes re-typing. |
| **Field Runner / Port Dock Staff (H-Card Holder)** | Physically clears cargo at port gates, CFS, customs exam sheds (Panambur / Baikampady / JNPT). | Suffers directly when a carton/pallet or weight mismatch triggers a physical customs examination hold. |
| **Accounts / Billing Clerk** | Raises debit notes / agency invoices in `TallyPrime` or ERP; reconciles shipping line bills. | Wants clean job numbers and zero unbilled amendment/demurrage leakage. |

### The Real Lifecycle of One Export Shipment
```mermaid
flowchart TD
    A["1. Booking & Pre-Alert<br/>Exporter emails/WhatsApps Invoice + Packing List"] --> B["2. Shipping Instruction (SI)<br/>Clerk types SI into Carrier Portal (Maersk/Hapag/MSC)"]
    B --> C["3. Draft BL & ICEGATE Checklist<br/>Carrier sends Draft BL; CHA software generates Annexure-C Checklist"]
    C --> D["4. THE DANGER ZONE (Pre-Cutoff)<br/>Weights, cartons, HS codes, SB005 invoice slashes & RoDTEP checked manually"]
    D -->|Error Missed| E["Demurrage, BL Amendment Fee ($125-$250),<br/>SB005 IGST Freeze, or Permanent RoDTEP Loss"]
    D -->|Error Caught Early| F["5. Gate-In + VGM + LEO<br/>Container enters port, Customs issues Let Export Order"]
    F --> G["6. Vessel Sails + EGM Filed<br/>Export General Manifest locks; IGST & RoDTEP scrolls trigger"]
```

### Insider Vocabulary You MUST Know Before Walking In
- **CHA vs. Freight Forwarder:** A **Freight Forwarder** books ocean/air space with shipping lines (Maersk, MSC, Hapag-Lloyd) and issues House BLs. A **CHA (Customs Broker)** holds a government license to file Shipping Bills (export) and Bills of Entry (import) on **ICEGATE**. Most mid-sized Indian firms do *both* under one roof.
- **Shipping Bill (SB) & Annexure-C Checklist:** The draft summary a CHA sends to the exporter for approval *before* submitting to Indian Customs (ICEGATE). Once **LEO (Let Export Order)** and **EGM (Export General Manifest)** are filed, fixing a mistake is painfully slow or impossible.
- **`SB005` Error:** ICEGATE's infamous invoice-number mismatch error. If the Commercial Invoice says `KCM/26-27/0842` (in GSTR-1) but the clerk typed `KCM-26-27-0842` on the Shipping Bill, the automated IGST refund scroll **freezes**.
- **`RODTEPY` vs. `RODTEPN`:** The declaration flag claiming **RoDTEP** (Remission of Duties and Taxes on Exported Products, typically 0.5%–4.3% of FOB value). Leaving it as `RODTEPN` by mistake forfeits the exporter's duty credit scrip.
- **VGM (Verified Gross Mass):** Mandatory container weight filing before port gate-in. A gross weight transposition between Packing List and Draft BL blocks container loading.
- **SI Cut-Off vs. Gate-In Cut-Off:** Shipping Instruction deadline (for BL draft) vs. physical container entry deadline at the port terminal.
- **Form 13:** Electronic gate-in permit required at Indian ports (JNPT, Mundra, NMPT) to move an export container into the terminal.
- **ICD / CFS / DPD:** Inland Container Depot (e.g., ICD Whitefield, Bengaluru), Container Freight Station, Direct Port Delivery.

### Mangalore Port (`NMPT` / `INIXE`) On-Field Specifics
If you start your field discovery in **Mangaluru**, tailor your questions to what actually moves through **New Mangalore Port (Panambur)**:
- **Top Containerized Exports:** **Coffee** (India's #1 coffee export port!), **Cashew kernels**, **Marine/Seafood (reefer containers)**, **Granite/Minerals**, **Petrochemicals/POL (MRPL)**, and **Industrial/Agro goods**.
- **Specific Pain Points at NMPT:**
  - Coffee, cashew, and marine exports carry **strict weight/bag-count tolerances**, **Phytosanitary / Health Certificates**, **Certificate of Origin (COO)**, and **DGFT RoDTEP / Drawback** claims — meaning one typo across Invoice, Packing List, Phyto Cert, and Draft BL delays a perishable or high-value shipment.
  - **Best Walk-In Clusters:** Visit **Commerce Centre (Kulur)** (3 registered CHAs in one building: *Cochin Clearing House*, *Jacways Logistics*, *Ambiga Enterprises*) and **ABCO Trade Centre / Kottara Chowki** (*Marinelinks*, *GAC Shipping*, *Amogha Shipping* — whose head, Gangadhar Shetty, is also President of the Mangalore CHA Association).

### How to Run Your First 10 Field Interviews (Do's & Don'ts)
- **DO NOT** walk in pitching "We built an AI platform to automate your business." CHAs hear software pitches every week and hate AI hype.
- **DO** open with: *"We're engineering students/founders researching export documentation delays at NMPT. Can I buy you 10 minutes of tea/coffee to understand how your team checks Draft BLs and ICEGATE checklists before cutoff?"*
- **The 7 Golden Questions to Ask:**
  1. *"Walk me through the last shipment where a document typo cost money or delayed gate-in. What broke?"*
  2. *"Which software does your desk use right now — `Logi-Sys`, `Visual Impex`, `Fresa`, `CargoWise`, or Excel?"*
  3. *"How do shipper invoices and packing lists arrive — email, WhatsApp, or both?"*
  4. *"Do you see `SB005` mismatches or `RoDTEP` flag misses often, or is Draft BL weight/package mismatch a bigger headache?"*
  5. *"Do your clients send Bank LCs to you, or do exporters handle LCs directly with their bank?"* *(Validates whether LC checks stay optional.)*
  6. *"How many minutes does a clerk spend per shipment checking drafts and re-typing into your ERP?"*
  7. *"If we sign a 1-page NDA and run 50 of your past **uncorrected** draft packets (first drafts + amendment emails) through our prototype for free to show you what we catch, would you share them?"*

---

## 2. The Complete Tech Stack (Now → Paid Pilots → Scale)

### Architecture Principle (Why Cutline Can Win)
**Probabilistic AI extracts; Deterministic Python verifies; Humans approve exceptions.**
Never ask an LLM "is this shipment okay?" LLMs hallucinate arithmetic and miss single-character punctuation (`/` vs `-`).

### Layer-by-Layer Tech Stack

| Layer | Phase 1: Current Prototype (Built) | Phase 2: First 3–10 Paid Pilots (Build Next) | Phase 3: Global Scale |
| :--- | :--- | :--- | :--- |
| **Frontend UI** | React 18, TypeScript, Vite 6, Tailwind CSS 3.4 | Add **`react-pdf`** / **PDF.js** with real coordinate bounding-box overlays on uploaded PDFs | Multi-branch role permissions, SSO, keyboard-first review queue |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2 | FastAPI + **Celery / Temporal / Trigger.dev** for multi-day async shipment chases & cutoff SLA alerts | Micro-workers per customs jurisdiction (India / EU / US / UK) |
| **Document Extraction** | Pass-1 `PyMuPDF` native text + Pass-2 `Gemini 2.5 Flash` structured output + text-presence agreement check | Add **Google Document AI** or **Azure Document Intelligence** (returns exact OCR word bounding boxes + table rows for scanned PDFs) + Gemini Vision cross-check + **empirically calibrated thresholds** | Fine-tuned layout router + automated vendor template memory |
| **Verification Engine** | Python `Decimal`, `RapidFuzz`, regex/string rules (`TRD-001..008`, `ICE-SB005`, `ICE-RODTEP`, `UCP-600-*`, `GR-*`) | Load official **DGFT Appendix 4R (RoDTEP)** & **CBIC ITC-HS / Drawback** tables (versioned JSON/Postgres) + **real v2 PDF diffing** | Pluggable country packs (US CBP ACE, EU ICS2, UK CDS) |
| **Inbound / Outbound Channels** | Local SQLite simulation | **Postmark Inbound Webhook** or **Gmail / Microsoft 365 Graph API** (`docs@company.cutline.ai`) + **Meta WhatsApp Cloud API** (or Interakt/Gupshup) | Dedicated per-tenant email + WhatsApp Business numbers |
| **ERP Connectors** | Demo ERP job ID generation | **Pick 1 deep connector first** based on your first 3 customers: **Softlink `Logi-Sys`** (XML/API) or **`Visual Impex`** (India) or **`CargoWise One`** (eAdaptor XML) | Pre-built connectors for `Logi-Sys`, `CargoWise`, `Fresa`, `Magaya`, `TallyPrime` |
| **Database & Storage** | Local SQLite (`supply_ops_v2.db`) | **Supabase Postgres** (Row-Level Security per tenant) + **Cloudflare R2 / AWS S3** (encrypted PDFs with 30-day lifecycle auto-delete) | Multi-region Postgres (Mumbai `ap-south-1` for India DPDP + US/EU regions) |
| **Observability & Backtesting** | `unittest` suite | **Real Historical Backtest CLI** (runs labelled uncorrected PDFs, computes true precision/recall/false-alarm rate), **Sentry**, **PostHog** | Continuous regression suite per customer template |

### Lean Founder Monthly Cloud Burn (Phase 2 — First 3–5 Pilots)
You do **not** need VC money to run your first 5 paying customers:
- **Hosting (Render / Railway / Fly.io + Vercel):** \$25–\$40/mo
- **Database & Storage (Supabase Pro + Cloudflare R2):** \$25/mo
- **Email & WhatsApp (Postmark + Meta WhatsApp Cloud API):** \$15–\$30/mo
- **AI Extraction (Gemini 2.5 Flash + Document AI on ~1,500 shipments/mo × 4 PDFs):** ~\$30–\$60/mo
- **Total Infra Burn:** **~\$100–\$155/month** (while 3 pilot customers at ₹40,000/mo each bring in **₹1.2L / ~\$1,400/month** = **>85% gross margin** before support!).

---

## 3. The Business Stack (Pricing, Legal, Sales & GTM)

### Ideal Customer Profile (ICP)
- **Target:** Independent, mid-sized Freight Forwarders & CHAs handling **100 to 1,500 shipments/month** (15–100 employees).
- **Avoid at Start:** Tiny 1–2 person brokers (won't pay ₹35k/mo) and mega-enterprises like DHL/Kuehne+Nagel (18-month procurement cycles).

### Pricing & Pilot Structure
| Market | Free Wedge (No Friction) | Paid 60-Day Pilot | Annual Contract |
| :--- | :--- | :--- | :--- |
| **India (NMPT, JNPT, Mundra, BLR, Chennai)** | **Free 50-Shipment Historical Backtest** (on their past *uncorrected* drafts + amendment emails) | **₹25,000–₹40,000 / month** (includes up to 100 jobs + ₹200/extra job) | **₹45,000 / month** + ₹250/extra job |
| **Global (UK / EU / US Forwarders)** | **Free 50-Shipment Historical Backtest** | **\$500 / month** (first 50 jobs + \$6–\$8/extra job) | **\$750–\$1,500 / month** + usage |

> **Golden Pricing Rule:** Never price by "per seat." Forwarders hate seat taxes and will share one login. Price by **base desk fee + shipments cleared**.

### Essential Legal & Trust Stack (Don't Over-Spend Early)
1. **Company Entity:** Start interviewing & building immediately. Incorporate an **Indian Private Limited** (₹15k–₹25k via Razorpay Rize / Vakilsearch / local CA) once your first pilot is ready to pay. *(Only add a Delaware C-Corp later if raising from US VCs / YC.)*
2. **1-Page Mutual NDA & Data Handling Addendum:** Every CHA will ask *"Will our client rates and shipper lists leak to competitors?"* Have a clean 1-page NDA ready promising:
   - Strict tenant isolation (zero cross-customer data sharing)
   - **Zero Data Retention (ZDR)** on AI model APIs (no training on customer PDFs)
   - Configurable PDF auto-deletion (30/90 days) aligned with **India's DPDP Act**
3. **Regulatory Disclaimer:** Explicitly state in your Terms of Service that Cutline is a **pre-filing verification assistant** — the licensed CHA remains the legal filer of record and must review/approve every submission.
4. **Skip SOC 2 Until \$250k+ ARR:** Mid-sized CHAs care about an NDA, Indian data residency (`ap-south-1`), and human approval logs — not a \$30k SOC 2 audit in Month 2.

### Go-To-Market & Ops Tool Stack
- **CRM & Pipeline:** Start with your exported Excel trackers (`Cutline_Mangalore_NMPT_Contacts.xlsx` & `Cutline_20_Outreach_Contacts.xlsx`) → upgrade to **HubSpot Free** or **Attio** once you have 50+ active leads.
- **Outreach Channels:**
  1. **In-person walk-ins** (Mangaluru Kulur / Kottara Chowki, Bengaluru, Mumbai) — highest trust in Indian logistics.
  2. **WhatsApp + Short 90-second Loom video** showing `JOB-NSA-0842` catching `SB005` + `RODTEPN` + Draft BL weight transposition.
  3. **CHA Association Intros** (`Mangalore CHA Assoc`, `BCBA`, `FFFAI`, `CCBA`).
- **Billing & Accounting:** **Zoho Books** (GST-compliant Indian invoicing) + **Razorpay** (India) / **Stripe** (Global).

---

## 4. Your 90-Day Execution Roadmap

```mermaid
flowchart LR
    W1["Weeks 1-2<br/>10 Field Interviews<br/>(Mangalore + BLR)<br/>Get 1st Uncorrected Packets"] --> W2["Weeks 3-5<br/>Real Historical Backtest<br/>Build Live Email Intake +<br/>Real PDF Bounding Boxes"]
    W2 --> W3["Weeks 6-8<br/>2-3 Paid Pilots<br/>Build 1 Deep ERP Export<br/>(Logi-Sys or CargoWise)"]
    W3 --> W4["Weeks 9-12<br/>Measured ROI Case Study<br/>Expand to JNPT/Mundra/UK<br/>Apply to YC / Seed"]
```

### Concrete Go / No-Go Gates (Before Scaling)
Do **not** expand to a second industry or hire salespeople until you measure these 4 real numbers on **100 consecutive uncorrected customer shipments**:
1. **False-alarm rate:** `< 0.25` false alarms per shipment.
2. **Median clerk review time:** `< 5.0` minutes per shipment.
3. **Known-failure recall:** Tested on a separate historical failure set with CHA-verified ground truth.
4. **Willingness to pay:** At least **2–3 independent CHAs/forwarders paying monthly** out of their own pocket.

---

## 5. Seven Traps That Kill Trade-Tech Startups (Avoid These)

1. **Trying to replace the ERP:** Forwarders will not migrate off `Logi-Sys` or `CargoWise` for a 2-person startup. Always position Cutline as the **pre-filing shield that feeds clean data INTO their existing ERP**.
2. **Selling to exporters instead of CHAs/Forwarders:** An average exporter ships 5–15 times/month (low urgency). A mid-sized CHA clears **150–1,000 shipments/month** (daily pain, high ROI).
3. **Testing only on "final" shipment files:** Final archived packets have *already been fixed*. Always ask for **first drafts + amendment email threads**.
4. **Fake AI claims:** Never claim "0% hallucination" or show simulated backtest numbers as real customer benchmarks — CHAs will catch you on the first messy scanned PDF and trust dies instantly.
5. **Hardcoding regulatory tables:** RoDTEP rates and ITC-HS chapters change via DGFT notifications. Version them as data files and have a practising CHA review every customs rule before operational rollout.
6. **Building 5 ERP connectors at once:** Build **one** rock-solid export/import bridge for the exact ERP your first 3 pilot customers use (even starting with clean `Logi-Sys` Excel/XML template export on Week 1!).
7. **Forgetting the field reality of WhatsApp:** In India, half of all packing lists and dock tallies arrive as crooked phone photos on WhatsApp. Your intake pipeline must handle WhatsApp PDFs and mobile camera images gracefully.
