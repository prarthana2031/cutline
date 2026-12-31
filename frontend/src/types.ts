export type Severity = 'critical' | 'warning' | 'pass';
export type PipelineStage = 'collect' | 'verify' | 'chase' | 'ready' | 'posted';
export type ApprovalStatus =
  | 'pending_review'
  | 'amendment_chasing'
  | 'approved'
  | 'posted_to_erp';

export interface TimelineEvent {
  time_label: string;
  actor: string;
  title: string;
  detail: string;
  tone: 'neutral' | 'alert' | 'good' | 'action';
}

export interface ThreadMessage {
  id: string;
  channel: string;
  sender: string;
  role: 'inbound' | 'outbound' | 'system';
  timestamp: string;
  subject: string;
  body: string;
  attachments: string[];
}

export interface FieldConfidence {
  doc_key: string;
  field_key: string;
  label: string;
  value: string;
  ocr_confidence: number;
  dual_pass_agreed: boolean;
  needs_human_glance: boolean;
}

export interface Discrepancy {
  rule_id: string;
  title: string;
  severity: Severity;
  documents: string[];
  target_doc_key: string;
  field: string;
  expected: string;
  actual: string;
  message: string;
  estimated_risk_usd: number;
  suggested_action: string;
}

export interface RunSummary {
  readiness: 'BLOCKED' | 'REVIEW_REQUIRED' | 'READY';
  critical_count: number;
  warning_count: number;
  passed_count: number;
  total_checks: number;
  estimated_risk_usd: number;
}

export interface ReconciliationRun {
  run_id: string;
  workspace_id: string;
  pack_id: string;
  reference_code: string;
  shipper_name: string;
  consignee_name: string;
  corridor: string;
  port_terminal: string;
  cutoff_label: string;
  cutoff_hours_left: number;
  vessel_flight: string;
  container_awb: string;
  erp_target: string;
  review_minutes: number;
  stage: PipelineStage;
  status: ApprovalStatus;
  created_at: string;
  summary: RunSummary;
  discrepancies: Discrepancy[];
  field_confidences: FieldConfidence[];
  extracted_documents: Record<string, any>;
  timeline: TimelineEvent[];
  messages: ThreadMessage[];
  draft_amendment_message: string;
  erp_job_id?: string | null;
  approved_by?: string | null;
}

export interface WorkspaceConfig {
  workspace_id: string;
  company_name: string;
  active_pack_id: string;
  erp_system: string;
  currency: string;
  confidence_cutoff: number;
  modules: {
    doc_reconciliation: boolean;
    human_approval_gate: boolean;
    icegate_checklist: boolean;
    optional_lc_checks: boolean;
    whatsapp_email_intake: boolean;
    erp_sync_bridge: boolean;
  };
}

export interface GuardrailRule {
  id: string;
  prompt_text: string;
  rule_type: string;
  threshold_usd?: number | null;
  active: boolean;
  created_by: string;
}

export interface BacktestMetrics {
  is_simulated_demo?: boolean;
  disclaimer?: string;
  live_queue_count: number;
  live_risk_caught_usd: number;
  median_review_minutes: number;
  target_review_minutes: number;
  consecutive_backtest: {
    sample_size: number;
    dataset_type: string;
    false_alarm_rate_per_shipment: number;
    go_no_go_limit: number;
    median_review_minutes: number;
    shipments_needing_human_crop_glance_pct: number;
  };
  failure_stress_set: {
    known_errors_tested: number;
    errors_caught: number;
    observed_recall_pct: number;
    ci_95_lower_bound_pct: number;
    note: string;
  };
  port_cutoffs: Array<{
    terminal: string;
    cutoff: string;
    ready_pct: number;
    jobs: string;
  }>;
}
