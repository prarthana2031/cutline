import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  FileUp,
  Layers,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  BarChart3,
  Check,
  Terminal,
} from 'lucide-react';
import {
  BacktestMetrics,
  GuardrailRule,
  PipelineStage,
  ReconciliationRun,
  WorkspaceConfig,
} from '../types';
import { ThemeToggle } from './ThemeToggle';
import { DocumentViewer } from './DocumentViewer';

interface Props {
  runs: ReconciliationRun[];
  activeRun: ReconciliationRun | null;
  workspace: WorkspaceConfig | null;
  guardrails: GuardrailRule[];
  metrics: BacktestMetrics | null;
  auditLogs: Array<{
    id: number;
    timestamp: string;
    actor: string;
    action: string;
    run_id: string;
    details: string;
  }>;
  geminiConfigured: boolean;
  onSelectRun: (run: ReconciliationRun) => void;
  onBackToLanding: () => void;
  onRefreshAll: () => Promise<void>;
}

type TabView = 'queue' | 'studio' | 'backtest' | 'settings';

export const OpsWorkspace: React.FC<Props> = ({
  runs,
  activeRun,
  workspace,
  guardrails,
  metrics,
  auditLogs,
  geminiConfigured,
  onSelectRun,
  onBackToLanding,
  onRefreshAll,
}) => {
  const [tab, setTab] = useState<TabView>('studio');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [focusedDocKey, setFocusedDocKey] = useState<string>('bill_of_lading');
  const [focusedField, setFocusedField] = useState<string | null>('gross_weight_kg');
  const [guardrailThreshold, setGuardrailThreshold] = useState<string>('');
  const [guardrailInput, setGuardrailInput] = useState<string>('');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [uploadRef, setUploadRef] = useState<string>('JOB-LIVE-2027');
  const [uploadFiles, setUploadFiles] = useState<Record<string, File | null>>({});

  // Editable workspace settings form state
  const [wsName, setWsName] = useState<string>(workspace?.company_name || 'Meridian Freight & CHA Desk');
  const [wsErp, setWsErp] = useState<string>(workspace?.erp_system || 'Logi-Sys');
  const [wsIcegate, setWsIcegate] = useState<boolean>(workspace?.modules.icegate_checklist ?? true);
  const [wsOptionalLc, setWsOptionalLc] = useState<boolean>(workspace?.modules.optional_lc_checks ?? true);

  useEffect(() => {
    if (workspace) {
      setWsName(workspace.company_name);
      setWsErp(workspace.erp_system);
      setWsIcegate(workspace.modules.icegate_checklist);
      setWsOptionalLc(workspace.modules.optional_lc_checks);
    }
  }, [workspace]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  const filteredRuns = useMemo(() => {
    if (stageFilter === 'all') return runs;
    return runs.filter((r) => r.stage === stageFilter);
  }, [runs, stageFilter]);

  const openRunInStudio = (run: ReconciliationRun) => {
    onSelectRun(run);
    const firstErr = run.discrepancies.find((d) => d.severity !== 'pass');
    setFocusedDocKey(firstErr?.target_doc_key || 'commercial_invoice');
    setFocusedField(firstErr?.field || null);
    setTab('studio');
  };

  const handleRunDemoPacket = async () => {
    setBusyAction('demo');
    try {
      const res = await fetch('/api/demo/trade_freight', { method: 'POST' });
      const created = await res.json();
      await onRefreshAll();
      openRunInStudio(created);
      notify(`Ingested new uncorrected packet ${created.reference_code}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendChase = async () => {
    if (!activeRun) return;
    setBusyAction('chase');
    try {
      const res = await fetch(`/api/runs/${activeRun.run_id}/chase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'Email + WhatsApp',
          recipient: `${activeRun.shipper_name} & Carrier Docs Desk`,
          message_body: activeRun.draft_amendment_message,
          actor: 'Dana R. (Ops Lead)',
        }),
      });
      const updated = await res.json();
      await onRefreshAll();
      onSelectRun(updated);
      notify(`Amendment chase dispatched for ${updated.reference_code}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSimulateRevised = async () => {
    if (!activeRun) return;
    setBusyAction('revised');
    try {
      const res = await fetch(`/api/runs/${activeRun.run_id}/simulate-revised`, {
        method: 'POST',
      });
      const updated = await res.json();
      await onRefreshAll();
      onSelectRun(updated);
      setFocusedField(null);
      notify(`Revised Draft BL & Checklist verified 100% CLEAN!`);
    } finally {
      setBusyAction(null);
    }
  };

  const handlePostErp = async () => {
    if (!activeRun) return;
    setBusyAction('erp');
    try {
      const res = await fetch(`/api/runs/${activeRun.run_id}/post-erp`, {
        method: 'POST',
      });
      const updated = await res.json();
      await onRefreshAll();
      onSelectRun(updated);
      notify(`Posted clean job ${updated.erp_job_id} to ${updated.erp_target}!`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleAddGuardrail = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedNum = Number(guardrailThreshold.replace(/[,$\s]/g, ''));
    if ((!parsedNum || parsedNum <= 0) && !guardrailInput.trim()) {
      notify('Enter a positive USD threshold (e.g. 45000) for a shipment value hold.');
      return;
    }
    setBusyAction('guardrail');
    try {
      const res = await fetch('/api/guardrails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule_type: 'max_value_hold',
          threshold_usd: parsedNum > 0 ? parsedNum : null,
          prompt_text: guardrailInput.trim(),
          actor: 'Dana R. (Ops Lead)',
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        notify(err.detail || 'Provide a valid positive USD threshold.');
        return;
      }
      setGuardrailThreshold('');
      setGuardrailInput('');
      await onRefreshAll();
      notify('Value-hold policy active & re-evaluated across open jobs');
    } finally {
      setBusyAction(null);
    }
  };

  const handleLiveUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('pack_id', 'trade_freight');
    formData.append('reference_code', uploadRef.trim() || 'JOB-UPLOAD');
    formData.append('workspace_id', 'ws_default');

    let attachedCount = 0;
    Object.entries(uploadFiles).forEach(([slot, file]) => {
      if (file) {
        formData.append('slot_keys', slot);
        formData.append('files', file);
        attachedCount += 1;
      }
    });

    if (attachedCount < 3) {
      notify('Attach Commercial Invoice, Packing List, and Draft BL PDFs.');
      return;
    }

    setBusyAction('upload');
    try {
      const res = await fetch('/api/reconcile/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        notify(data.detail || 'Upload failed');
        return;
      }
      setShowUploadModal(false);
      await onRefreshAll();
      openRunInStudio(data);
      notify(`Extracted & reconciled ${data.reference_code}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveSettings = async () => {
    if (!workspace) return;
    setBusyAction('settings');
    try {
      await fetch(`/api/workspaces/${workspace.workspace_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...workspace,
          company_name: wsName,
          erp_system: wsErp,
          modules: {
            ...workspace.modules,
            icegate_checklist: wsIcegate,
            optional_lc_checks: wsOptionalLc,
          },
        }),
      });
      await onRefreshAll();
      notify('Desk configuration saved.');
    } finally {
      setBusyAction(null);
    }
  };

  const stageBadge = (stage: PipelineStage) => {
    const map: Record<PipelineStage, string> = {
      collect: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
      verify: 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300',
      chase: 'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300',
      ready: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/80 dark:text-emerald-300',
      posted: 'bg-teal-100 text-teal-900 dark:bg-teal-950/80 dark:text-teal-300',
    };
    const labels: Record<PipelineStage, string> = {
      collect: '1 · Collect',
      verify: '2 · Verify Blockers',
      chase: '3 · Chasing Fix',
      ready: '4 · Ready for ERP',
      posted: 'Posted to ERP',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${map[stage]}`}>
        {labels[stage]}
      </span>
    );
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col lg:flex-row bg-canvas-light dark:bg-canvas-dark text-[#16323F] dark:text-slate-100">
      {/* Slim Left Operational Rail (Plyxl Summit Castings / Tidewater Style) */}
      <aside className="lg:w-60 lg:h-screen lg:overflow-y-auto bg-[#122934] text-slate-200 flex flex-col justify-between p-4 shrink-0 border-b lg:border-b-0 lg:border-r border-white/10">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-2 text-left group"
            >
              <div className="w-7 h-7 rounded-lg btn-tactile-teal flex items-center justify-center text-white font-mono font-bold text-xs">
                SO
              </div>
              <div>
                <div className="font-bold text-sm text-white leading-tight">SupplyOps</div>
                <div className="text-[10.5px] text-slate-400 flex items-center gap-1 group-hover:text-teal-300">
                  <ArrowLeft className="w-2.5 h-2.5" /> Overview site
                </div>
              </div>
            </button>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5 text-xs">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Active CHA Desk
            </div>
            <div className="font-bold text-white truncate mt-0.5">
              {workspace?.company_name || 'Meridian Freight & CHA'}
            </div>
            <div className="text-[11px] font-mono text-teal-300 mt-0.5">
              ERP: {workspace?.erp_system || 'Logi-Sys'} · Connected
            </div>
          </div>

          <nav className="space-y-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('queue')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition ${
                tab === 'queue'
                  ? 'bg-maritime-teal text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="w-4 h-4" /> Cut-off Queue
              </span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-black/25">
                {runs.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('studio')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition ${
                tab === 'studio'
                  ? 'bg-maritime-teal text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" /> Verification Studio
              </span>
              {activeRun && activeRun.summary.critical_count > 0 && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-coral text-white">
                  {activeRun.summary.critical_count}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTab('backtest')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition ${
                tab === 'backtest'
                  ? 'bg-maritime-teal text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> 100-Job Backtest
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition ${
                tab === 'settings'
                  ? 'bg-maritime-teal text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Settings className="w-4 h-4" /> Desk &amp; Modules
              </span>
            </button>
          </nav>

          {/* Quick Job Switcher */}
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1 mb-1.5">
              Today&apos;s Shipments
            </div>
            <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
              {runs.map((r) => {
                const isSelected = activeRun?.run_id === r.run_id && tab === 'studio';
                const dotColor =
                  r.stage === 'posted' || r.stage === 'ready'
                    ? 'bg-emerald-400'
                    : r.stage === 'chase'
                    ? 'bg-amber-400'
                    : 'bg-coral';
                return (
                  <button
                    key={r.run_id}
                    type="button"
                    onClick={() => openRunInStudio(r)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-white/15 text-white font-semibold'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                      <span className="font-mono truncate">{r.reference_code}</span>
                    </span>
                    <span className="text-[10.5px] font-mono text-slate-400 shrink-0">
                      {r.corridor.split('→')[1]?.trim() || ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="w-full rounded-lg bg-white/10 hover:bg-white/15 px-3 py-2 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition"
          >
            <FileUp className="w-3.5 h-3.5" /> Upload PDF Packet
          </button>
          <button
            type="button"
            disabled={busyAction === 'demo'}
            onClick={handleRunDemoPacket}
            className="w-full btn-tactile-teal rounded-lg px-3 py-2 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" /> Simulate New Pre-Alert
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-screen lg:overflow-hidden">
        {/* Workspace Top Bar */}
        <header className="h-14 px-5 border-b border-[#16323F]/10 dark:border-white/10 bg-white/80 dark:bg-canvas-darkCard/80 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-bold text-sm sm:text-base truncate">
              {tab === 'queue' && 'Thursday Cut-Off & Pre-Filing Queue'}
              {tab === 'studio' &&
                (activeRun
                  ? `${activeRun.reference_code} · ${activeRun.shipper_name} → ${activeRun.consignee_name}`
                  : 'Verification Studio')}
              {tab === 'backtest' && '100-Shipment Historical Backtest & Calibration Scorecard'}
              {tab === 'settings' && 'CHA Desk Configuration & ERP Bridge'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-full ${
                geminiConfigured
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {geminiConfigured ? 'Gemini Live OCR: Ready' : 'Demo Engine Active'}
            </span>
            <ThemeToggle />
          </div>
        </header>

        {/* TAB 1: CUT-OFF QUEUE (Plyxl Tidewater Fasteners Table + "Ask for anything" Guardrails) */}
        {tab === 'queue' && (
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
            {/* Constrained Value-Hold Policy Builder (Deterministic USD Threshold) */}
            <form
              onSubmit={handleAddGuardrail}
              className="rounded-xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-3 shadow-sm"
            >
              <div className="inline-flex items-center gap-2 text-xs font-bold text-maritime-teal shrink-0">
                <Sparkles className="w-4 h-4" />
                <span>Add Value-Hold Policy:</span>
              </div>
              <div className="flex items-center gap-1 border-b border-slate-300 dark:border-slate-700 focus-within:border-maritime-teal py-1 shrink-0">
                <span className="text-xs font-mono text-slate-500">USD &gt; $</span>
                <input
                  type="number"
                  min={1}
                  step={500}
                  value={guardrailThreshold}
                  onChange={(e) => setGuardrailThreshold(e.target.value)}
                  placeholder="45000"
                  className="w-24 bg-transparent text-xs sm:text-sm font-mono outline-none"
                />
              </div>
              <input
                type="text"
                value={guardrailInput}
                onChange={(e) => setGuardrailInput(e.target.value)}
                placeholder='Optional note (e.g. "Require senior partner sign-off before ERP post")'
                className="flex-1 min-w-[200px] bg-transparent text-xs sm:text-sm border-b border-slate-300 dark:border-slate-700 focus:border-maritime-teal outline-none py-1"
              />
              <button
                type="submit"
                disabled={busyAction === 'guardrail'}
                className="rounded-lg bg-[#16323F] dark:bg-maritime-teal px-3.5 py-1.5 text-xs font-semibold text-white shrink-0"
              >
                Add Policy
              </button>
            </form>

            {guardrails.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono text-[11px] uppercase text-slate-500">Active policies:</span>
                {guardrails.map((g) => (
                  <span
                    key={g.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-canvas-darkCard border border-slate-200 dark:border-slate-700 px-3 py-1 text-[11.5px]"
                  >
                    <Check className="w-3 h-3 text-maritime-teal" />
                    <span>{g.prompt_text}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Stage Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All Shipments' },
                  { id: 'verify', label: '2 · Verify Blockers' },
                  { id: 'chase', label: '3 · Chasing Fix' },
                  { id: 'ready', label: '4 · Ready for ERP' },
                  { id: 'posted', label: 'Posted' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStageFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      stageFilter === f.id
                        ? 'bg-[#16323F] text-white dark:bg-maritime-teal'
                        : 'bg-white dark:bg-canvas-darkCard border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Accessible Sticky Data Table */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Active shipment cut-off queue"
              className="rounded-xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard overflow-x-auto shadow-sm"
            >
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-canvas-darkSub text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4 text-left sticky left-0 bg-slate-50 dark:bg-canvas-darkSub">
                      Job Ref
                    </th>
                    <th className="py-3 px-4 text-left">Shipper → Consignee</th>
                    <th className="py-3 px-4 text-left">Corridor &amp; Vessel</th>
                    <th className="py-3 px-4 text-left">Port Cut-off</th>
                    <th className="py-3 px-4 text-left">Loop Stage</th>
                    <th className="py-3 px-4 text-right">Risk Caught</th>
                    <th className="py-3 px-4 text-right">Review</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRuns.map((r) => (
                    <tr
                      key={r.run_id}
                      onClick={() => openRunInStudio(r)}
                      className="cursor-pointer hover:bg-canvas-sub/60 dark:hover:bg-canvas-darkSub/60 transition"
                    >
                      <th className="py-3.5 px-4 text-left font-mono font-bold text-[#16323F] dark:text-white whitespace-nowrap sticky left-0 bg-white dark:bg-canvas-darkCard">
                        {r.reference_code}
                      </th>
                      <td className="py-3.5 px-4 min-w-[190px]">
                        <div className="font-semibold">{r.shipper_name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          → {r.consignee_name}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                        <div className="font-semibold">{r.corridor}</div>
                        <div className="text-[11px] text-slate-500">{r.container_awb}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11.5px] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-coral shrink-0" />
                          {r.cutoff_label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{stageBadge(r.stage)}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold whitespace-nowrap">
                        {r.summary.estimated_risk_usd > 0 ? (
                          <span className="text-red-600 dark:text-red-400">
                            ${r.summary.estimated_risk_usd.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400">Clean</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-500 whitespace-nowrap">
                        {r.review_minutes}m
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span className="font-semibold text-maritime-teal hover:underline">
                          Open Studio →
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Port Gate-In Readiness Cards (Plyxl Truck-Fill Progress Pattern) */}
            {metrics && (
              <div className="grid sm:grid-cols-3 gap-4">
                {metrics.port_cutoffs.map((p) => (
                  <div
                    key={p.terminal}
                    className="rounded-xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-4"
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span>{p.terminal}</span>
                      <span className="font-mono text-maritime-teal">{p.ready_pct}% ready</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden my-2">
                      <div
                        className="h-full bg-maritime-teal rounded-full transition-all"
                        style={{ width: `${p.ready_pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <span>Gate-in {p.cutoff}</span>
                      <span>{p.jobs}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SPLIT-SCREEN VERIFICATION & CHASE STUDIO */}
        {tab === 'studio' && activeRun && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Harper-Inspired Ambient Event Timeline Strip */}
            <div className="px-5 py-2 bg-canvas-sub/70 dark:bg-canvas-darkSub/70 border-b border-[#16323F]/10 dark:border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs shrink-0">
              <span className="font-mono text-[10.5px] uppercase tracking-wider font-bold text-slate-500 shrink-0">
                Live Timeline
              </span>
              {activeRun.timeline.map((ev, idx) => (
                <div key={idx} className="flex items-center gap-2 shrink-0">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      ev.tone === 'alert'
                        ? 'bg-red-500'
                        : ev.tone === 'good'
                        ? 'bg-emerald-500'
                        : ev.tone === 'action'
                        ? 'bg-amber-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  <span className="font-mono text-[11px] text-slate-500">{ev.time_label}</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {ev.title}
                  </span>
                  {idx < activeRun.timeline.length - 1 && (
                    <span className="text-slate-400 pl-1">→</span>
                  )}
                </div>
              ))}
            </div>

            {/* Split Studio Grid: Left/Center Action Pane + Right Dark-Chrome Document Viewer */}
            <div className="flex-1 grid lg:grid-cols-12 min-h-0 lg:overflow-hidden">
              {/* Left Operational Pane */}
              <div className="lg:col-span-5 p-4 sm:p-5 lg:h-full overflow-y-auto space-y-4 border-b lg:border-b-0 lg:border-r border-[#16323F]/10 dark:border-white/10">
                {/* Summary Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-canvas-darkCard p-3">
                  <div>
                    <div className="text-[10.5px] font-mono uppercase text-slate-500">
                      Current Stage &amp; Target ERP
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      {stageBadge(activeRun.stage)}
                      <span className="text-xs font-mono text-slate-500">
                        → {activeRun.erp_target}
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-[10.5px] uppercase text-slate-500">Penalty / Scrip Risk</div>
                    <div
                      className={`text-base font-extrabold ${
                        activeRun.summary.estimated_risk_usd > 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      ${activeRun.summary.estimated_risk_usd.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Incoming Email / WhatsApp Thread (Plyxl Summit Castings Pattern) */}
                {activeRun.messages.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-slate-500">
                      1 · Collected Shipper &amp; Carrier Thread
                    </div>
                    {activeRun.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl border p-3 text-xs ${
                          m.role === 'outbound'
                            ? 'border-teal-300 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/30'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-canvas-darkCard'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-bold inline-flex items-center gap-1.5">
                            {m.channel.includes('WhatsApp') ? (
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Mail className="w-3.5 h-3.5 text-maritime-teal" />
                            )}
                            {m.sender}
                          </span>
                          <span className="font-mono text-slate-500">{m.timestamp}</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                          {m.body}
                        </p>
                        {m.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {m.attachments.map((att) => (
                              <span
                                key={att}
                                className="font-mono text-[10.5px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                              >
                                {att}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Native Text vs. Vision Agreement Chips */}
                {activeRun.field_confidences.length > 0 && (
                  <div>
                    <div className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-slate-500 mb-1.5">
                      2 · Native Text vs. Vision Agreement Check
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeRun.field_confidences.map((fc) => (
                        <button
                          key={`${fc.doc_key}-${fc.field_key}`}
                          type="button"
                          onClick={() => {
                            setFocusedDocKey(fc.doc_key);
                            setFocusedField(fc.field_key);
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono text-left transition ${
                            fc.needs_human_glance
                              ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-canvas-darkCard'
                          }`}
                        >
                          <span className="font-bold">{fc.label}:</span> {fc.value}{' '}
                          <span className="opacity-70">
                            ({Math.round(fc.ocr_confidence * 100)}%
                            {fc.needs_human_glance ? ' · Glance' : ''})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Deterministic Rule Findings (Click to jump PDF viewer!) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-slate-500">
                      3 · Deterministic Checks (Click to inspect PDF cell)
                    </span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {activeRun.summary.passed_count}/{activeRun.summary.total_checks} Passed
                    </span>
                  </div>

                  {activeRun.discrepancies.map((d) => {
                    const isActive =
                      focusedDocKey === d.target_doc_key && focusedField === d.field;
                    return (
                      <button
                        key={d.rule_id}
                        type="button"
                        onClick={() => {
                          setFocusedDocKey(d.target_doc_key);
                          setFocusedField(d.field);
                        }}
                        className={`w-full text-left rounded-xl border p-3 text-xs transition ${
                          d.severity === 'critical'
                            ? isActive
                              ? 'border-red-500 bg-red-50 dark:bg-red-950/50 ring-1 ring-red-500'
                              : 'border-red-200 dark:border-red-900/60 bg-white dark:bg-canvas-darkCard hover:border-red-400'
                            : d.severity === 'warning'
                            ? 'border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/30'
                            : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-canvas-darkCard/60 opacity-85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[11px]">
                            {d.severity === 'pass' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <AlertTriangle
                                className={`w-3.5 h-3.5 ${
                                  d.severity === 'critical' ? 'text-red-600' : 'text-amber-500'
                                }`}
                              />
                            )}
                            {d.rule_id} · {d.documents.join(' ↔ ')}
                          </span>
                          {d.estimated_risk_usd > 0 && (
                            <span className="font-mono text-[10.5px] font-bold text-red-600 dark:text-red-400">
                              ${d.estimated_risk_usd.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-slate-900 dark:text-white">{d.title}</div>
                        {d.severity !== 'pass' && (
                          <div className="mt-1.5 font-mono text-[11px] space-y-0.5 text-slate-700 dark:text-slate-300">
                            <div>Expected: {d.expected}</div>
                            <div>Actual: {d.actual}</div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Step 3 & Step 4 Execution Controls: Chase Amendment -> Simulate v2 Reply -> Post to ERP */}
                <div className="rounded-xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-slate-500">
                      4 · Chase Correction &amp; Post to {activeRun.erp_target}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(activeRun.draft_amendment_message);
                        notify('Copied draft message to clipboard');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-maritime-teal hover:underline"
                    >
                      <Copy className="w-3 h-3" /> Copy Draft
                    </button>
                  </div>

                  <pre className="rounded-lg bg-slate-900 text-slate-200 p-3 font-mono text-[11px] whitespace-pre-wrap max-h-40 overflow-y-auto">
                    {activeRun.draft_amendment_message}
                  </pre>

                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Demo controls log simulated chase messages and apply simulated revisions in local SQLite (live SMTP/WhatsApp delivery &amp; v2 PDF diffing are Phase 2).
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeRun.summary.critical_count > 0 && (
                      <>
                        <button
                          type="button"
                          disabled={busyAction === 'chase'}
                          onClick={handleSendChase}
                          className="flex-1 rounded-lg bg-coral hover:bg-[#d95240] px-3 py-2.5 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 transition"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Log Simulated Chase (Demo)</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyAction === 'revised'}
                          onClick={handleSimulateRevised}
                          className="flex-1 rounded-lg border border-maritime-teal text-maritime-teal hover:bg-teal-50 dark:hover:bg-teal-950/40 px-3 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Simulate Revised PDFs (Demo)</span>
                        </button>
                      </>
                    )}

                    {activeRun.summary.critical_count === 0 &&
                      activeRun.stage !== 'posted' && (
                        <button
                          type="button"
                          disabled={busyAction === 'erp'}
                          onClick={handlePostErp}
                          className="w-full btn-tactile-teal rounded-lg px-4 py-2.5 text-xs font-bold text-white inline-flex items-center justify-center gap-2 transition"
                        >
                          <Terminal className="w-4 h-4" />
                          <span>
                            1-Click Approve &amp; Post Clean Job to {activeRun.erp_target}
                          </span>
                        </button>
                      )}

                    {activeRun.stage === 'posted' && (
                      <div className="w-full rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 px-3 py-2 text-xs font-mono text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                        <span>Posted cleanly: {activeRun.erp_job_id}</span>
                        <span>Zero fields re-typed ✓</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Dark-Chrome Document Viewer */}
              <div className="lg:col-span-7 p-3 bg-[#0b1218] min-h-[540px] lg:min-h-0 lg:h-full overflow-hidden">
                <DocumentViewer
                  run={activeRun}
                  focusedDocKey={focusedDocKey}
                  focusedField={focusedField}
                  onSelectDoc={(k) => {
                    setFocusedDocKey(k);
                    setFocusedField(null);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: 100-SHIPMENT BACKTEST & AUDIT TRAIL (Clearly Labelled Simulated Demo Targets) */}
        {tab === 'backtest' && metrics && (
          <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
            {metrics.is_simulated_demo && (
              <div className="rounded-xl border border-amber-400/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-mono uppercase tracking-wider">Simulated Demo Targets:</strong>{' '}
                  {metrics.disclaimer ||
                    'These backtest metrics are illustrative placeholders — not yet measured on a live historical customer dataset.'}
                </div>
              </div>
            )}
            <div className="grid md:grid-cols-2 gap-5">
              {/* Dataset A: 100 Consecutive Uncorrected Drafts */}
              <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-5 space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-maritime-teal font-bold">
                  Dataset A · Unbiased Operational Sample
                </div>
                <h3 className="text-lg font-bold">
                  {metrics.consecutive_backtest.dataset_type}
                </h3>
                <div className="grid grid-cols-3 gap-3 pt-2 font-mono">
                  <div className="rounded-xl bg-canvas-sub dark:bg-canvas-darkSub p-3">
                    <div className="text-xl font-extrabold text-emerald-600">
                      {metrics.consecutive_backtest.false_alarm_rate_per_shipment}
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      False alarms / job (&lt;{metrics.consecutive_backtest.go_no_go_limit} gate)
                    </div>
                  </div>
                  <div className="rounded-xl bg-canvas-sub dark:bg-canvas-darkSub p-3">
                    <div className="text-xl font-extrabold">
                      {metrics.consecutive_backtest.median_review_minutes}m
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      Median clerk review (&lt;5m gate)
                    </div>
                  </div>
                  <div className="rounded-xl bg-canvas-sub dark:bg-canvas-darkSub p-3">
                    <div className="text-xl font-extrabold">
                      {metrics.consecutive_backtest.shipments_needing_human_crop_glance_pct}%
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      Routed to 3s PDF crop glance
                    </div>
                  </div>
                </div>
              </div>

              {/* Dataset B: Separate Known-Failure Stress Set */}
              <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-5 space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-coral font-bold">
                  Dataset B · Separate Known-Failure Stress Set
                </div>
                <h3 className="text-lg font-bold">
                  Historical BL Amendments, SB005 Holds &amp; Short-Shipments
                </h3>
                <div className="grid grid-cols-3 gap-3 pt-2 font-mono">
                  <div className="rounded-xl bg-canvas-sub dark:bg-canvas-darkSub p-3">
                    <div className="text-xl font-extrabold">
                      {metrics.failure_stress_set.errors_caught}/
                      {metrics.failure_stress_set.known_errors_tested}
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      Pre-fix errors caught
                    </div>
                  </div>
                  <div className="rounded-xl bg-canvas-sub dark:bg-canvas-darkSub p-3">
                    <div className="text-xl font-extrabold text-emerald-600">
                      {metrics.failure_stress_set.observed_recall_pct}%
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      Observed sample recall
                    </div>
                  </div>
                  <div className="rounded-xl bg-canvas-sub dark:bg-canvas-darkSub p-3">
                    <div className="text-xl font-extrabold">
                      &gt;{metrics.failure_stress_set.ci_95_lower_bound_pct}%
                    </div>
                    <div className="text-[11px] font-sans text-slate-500">
                      95% CI lower bound
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Statistical note: {metrics.failure_stress_set.note}
                </p>
              </div>
            </div>

            {/* Immutable Audit Log */}
            <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-5">
              <h3 className="text-base font-bold mb-3">Immutable Operations Audit Trail</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[11px] font-mono uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2 pr-4 text-left whitespace-nowrap">UTC Timestamp</th>
                      <th className="py-2 px-4 text-left whitespace-nowrap">Actor</th>
                      <th className="py-2 px-4 text-left whitespace-nowrap">Event</th>
                      <th className="py-2 pl-4 text-left">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11.5px]">
                    {auditLogs.slice(0, 15).map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap">{log.timestamp.slice(0, 19)}</td>
                        <td className="py-2.5 px-4 font-sans font-semibold whitespace-nowrap">{log.actor}</td>
                        <td className="py-2.5 px-4 text-maritime-teal whitespace-nowrap">{log.action}</td>
                        <td className="py-2.5 pl-4 font-sans">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DESK SETTINGS & MODULES */}
        {tab === 'settings' && (
          <div className="p-5 sm:p-6 max-w-2xl space-y-5">
            <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-6 space-y-4">
              <h2 className="text-lg font-bold">Customize Forwarding &amp; CHA Desk</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Desk / Company Name</label>
                <input
                  type="text"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Connected Core ERP (1 Deep Connector First)
                </label>
                <select
                  value={wsErp}
                  onChange={(e) => setWsErp(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-canvas-darkSub px-3 py-2 text-sm"
                >
                  <option value="Logi-Sys">Logi-Sys (Softlink India CHA / Forwarding)</option>
                  <option value="CargoWise">CargoWise One (eAdaptor XML Bridge)</option>
                  <option value="Fresa">Fresa Gold</option>
                  <option value="TallyPrime">TallyPrime XML Voucher Sync</option>
                </select>
              </div>
              <div className="space-y-2 pt-2">
                <label className="flex items-center justify-between text-sm">
                  <span>ICEGATE Shipping Bill Checklist Guard (SB005 + RoDTEP)</span>
                  <input
                    type="checkbox"
                    checked={wsIcegate}
                    onChange={(e) => setWsIcegate(e.target.checked)}
                  />
                </label>
                <label className="flex items-center justify-between text-sm">
                  <span>Optional Bank Letter of Credit (UCP 600) Pre-Checks</span>
                  <input
                    type="checkbox"
                    checked={wsOptionalLc}
                    onChange={(e) => setWsOptionalLc(e.target.checked)}
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={busyAction === 'settings'}
                className="btn-tactile-teal rounded-xl px-5 py-2.5 text-xs font-bold text-white"
              >
                Save Desk Configuration
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live PDF Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleLiveUpload}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-canvas-darkCard border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Upload Real Uncorrected Draft Packet</h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                Close ✕
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Requires <code>GEMINI_API_KEY</code> in <code>backend/.env</code>. Preserves raw document typos for deterministic verification.
            </p>
            <div>
              <label className="block text-xs font-semibold mb-1">Job Reference</label>
              <input
                type="text"
                value={uploadRef}
                onChange={(e) => setUploadRef(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs font-mono"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                { key: 'commercial_invoice', label: 'Commercial Invoice *' },
                { key: 'packing_list', label: 'Packing List *' },
                { key: 'bill_of_lading', label: 'Draft BL / AWB *' },
                { key: 'icegate_checklist', label: 'ICEGATE Checklist (Opt)' },
              ].map((s) => (
                <div
                  key={s.key}
                  className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-2.5"
                >
                  <div className="font-semibold mb-1">{s.label}</div>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) =>
                      setUploadFiles((prev) => ({
                        ...prev,
                        [s.key]: e.target.files?.[0] || null,
                      }))
                    }
                    className="text-[11px] w-full"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyAction === 'upload'}
                className="btn-tactile-teal rounded-lg px-4 py-2 text-xs font-bold text-white"
              >
                {busyAction === 'upload' ? 'Extracting...' : 'Extract & Verify'}
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#16323F] text-white px-4 py-2.5 text-xs font-semibold shadow-2xl border border-white/15">
          {toast}
        </div>
      )}
    </div>
  );
};
