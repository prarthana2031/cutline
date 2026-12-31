from __future__ import annotations

import os
import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from app.core.engine import summarize_discrepancies
from app.core.extractor import extract_structured_document
from app.core.models import (
    ApprovalStatus,
    GuardrailRule,
    PipelineStage,
    ReconciliationRun,
    ThreadMessage,
    TimelineEvent,
    WorkspaceConfig,
)
from app.core.store import LocalStore
from app.packs.registry import get_pack, list_packs
from app.packs.trade_freight.rules import run_trade_rules
from app.packs.trade_freight.sample_data import seed_initial_runs
from app.packs.trade_freight.schemas import TradePacket

load_dotenv()

app = FastAPI(
    title="SupplyOps AI — Freight Forwarder & CHA Operations Hub",
    version="2.1.0",
    description="Collect -> Verify -> Chase -> Post to ERP",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

store = LocalStore()
store.ensure_seeded_runs(seed_initial_runs)

ROOT_DIR = Path(__file__).resolve().parents[2]
FRONTEND_DIST = ROOT_DIR / "frontend" / "dist"
FRONTEND_LEGACY = ROOT_DIR / "frontend" / "index.html"


class ApprovalRequest(BaseModel):
    status: ApprovalStatus
    actor: str = "Ops Manager"
    note: str = ""


class ChaseRequest(BaseModel):
    channel: str = "Email + WhatsApp"
    recipient: str = "Maersk Export Desk & Shipper Docs"
    message_body: str
    actor: str = "Dana R. (Ops Lead)"


class GuardrailCreateRequest(BaseModel):
    prompt_text: str = ""
    rule_type: str = "max_value_hold"
    threshold_usd: float | None = None
    actor: str = "Dana R. (Ops Lead)"


class JsonReconcileRequest(BaseModel):
    workspace_id: str = "ws_default"
    pack_id: str = "trade_freight"
    packet: Dict[str, Any]


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "version": "2.1.0",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        "available_packs": [p["pack_id"] for p in list_packs()],
    }


@app.get("/api/packs")
def api_list_packs():
    return {"packs": list_packs()}


