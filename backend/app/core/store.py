from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timezone
from typing import List, Optional

from .models import (
    ApprovalStatus,
    AuditLogEntry,
    GuardrailRule,
    PipelineStage,
    ReconciliationRun,
    WorkspaceConfig,
    WorkspaceModules,
)


class LocalStore:
    """Zero-setup SQLite persistence for workspaces, shipment runs, guardrails, and audit logs."""

    def __init__(self, db_path: Optional[str] = None) -> None:
        self.db_path = db_path or os.getenv("SQLITE_DB_PATH", "supply_ops_v2.db")
        self._init_db()

    def _conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._conn() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS workspaces (
                    workspace_id TEXT PRIMARY KEY,
                    payload_json TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS runs (
                    run_id TEXT PRIMARY KEY,
                    workspace_id TEXT NOT NULL,
                    pack_id TEXT NOT NULL,
                    reference_code TEXT NOT NULL,
                    status TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS guardrails (
                    id TEXT PRIMARY KEY,
                    workspace_id TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS audit_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp TEXT NOT NULL,
                    workspace_id TEXT NOT NULL,
                    run_id TEXT NOT NULL,
                    actor TEXT NOT NULL,
                    action TEXT NOT NULL,
                    details TEXT NOT NULL
                )
                """
            )

            existing = conn.execute(
                "SELECT workspace_id FROM workspaces WHERE workspace_id = ?",
                ("ws_default",),
            ).fetchone()
            if not existing:
                default_ws = WorkspaceConfig(
                    workspace_id="ws_default",
                    company_name="Meridian Freight & CHA Desk",
                    active_pack_id="trade_freight",
                    erp_system="Logi-Sys",
                    currency="USD",
                    modules=WorkspaceModules(),
                )
                conn.execute(
                    "INSERT INTO workspaces (workspace_id, payload_json) VALUES (?, ?)",
                    (default_ws.workspace_id, default_ws.model_dump_json()),
                )

                default_gr = GuardrailRule(
                    id="gr_01",
                    prompt_text="Hold shipments above $60,000 for senior partner sign-off before ERP posting.",
                    rule_type="max_value_hold",
                    threshold_usd=60000.0,
                    active=True,
                    created_by="Dana R. (Ops Director)",
                )
                conn.execute(
                    "INSERT INTO guardrails (id, workspace_id, payload_json) VALUES (?, ?, ?)",
                    (default_gr.id, "ws_default", default_gr.model_dump_json()),
                )

    def ensure_seeded_runs(self, seed_fn) -> None:
        valid_runs = self.list_runs()
        if not valid_runs:
            with self._conn() as conn:
                conn.execute("DELETE FROM runs")
            for run in seed_fn():
                self.save_run(run)
                self.log_audit(
                    workspace_id=run.workspace_id,
                    run_id=run.run_id,
                    actor="SupplyOps AI",
                    action="packet_verified",
                    details=f"{run.reference_code} ({run.corridor}) -> {run.summary['readiness']} (${run.summary['estimated_risk_usd']} risk)",
                )

    def get_workspace(self, workspace_id: str = "ws_default") -> WorkspaceConfig:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT payload_json FROM workspaces WHERE workspace_id = ?",
                (workspace_id,),
            ).fetchone()
            if not row:
                raise KeyError(f"Workspace '{workspace_id}' not found")
            return WorkspaceConfig.model_validate_json(row["payload_json"])

    def save_workspace(self, config: WorkspaceConfig) -> WorkspaceConfig:
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO workspaces (workspace_id, payload_json)
                VALUES (?, ?)
                ON CONFLICT(workspace_id) DO UPDATE SET payload_json = excluded.payload_json
                """,
                (config.workspace_id, config.model_dump_json()),
            )
        return config

    def list_guardrails(self, workspace_id: str = "ws_default") -> List[GuardrailRule]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT payload_json FROM guardrails WHERE workspace_id = ?",
                (workspace_id,),
            ).fetchall()
            return [GuardrailRule.model_validate_json(r["payload_json"]) for r in rows]

    def save_guardrail(self, rule: GuardrailRule, workspace_id: str = "ws_default") -> GuardrailRule:
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO guardrails (id, workspace_id, payload_json)
                VALUES (?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET payload_json = excluded.payload_json
                """,
                (rule.id, workspace_id, rule.model_dump_json()),
            )
        return rule

    def save_run(self, run: ReconciliationRun) -> ReconciliationRun:
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO runs (run_id, workspace_id, pack_id, reference_code, status, created_at, payload_json)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(run_id) DO UPDATE SET
                    status = excluded.status,
                    payload_json = excluded.payload_json
                """,
                (
                    run.run_id,
                    run.workspace_id,
                    run.pack_id,
                    run.reference_code,
                    run.status.value,
                    run.created_at,
                    run.model_dump_json(),
                ),
            )
        return run

    def get_run(self, run_id: str) -> Optional[ReconciliationRun]:
        with self._conn() as conn:
            row = conn.execute(
                "SELECT payload_json FROM runs WHERE run_id = ?", (run_id,)
            ).fetchone()
            if not row:
                return None
            return ReconciliationRun.model_validate_json(row["payload_json"])

    def list_runs(self, workspace_id: str = "ws_default", limit: int = 40) -> List[ReconciliationRun]:
        with self._conn() as conn:
            rows = conn.execute(
                """
                SELECT payload_json FROM runs
                WHERE workspace_id = ?
                ORDER BY rowid ASC
                LIMIT ?
                """,
                (workspace_id, limit),
            ).fetchall()
            parsed: List[ReconciliationRun] = []
            for r in rows:
                try:
                    parsed.append(ReconciliationRun.model_validate_json(r["payload_json"]))
                except Exception:
                    continue
            return parsed

    def update_approval(
        self,
        run_id: str,
        status: ApprovalStatus,
        actor: str,
        note: str = "",
    ) -> ReconciliationRun:
        run = self.get_run(run_id)
        if not run:
            raise KeyError(f"Run '{run_id}' not found")
        run.status = status
        if status == ApprovalStatus.APPROVED:
            run.stage = PipelineStage.READY
        elif status == ApprovalStatus.AMENDMENT_CHASING:
            run.stage = PipelineStage.CHASE
        elif status == ApprovalStatus.POSTED_TO_ERP:
            run.stage = PipelineStage.POSTED
        run.approved_by = actor
        run.approval_note = note
        self.save_run(run)
        self.log_audit(
            workspace_id=run.workspace_id,
            run_id=run.run_id,
            actor=actor,
            action=status.value,
            details=note or f"Updated {run.reference_code} -> {status.value}",
        )
        return run

    def log_audit(
        self,
        workspace_id: str,
        run_id: str,
        actor: str,
        action: str,
        details: str,
    ) -> AuditLogEntry:
        ts = datetime.now(timezone.utc).isoformat()
        with self._conn() as conn:
            cur = conn.execute(
                """
                INSERT INTO audit_logs (timestamp, workspace_id, run_id, actor, action, details)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (ts, workspace_id, run_id, actor, action, details),
            )
            entry_id = cur.lastrowid
        return AuditLogEntry(
            id=entry_id,
            timestamp=ts,
            workspace_id=workspace_id,
            run_id=run_id,
            actor=actor,
            action=action,
            details=details,
        )

    def list_audit_logs(
        self, workspace_id: str = "ws_default", limit: int = 40
    ) -> List[AuditLogEntry]:
        with self._conn() as conn:
            rows = conn.execute(
                """
                SELECT * FROM audit_logs
                WHERE workspace_id = ?
                ORDER BY id DESC
                LIMIT ?
                """,
                (workspace_id, limit),
            ).fetchall()
            return [
                AuditLogEntry(
                    id=r["id"],
                    timestamp=r["timestamp"],
                    workspace_id=r["workspace_id"],
                    run_id=r["run_id"],
                    actor=r["actor"],
                    action=r["action"],
                    details=r["details"],
                )
                for r in rows
            ]
