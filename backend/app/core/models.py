from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class Severity(str, Enum):
    CRITICAL = "critical"   # Blocks customs / carrier cutoff
    WARNING = "warning"     # Needs human glance (<5 min review)
    PASS = "pass"           # Deterministically verified


class PipelineStage(str, Enum):
    COLLECT = "collect"
    VERIFY = "verify"
    CHASE = "chase"
    READY = "ready"
    POSTED = "posted"


class ApprovalStatus(str, Enum):
    PENDING_REVIEW = "pending_review"
    AMENDMENT_CHASING = "amendment_chasing"
    APPROVED = "approved"
    POSTED_TO_ERP = "posted_to_erp"


class TimelineEvent(BaseModel):
    time_label: str
    actor: str  # "Shipper", "Carrier", "SupplyOps AI", "Ops Manager", "ERP Bridge"
    title: str
    detail: str = ""
    tone: str = "neutral"  # "neutral" | "alert" | "good" | "action"


class ThreadMessage(BaseModel):
    id: str
    channel: str  # "Email" | "WhatsApp"
    sender: str
    role: str     # "inbound" | "outbound" | "system"
    timestamp: str
    subject: str = ""
    body: str
    attachments: List[str] = Field(default_factory=list)


class FieldConfidence(BaseModel):
    doc_key: str
    field_key: str
    label: str
    value: str
    ocr_confidence: float
    dual_pass_agreed: bool
    needs_human_glance: bool = False


class Discrepancy(BaseModel):
    rule_id: str
    title: str
    severity: Severity
    documents: List[str]
    target_doc_key: str = "bill_of_lading"
    field: str
    expected: str
    actual: str
    message: str
    estimated_risk_usd: float = 0.0
    suggested_action: str = ""


class GuardrailRule(BaseModel):
    id: str
    prompt_text: str
    rule_type: str  # "max_value_hold" | "require_rodtep" | "port_hold" | "custom"
    threshold_usd: Optional[float] = None
    active: bool = True
    created_by: str = "Dana R. (Ops Lead)"


class ReconciliationRun(BaseModel):
    run_id: str
    workspace_id: str
    pack_id: str = "trade_freight"
    reference_code: str
    shipper_name: str = ""
    consignee_name: str = ""
    corridor: str = ""
    port_terminal: str = "Nhava Sheva (INNSA)"
    cutoff_label: str = "Today, 17:00 IST"
    cutoff_hours_left: float = 5.5
    vessel_flight: str = ""
    container_awb: str = ""
    erp_target: str = "Logi-Sys"
    review_minutes: float = 3.4
    stage: PipelineStage = PipelineStage.VERIFY
    status: ApprovalStatus = ApprovalStatus.PENDING_REVIEW
    created_at: str = Field(
        default_factory=lambda: datetime.now(timezone.utc).isoformat()
    )
    summary: Dict[str, Any]
    discrepancies: List[Discrepancy]
    field_confidences: List[FieldConfidence] = Field(default_factory=list)
    extracted_documents: Dict[str, Any]
    timeline: List[TimelineEvent] = Field(default_factory=list)
    messages: List[ThreadMessage] = Field(default_factory=list)
    draft_amendment_message: str = ""
    erp_job_id: Optional[str] = None
    approved_by: Optional[str] = None
    approval_note: Optional[str] = None


class WorkspaceModules(BaseModel):
    doc_reconciliation: bool = True
    human_approval_gate: bool = True
    icegate_checklist: bool = True
    optional_lc_checks: bool = True
    whatsapp_email_intake: bool = True
    erp_sync_bridge: bool = True


class WorkspaceConfig(BaseModel):
    workspace_id: str
    company_name: str
    active_pack_id: str = "trade_freight"
    erp_system: str = "Logi-Sys"
    currency: str = "USD"
    confidence_cutoff: float = 0.94
    modules: WorkspaceModules = Field(default_factory=WorkspaceModules)


class AuditLogEntry(BaseModel):
    id: Optional[int] = None
    timestamp: str
    workspace_id: str
    run_id: str
    actor: str
    action: str
    details: str