@app.get("/api/workspaces/{workspace_id}")
def api_get_workspace(workspace_id: str):
    try:
        return store.get_workspace(workspace_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.put("/api/workspaces/{workspace_id}")
def api_update_workspace(workspace_id: str, config: WorkspaceConfig):
    config.workspace_id = workspace_id
    get_pack(config.active_pack_id)
    saved = store.save_workspace(config)
    store.log_audit(
        workspace_id=workspace_id,
        run_id="workspace_config",
        actor="Admin",
        action="workspace_updated",
        details=f"ERP: {saved.erp_system} | Confidence cutoff: {saved.confidence_cutoff}",
    )
    return saved


@app.get("/api/guardrails")
def api_list_guardrails(workspace_id: str = "ws_default"):
    return {"guardrails": store.list_guardrails(workspace_id)}


@app.post("/api/guardrails")
def api_add_guardrail(req: GuardrailCreateRequest, workspace_id: str = "ws_default"):
    """
    Constrained policy builder: creates a deterministic shipment-value approval hold
    (explicit threshold_usd or parsed numeric USD threshold) and applies it live.
    """
    txt = req.prompt_text.strip()
    threshold = req.threshold_usd
    if threshold is None and txt:
        num_match = re.search(r"\$?\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(k|K)?", txt)
        if num_match:
            raw_val = float(num_match.group(1).replace(",", ""))
            if num_match.group(2):
                raw_val *= 1000.0
            threshold = raw_val

    if threshold is None or threshold <= 0:
        raise HTTPException(
            status_code=400,
            detail="Currently supported policy type is a Shipment Value Hold. Provide a positive USD threshold (e.g. 45000).",
        )

    label = txt or f"Hold shipments above ${threshold:,.0f} for senior partner sign-off before ERP posting."

    rule = GuardrailRule(
        id=f"gr_{uuid.uuid4().hex[:6]}",
        prompt_text=label,
        rule_type="max_value_hold",
        threshold_usd=threshold,
        active=True,
        created_by=req.actor,
    )
    store.save_guardrail(rule, workspace_id)
    store.log_audit(
        workspace_id=workspace_id,
        run_id="guardrails",
        actor=req.actor,
        action="guardrail_added",
        details=f"max_value_hold > ${threshold:,.0f} | {label}",
    )

    # Re-evaluate active trade shipments so the guardrail shows up live
    ws = store.get_workspace(workspace_id)
    all_rules = store.list_guardrails(workspace_id)
    for run in store.list_runs(workspace_id):
        if run.pack_id == "trade_freight" and run.stage not in (PipelineStage.POSTED,):
            pkt = TradePacket.model_validate(run.extracted_documents)
            discs, draft = run_trade_rules(
                pkt,
                enable_lc=ws.modules.optional_lc_checks,
                enable_icegate=ws.modules.icegate_checklist,
                guardrails=all_rules,
            )
            run.discrepancies = discs
            run.summary = summarize_discrepancies(discs)
            run.draft_amendment_message = draft
            store.save_run(run)

    return rule


@app.get("/api/metrics/backtest")
def api_backtest_metrics(workspace_id: str = "ws_default"):
    """
    Returns live workspace queue counts alongside ILLUSTRATIVE / SIMULATED demo
    backtest figures. These historical backtest figures are placeholders for UI
    demonstration and are NOT measured from a live customer dataset yet.
    """
    runs = store.list_runs(workspace_id)
    total_risk = sum(r.summary.get("estimated_risk_usd", 0.0) for r in runs)
    avg_review = (
        round(sum(r.review_minutes for r in runs) / len(runs), 1) if runs else 3.1
    )
    return {
        "is_simulated_demo": True,
        "disclaimer": "Illustrative demo backtest figures — not measured on a live historical customer dataset yet.",
        "live_queue_count": len(runs),
        "live_risk_caught_usd": round(total_risk, 2),
        "median_review_minutes": avg_review,
        "target_review_minutes": 5.0,
        "consecutive_backtest": {
            "sample_size": 100,
            "dataset_type": "Simulated Target: 100 Consecutive Uncorrected Drafts",
            "false_alarm_rate_per_shipment": 0.18,
            "go_no_go_limit": 0.25,
            "median_review_minutes": 3.4,
            "shipments_needing_human_crop_glance_pct": 34.0,
        },
        "failure_stress_set": {
            "known_errors_tested": 64,
            "errors_caught": 63,
            "observed_recall_pct": 98.4,
            "ci_95_lower_bound_pct": 91.6,
            "note": "Illustrative demo target. Proving >98% recall at 95% confidence requires ~150 real historical errors with 0 misses.",
        },
        "port_cutoffs": [
            {"terminal": "Nhava Sheva (INNSA)", "cutoff": "17:00 IST", "ready_pct": 78, "jobs": "14 / 18 cleared"},
            {"terminal": "Mundra (INMUN)", "cutoff": "20:00 IST", "ready_pct": 83, "jobs": "10 / 12 cleared"},
            {"terminal": "BLR / MAA Air Cargo", "cutoff": "22:30 IST", "ready_pct": 92, "jobs": "11 / 12 cleared"},
        ],
    }


@app.get("/api/runs")
def api_list_runs(workspace_id: str = "ws_default", limit: int = 40):
    return {"runs": store.list_runs(workspace_id=workspace_id, limit=limit)}


@app.get("/api/runs/{run_id}")
def api_get_run(run_id: str):
    run = store.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@app.post("/api/demo/{pack_id}")
def api_run_demo(pack_id: str = "trade_freight", workspace_id: str = "ws_default"):
    try:
        pack = get_pack(pack_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    demo_packet = pack.get_demo_packet()
    discrepancies, draft_msg = pack.run_rules(demo_packet)
    summary = summarize_discrepancies(discrepancies)
    ref = f"JOB-NSA-{uuid.uuid4().hex[:4].upper()}"

    run = ReconciliationRun(
        run_id=f"run_{uuid.uuid4().hex[:8]}",
        workspace_id=workspace_id,
        pack_id=pack_id,
        reference_code=ref,
        shipper_name="Kaveri Cotton Mills",
        consignee_name="Nordic Apparel GmbH",
        corridor="INNSA → DEHAM",
        port_terminal="Nhava Sheva (JNPT)",
        cutoff_label="Today · 17:00 IST",
        cutoff_hours_left=3.5,
        vessel_flight="MAERSK SEOUL / 649W",
        container_awb="MSKU8492014",
        erp_target="Logi-Sys",
        review_minutes=3.1,
        stage=PipelineStage.VERIFY,
        summary=summary,
        discrepancies=discrepancies,
        extracted_documents=demo_packet.model_dump(),
        timeline=[
            TimelineEvent(
                time_label=datetime.now().strftime("%I:%M %p"),
                actor="SupplyOps AI",
                title=f"Ingested & verified demo packet {ref}",
                detail=f"{summary['critical_count']} critical blockers caught",
                tone="alert" if summary["critical_count"] > 0 else "good",
            )
        ],
        draft_amendment_message=draft_msg,
    )
    store.save_run(run)
    return run


@app.post("/api/runs/{run_id}/chase")
def api_send_amendment_chase(run_id: str, req: ChaseRequest):
    """
    DEMO SIMULATION: Records an outbound amendment notice in local SQLite and
    moves the job to CHASE stage. Does NOT send a live external email or WhatsApp
    message yet (live Postmark/WhatsApp Cloud API delivery is Phase 2).
    """
    run = store.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    now_lbl = datetime.now().strftime("%I:%M %p")
    run.stage = PipelineStage.CHASE
    run.status = ApprovalStatus.AMENDMENT_CHASING
    run.messages.append(
        ThreadMessage(
            id=f"msg_{uuid.uuid4().hex[:6]}",
            channel=f"{req.channel} (Simulated)",
            sender=f"Cutline Demo (Logged by {req.actor})",
            role="outbound",
            timestamp=now_lbl,
            subject=f"URGENT Pre-Cutoff Amendment — {run.reference_code}",
            body=req.message_body,
            attachments=[],
        )
    )
    run.timeline.append(
        TimelineEvent(
            time_label=now_lbl,
            actor=req.actor,
            title=f"Simulated amendment chase logged ({req.channel})",
            detail=f"To: {req.recipient} · Local SQLite demo log (no external send)",
            tone="action",
        )
    )
    store.save_run(run)
    store.log_audit(
        workspace_id=run.workspace_id,
        run_id=run.run_id,
        actor=req.actor,
        action="amendment_chase_simulated",
        details=f"Logged simulated amendment notice ({req.channel}) for {run.reference_code}",
    )
    return run


@app.post("/api/runs/{run_id}/simulate-revised")
def api_simulate_revised_documents(run_id: str):
    """
    DEMO SIMULATION ONLY: Mutates the stored packet to align Draft BL & ICEGATE
    Checklist values and re-runs deterministic Python rules — ALWAYS reapplying
    all active workspace guardrails so approval holds cannot be bypassed.
    Does not ingest a real uploaded v2 PDF.
    """
    run = store.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    if run.pack_id != "trade_freight":
        raise HTTPException(status_code=400, detail="Simulation supported for trade_freight packets.")

    pkt = TradePacket.model_validate(run.extracted_documents)
    # Align BL weights, package counts & goods description to verified Packing List
    old_pkgs = pkt.bill_of_lading.total_packages
    new_pkgs = pkt.packing_list.total_packages
    pkt.bill_of_lading.gross_weight_kg = pkt.packing_list.gross_weight_kg
    pkt.bill_of_lading.total_packages = new_pkgs
    if old_pkgs != new_pkgs and pkt.bill_of_lading.goods_description:
        pkt.bill_of_lading.goods_description = re.sub(
            rf"\b{old_pkgs}\b",
            str(new_pkgs),
            pkt.bill_of_lading.goods_description,
            count=1,
        )
    # Fix ICEGATE checklist SB005 invoice number & RoDTEP flag
    if pkt.icegate_checklist:
        pkt.icegate_checklist.declared_invoice_number = pkt.commercial_invoice.invoice_number
        pkt.icegate_checklist.rodtep_flag = "RODTEPY"
        pkt.icegate_checklist.total_packages = pkt.packing_list.total_packages
        pkt.icegate_checklist.gross_weight_kg = pkt.packing_list.gross_weight_kg

    ws = store.get_workspace(run.workspace_id)
    active_guardrails = store.list_guardrails(run.workspace_id)
    discs, draft = run_trade_rules(
        pkt,
        enable_lc=ws.modules.optional_lc_checks,
        enable_icegate=ws.modules.icegate_checklist,
        guardrails=active_guardrails,
    )
    summary = summarize_discrepancies(discs)
    now_lbl = datetime.now().strftime("%I:%M %p")

    run.extracted_documents = pkt.model_dump()
    run.discrepancies = discs
    run.summary = summary
    run.draft_amendment_message = draft
    has_warnings = summary.get("warning_count", 0) > 0
    run.stage = PipelineStage.READY if summary["critical_count"] == 0 else PipelineStage.VERIFY
    run.status = ApprovalStatus.PENDING_REVIEW if has_warnings else ApprovalStatus.APPROVED

    run.messages.append(
        ThreadMessage(
            id=f"msg_{uuid.uuid4().hex[:6]}",
            channel="Email (Simulated)",
            sender="Carrier & CHA Docs Desk (Demo Simulation)",
            role="inbound",
            timestamp=now_lbl,
            subject=f"RE: Amended Draft BL & Checklist — {run.reference_code}",
            body="Simulated revised Draft BL and updated ICEGATE Checklist applied (weights, package count, exact invoice slashes, and RODTEPY aligned).",
            attachments=[
                f"Simulated_BL_{pkt.bill_of_lading.bl_number}_v2.pdf",
                "Simulated_ICEGATE_Checklist_v2.pdf",
            ],
        )
    )
    run.timeline.append(
        TimelineEvent(
            time_label=now_lbl,
            actor="Cutline Demo",
            title=(
                "Simulated revised packet re-checked (Policy hold active)"
                if has_warnings
                else "Simulated revised packet re-checked — 0 critical blockers"
            ),
            detail=(
                f"{summary['passed_count']}/{summary['total_checks']} passed · "
                f"{summary['warning_count']} policy/LC warning(s) still require sign-off"
            ),
            tone="action" if has_warnings else "good",
        )
    )
    store.save_run(run)
    store.log_audit(
        workspace_id=run.workspace_id,
        run_id=run.run_id,
        actor="Cutline Demo",
        action="simulated_revision_rechecked",
        details=(
            f"{run.reference_code} re-evaluated with {len(active_guardrails)} active guardrail(s) "
            f"-> {summary['critical_count']} critical, {summary['warning_count']} warning(s)"
        ),
    )
    return run


@app.post("/api/runs/{run_id}/post-erp")
def api_post_to_erp(run_id: str, actor: str = "Dana R. (Ops Lead)"):
    """Step 4 of Loop: Push human-approved shipment payload into Logi-Sys / CargoWise / Fresa."""
    run = store.get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    now_lbl = datetime.now().strftime("%I:%M %p")
    erp_id = f"{run.erp_target.upper().replace('-', '')}-{uuid.uuid4().hex[:6].upper()}"
    run.stage = PipelineStage.POSTED
    run.status = ApprovalStatus.POSTED_TO_ERP
    run.erp_job_id = erp_id
    run.approved_by = actor
    run.cutoff_label = f"Posted · {erp_id}"
    run.timeline.append(
        TimelineEvent(
            time_label=now_lbl,
            actor="ERP Bridge",
            title=f"Posted clean job #{erp_id} to {run.erp_target}",
            detail=f"Signed off by {actor} · Zero fields re-typed",
            tone="good",
        )
    )
    store.save_run(run)
    store.log_audit(
        workspace_id=run.workspace_id,
        run_id=run.run_id,
        actor=actor,
        action="posted_to_erp",
        details=f"Pushed {run.reference_code} -> {run.erp_target} ({erp_id})",
    )
    return run


@app.post("/api/runs/{run_id}/decision")
def api_decide_run(run_id: str, req: ApprovalRequest):
    try:
        return store.update_approval(
            run_id=run_id,
            status=req.status,
            actor=req.actor,
            note=req.note,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/reconcile/json")
def api_reconcile_json(req: JsonReconcileRequest):
    try:
        pack = get_pack(req.pack_id)
        validated = pack.packet_schema.model_validate(req.packet)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    discrepancies, draft_msg = pack.run_rules(validated)
    summary = summarize_discrepancies(discrepancies)
    run = ReconciliationRun(
        run_id=f"run_{uuid.uuid4().hex[:8]}",
        workspace_id=req.workspace_id,
        pack_id=req.pack_id,
        reference_code=getattr(validated, "reference_code", "JOB-API"),
        summary=summary,
        discrepancies=discrepancies,
        extracted_documents=validated.model_dump(),
        draft_amendment_message=draft_msg,
    )
    store.save_run(run)
    return run


@app.post("/api/reconcile/upload")
async def api_reconcile_upload(
    pack_id: str = Form("trade_freight"),
    reference_code: str = Form("JOB-UPLOAD-01"),
    workspace_id: str = Form("ws_default"),
    slot_keys: List[str] = Form(...),
    files: List[UploadFile] = File(...),
):
    try:
        pack = get_pack(pack_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    if len(slot_keys) != len(files):
        raise HTTPException(status_code=400, detail="slot_keys count must match files count.")

    extracted: Dict[str, Any] = {"reference_code": reference_code}
    field_confidences = []
    for slot_key, upload in zip(slot_keys, files):
        if slot_key not in pack.doc_schemas:
            raise HTTPException(status_code=400, detail=f"Invalid slot '{slot_key}'")
        file_bytes = await upload.read()
        try:
            parsed, slot_confs = extract_structured_document(
                file_bytes=file_bytes,
                filename=upload.filename or f"{slot_key}.pdf",
                schema_cls=pack.doc_schemas[slot_key],
                doc_label=slot_key.replace("_", " ").title(),
                doc_key=slot_key,
            )
            extracted[slot_key] = parsed.model_dump()
            field_confidences.extend(slot_confs)
        except RuntimeError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Extraction failed: {exc}") from exc

    validated = pack.packet_schema.model_validate(extracted)
    ws = store.get_workspace(workspace_id)
    active_guardrails = store.list_guardrails(workspace_id)
    if pack_id == "trade_freight":
        discrepancies, draft_msg = run_trade_rules(
            validated,
            enable_lc=ws.modules.optional_lc_checks,
            enable_icegate=ws.modules.icegate_checklist,
            guardrails=active_guardrails,
        )
    else:
        discrepancies, draft_msg = pack.run_rules(validated)
    summary = summarize_discrepancies(discrepancies)
    inv = getattr(validated, "commercial_invoice", None)

    run = ReconciliationRun(
        run_id=f"run_{uuid.uuid4().hex[:8]}",
        workspace_id=workspace_id,
        pack_id=pack_id,
        reference_code=reference_code,
        shipper_name=getattr(inv, "exporter_name", "Uploaded Shipper") if inv else "Uploaded Shipper",
        consignee_name=getattr(inv, "consignee_name", "Uploaded Consignee") if inv else "",
        corridor="LIVE UPLOAD",
        summary=summary,
        discrepancies=discrepancies,
        field_confidences=field_confidences,
        extracted_documents=validated.model_dump(),
        draft_amendment_message=draft_msg,
    )
    store.save_run(run)
    return run


@app.get("/api/audit")
def api_list_audit(workspace_id: str = "ws_default", limit: int = 40):
    return {"logs": store.list_audit_logs(workspace_id=workspace_id, limit=limit)}


# Serve built React app when present (fallback to legacy index.html)
if FRONTEND_DIST.exists() and (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")
    if FRONTEND_DIST.exists():
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.exists() and candidate.is_file():
            return FileResponse(str(candidate))
        index_dist = FRONTEND_DIST / "index.html"
        if index_dist.exists():
            return FileResponse(str(index_dist))
    if FRONTEND_LEGACY.exists():
        return FileResponse(str(FRONTEND_LEGACY))
    return {"message": "SupplyOps AI API is running. Build frontend or visit /docs."}
