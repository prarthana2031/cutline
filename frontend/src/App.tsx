import React, { useCallback, useEffect, useState } from 'react';
import {
  BacktestMetrics,
  GuardrailRule,
  ReconciliationRun,
  WorkspaceConfig,
} from './types';
import { LandingShowcase } from './components/LandingShowcase';
import { OpsWorkspace } from './components/OpsWorkspace';

export const App: React.FC = () => {
  const [route, setRoute] = useState<'landing' | 'app'>(() =>
    window.location.hash === '#/app' ? 'app' : 'landing'
  );
  const [runs, setRuns] = useState<ReconciliationRun[]>([]);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceConfig | null>(null);
  const [guardrails, setGuardrails] = useState<GuardrailRule[]>([]);
  const [metrics, setMetrics] = useState<BacktestMetrics | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);

  const loadAll = useCallback(async () => {
    try {
      const [healthRes, runsRes, wsRes, grRes, metRes, audRes] = await Promise.all([
        fetch('/api/health').then((r) => r.json()),
        fetch('/api/runs?workspace_id=ws_default').then((r) => r.json()),
        fetch('/api/workspaces/ws_default').then((r) => r.json()),
        fetch('/api/guardrails?workspace_id=ws_default').then((r) => r.json()),
        fetch('/api/metrics/backtest?workspace_id=ws_default').then((r) => r.json()),
        fetch('/api/audit?workspace_id=ws_default').then((r) => r.json()),
      ]);
      setGeminiConfigured(Boolean(healthRes.gemini_configured));
      setRuns(runsRes.runs || []);
      setWorkspace(wsRes);
      setGuardrails(grRes.guardrails || []);
      setMetrics(metRes);
      setAuditLogs(audRes.logs || []);
      setActiveRunId((prev) => prev || runsRes.runs?.[0]?.run_id || null);
    } catch (err) {
      console.error('Failed loading SupplyOps API:', err);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const onHash = () => setRoute(window.location.hash === '#/app' ? 'app' : 'landing');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [loadAll]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  const navigate = (next: 'landing' | 'app') => {
    window.location.hash = next === 'app' ? '#/app' : '#/';
    setRoute(next);
    window.scrollTo(0, 0);
  };

  const activeRun =
    runs.find((r) => r.run_id === activeRunId) || runs[0] || null;

  if (route === 'app') {
    return (
      <OpsWorkspace
        runs={runs}
        activeRun={activeRun}
        workspace={workspace}
        guardrails={guardrails}
        metrics={metrics}
        auditLogs={auditLogs}
        geminiConfigured={geminiConfigured}
        onSelectRun={(r) => setActiveRunId(r.run_id)}
        onBackToLanding={() => navigate('landing')}
        onRefreshAll={loadAll}
      />
    );
  }

  return (
    <LandingShowcase
      heroRun={runs[0] || null}
      onEnterApp={() => navigate('app')}
    />
  );
};

export default App;
