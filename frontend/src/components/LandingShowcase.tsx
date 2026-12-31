import React, { useState } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Mail,
  MessageSquare,
  FileCheck,
  Clock,
  ShieldCheck,
  Anchor,
  Plane,
  Truck,
  Container,
  FileSpreadsheet,
  Building2,
} from 'lucide-react';
import { ReconciliationRun } from '../types';
import { ThemeToggle } from './ThemeToggle';
import { DocumentViewer } from './DocumentViewer';

interface Props {
  heroRun: ReconciliationRun | null;
  onEnterApp: () => void;
}

export const LandingShowcase: React.FC<Props> = ({ heroRun, onEnterApp }) => {
  const [swimlaneMode, setSwimlaneMode] = useState<'today' | 'supplyops'>('today');
  const [heroDocKey, setHeroDocKey] = useState<string>('bill_of_lading');
  const [heroField, setHeroField] = useState<string | null>('gross_weight_kg');

  const heroErrors = (heroRun?.discrepancies || []).filter((d) => d.severity !== 'pass');

  return (
    <div className="min-h-screen bg-canvas-light dark:bg-canvas-dark text-[#16323F] dark:text-slate-100 transition-colors">
      {/* Top Editorial Nav (Harper + Plyxl minimalism) */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-canvas-light/90 dark:bg-canvas-dark/90 border-b border-[#16323F]/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg btn-tactile-teal flex items-center justify-center text-white font-mono font-bold text-xs">
              SO
            </div>
            <span className="font-extrabold tracking-tight text-lg text-[#16323F] dark:text-white">
              SupplyOps
            </span>
            <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#16323F]/[0.08] dark:bg-white/10 text-[#16323F]/75 dark:text-slate-300">
              Forwarder &amp; CHA Desk
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#16323F]/75 dark:text-slate-300 shrink-0">
            <a href="#before-after" className="whitespace-nowrap hover:text-[#16323F] dark:hover:text-white">
              Before &amp; after
            </a>
            <a href="#workflow-map" className="whitespace-nowrap hover:text-[#16323F] dark:hover:text-white">
              Workflow map
            </a>
            <a href="#how-it-works" className="whitespace-nowrap hover:text-[#16323F] dark:hover:text-white">
              How it works
            </a>
            <a href="#corridors" className="whitespace-nowrap hover:text-[#16323F] dark:hover:text-white">
              Trade corridors
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            {/* Harper Signature Split-Pill CTA */}
            <button
              type="button"
              onClick={onEnterApp}
              className="group inline-flex items-center gap-1 focus:outline-none shrink-0"
            >
              <span className="rounded-full bg-[#16323F] dark:bg-maritime-teal px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap group-hover:opacity-95 transition">
                Open Live Ops Desk
              </span>
              <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#16323F] dark:bg-maritime-teal flex items-center justify-center text-white shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION: Harper Editorial Typography + Plyxl Interactive Split-Screen Preview */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-14 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard px-3.5 py-1 text-xs font-medium text-[#16323F]/80 dark:text-slate-300">
              <span className="w-2 h-2 rounded-full bg-maritime-teal animate-pulse" />
              <span>Built for Freight Forwarders &amp; CHAs (100+ shipments/mo)</span>
            </div>

            <h1 className="font-serif text-5xl sm:text-6xl leading-[1.03] tracking-tight text-[#16323F] dark:text-white">
              You approve the exception,{' '}
              <span className="italic harper-highlight">we clear the rest.</span>
            </h1>

            <p className="text-base sm:text-[17px] leading-relaxed text-[#16323F]/75 dark:text-slate-300">
              SupplyOps collects shipper PDFs from email and WhatsApp, catches Draft BL weight transpositions and ICEGATE{' '}
              <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#16323F]/[0.08] dark:bg-white/10">
                SB005
              </code>{' '}
              errors before cutoff, chases the amendment, and posts clean jobs straight into{' '}
              <strong className="font-semibold text-[#16323F] dark:text-white">
                Logi-Sys, CargoWise, or Fresa
              </strong>
              .
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onEnterApp}
                className="btn-tactile-teal rounded-xl px-5 py-3 text-sm font-semibold text-white inline-flex items-center gap-2 transition"
              >
                <span>Try Live Verification Desk</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#workflow-map"
                className="rounded-xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard px-4 py-3 text-sm font-semibold text-[#16323F] dark:text-slate-200 hover:bg-canvas-sub dark:hover:bg-canvas-darkSub transition"
              >
                See what changes →
              </a>
            </div>

            {/* Illustrative Demo Targets Strip (Clearly Labelled as Simulated) */}
            <div className="pt-3 border-t border-[#16323F]/10 dark:border-white/10">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Illustrative Pilot Targets (Simulated Demo Data)
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <div className="font-mono text-lg font-bold text-[#16323F] dark:text-white">
                    &lt;5 min
                  </div>
                  <div className="text-[#16323F]/65 dark:text-slate-400">
                    Target clerk review
                  </div>
                </div>
                <div>
                  <div className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    &lt;0.25 / job
                  </div>
                  <div className="text-[#16323F]/65 dark:text-slate-400">
                    Target false-alarm gate
                  </div>
                </div>
                <div>
                  <div className="font-mono text-lg font-bold text-coral">
                    $4,762
                  </div>
                  <div className="text-[#16323F]/65 dark:text-slate-400">
                    Caught on demo job
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive Split-Screen Product Preview (Plyxl Summit Castings Pattern) */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard shadow-2xl overflow-hidden">
              {/* Window Top Bar */}
              <div className="px-4 py-2.5 bg-[#16323F] text-white flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-coral shrink-0" />
                  <span className="font-mono font-semibold whitespace-nowrap shrink-0">
                    {heroRun?.reference_code || 'JOB-NSA-0842'}
                  </span>
                  <span className="text-slate-300 hidden sm:inline truncate">
                    · Kaveri Cotton Mills → Nordic Apparel (INNSA → DEHAM)
                  </span>
                </div>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-coral/20 text-coral-soft border border-coral/40 whitespace-nowrap shrink-0">
                  Cut-off 17:00 IST · 3 Blockers
                </span>
              </div>

              {heroRun ? (
                <div className="grid md:grid-cols-12 min-h-[430px]">
                  {/* Left Pane: Incoming Email + Clickable Discrepancies */}
                  <div className="md:col-span-5 p-4 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between bg-[#fcfbf9] dark:bg-canvas-darkCard">
                    <div className="space-y-3">
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-canvas-darkSub p-2.5 text-xs">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                            <Mail className="w-3 h-3 text-maritime-teal" />
                            exportdocs@kaverimills.in
                          </span>
                          <span className="font-mono">09:41 AM</span>
                        </div>
                        <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug">
                          Attached Invoice, PKL, Maersk Draft BL &amp; CHA Checklist. File SB before 5 PM cutoff.
                        </p>
                      </div>

                      <div className="text-[10.5px] font-mono uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 pt-1">
                        Click an error to inspect PDF cell:
                      </div>

                      <div className="space-y-2">
                        {heroErrors.slice(0, 3).map((err) => {
                          const selected =
                            heroDocKey === err.target_doc_key && heroField === err.field;
                          return (
                            <button
                              key={err.rule_id}
                              type="button"
                              onClick={() => {
                                setHeroDocKey(err.target_doc_key);
                                setHeroField(err.field);
                              }}
                              className={`w-full text-left rounded-lg border p-2.5 transition-all text-xs ${
                                selected
                                  ? 'border-red-500 bg-red-50/90 dark:bg-red-950/40 ring-1 ring-red-500'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-canvas-darkSub hover:border-slate-400'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-0.5">
                                <span className="font-mono text-[10.5px] font-bold text-red-600 dark:text-red-400">
                                  {err.rule_id}
                                </span>
                                <span className="font-mono text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                                  ${err.estimated_risk_usd.toLocaleString()} risk
                                </span>
                              </div>
                              <div className="font-semibold text-slate-900 dark:text-white leading-snug">
                                {err.title}
                              </div>
                              <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                                {err.actual}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onEnterApp}
                      className="mt-4 w-full rounded-lg bg-[#16323F] dark:bg-maritime-teal py-2.5 px-3 text-xs font-semibold text-white hover:opacity-95 transition flex items-center justify-center gap-1.5"
                    >
                      <span>Chase Amendment &amp; Post in Full Desk</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Right Pane: Live Dark-Chrome Document Viewer */}
                  <div className="md:col-span-7 p-2 bg-[#0b1218] min-h-[380px]">
                    <DocumentViewer
                      run={heroRun}
                      focusedDocKey={heroDocKey}
                      focusedField={heroField}
                      onSelectDoc={(k) => {
                        setHeroDocKey(k);
                        setHeroField(null);
                      }}
                      compact
                    />
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center text-sm text-slate-500">
                  Loading live verification preview...
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE & AFTER SECTION (Plyxl Screenshot 4 Pattern) */}
      <section
        id="before-after"
        className="py-16 sm:py-20 bg-canvas-sub/75 dark:bg-canvas-darkSub/60 border-y border-[#16323F]/10 dark:border-white/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-serif text-4xl sm:text-5xl tracking-tight text-[#16323F] dark:text-white mb-3">
              Every forwarder bought an ERP.{' '}
              <span className="italic">Clerks still live in Excel and WhatsApp.</span>
            </h2>
            <p className="text-sm sm:text-base text-[#16323F]/75 dark:text-slate-300">
              We don&apos;t ask your team to rip out Logi-Sys, CargoWise, or Fresa. SupplyOps sits above them—catching pre-filing errors and feeding clean jobs straight in.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 items-stretch">
            {/* BEFORE: Retro Legacy ERP + #REF! Excel */}
            <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-6 flex flex-col justify-between">
              <div className="mb-5">
                <span className="text-xs font-mono uppercase tracking-widest font-bold text-red-600 dark:text-red-400">
                  Before
                </span>
                <h3 className="text-xl font-bold mt-1">
                  4 PDFs in email, a CHA checklist on WhatsApp, and manual re-keying under cutoff stress.
                </h3>
              </div>

              {/* Deliberate Retro Windows Legacy ERP + Overlapping Broken Excel */}
              <div className="relative rounded-lg border-2 border-[#9ca3af] bg-[#d4d0c8] text-slate-900 p-3 font-mono text-[11px] shadow-inner">
                <div className="bg-[#0a246a] text-white px-2.5 py-1 font-bold text-[11px] flex justify-between items-center mb-2.5">
                  <span>CHA-ERP 9.2 — Shipping Bill Manual Entry [INNSA1]</span>
                  <span>[X]</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10.5px] mb-3">
                  <div className="bg-white border border-slate-500 px-2 py-1">
                    INV NO: <span className="text-red-700 font-bold">KCM-26-27-0842</span>
                  </div>
                  <div className="bg-white border border-slate-500 px-2 py-1">
                    RODTEP: <span className="text-red-700 font-bold">RODTEPN (DEFAULT)</span>
                  </div>
                  <div className="bg-white border border-slate-500 px-2 py-1">
                    GROSS WT: 12040.00 KGS
                  </div>
                  <div className="bg-white border border-slate-500 px-2 py-1">
                    STATUS: ERR_SB005_GSTR_MISMATCH
                  </div>
                </div>

                {/* Overlapping Excel Tracker */}
                <div className="ml-6 sm:ml-14 rounded border border-emerald-800 bg-white shadow-lg overflow-hidden">
                  <div className="bg-emerald-800 text-white px-2.5 py-1 text-[10px] font-bold flex justify-between">
                    <span>Thursday_JNPT_Cutoffs_FINAL_v7.xlsx</span>
                    <span>4 typed twice</span>
                  </div>
                  <table className="w-full text-[10px] border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="border border-slate-300 px-1.5 py-1 text-left">Job</th>
                        <th className="border border-slate-300 px-1.5 py-1 text-left">BL Wt</th>
                        <th className="border border-slate-300 px-1.5 py-1 text-left">PKL Wt</th>
                        <th className="border border-slate-300 px-1.5 py-1 text-left">Check</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-300 px-1.5 py-1">NSA-0842</td>
                        <td className="border border-slate-300 px-1.5 py-1">12,040</td>
                        <td className="border border-slate-300 px-1.5 py-1">12,400</td>
                        <td className="border border-slate-300 px-1.5 py-1 bg-red-100 text-red-800 font-bold">
                          #VALUE!
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-300 px-1.5 py-1">MUN-1109</td>
                        <td className="border border-slate-300 px-1.5 py-1">46 PLT</td>
                        <td className="border border-slate-300 px-1.5 py-1">48 PLT</td>
                        <td className="border border-slate-300 px-1.5 py-1 bg-amber-100 text-amber-900 font-bold">
                          HOLD?
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* AFTER: Crisp Tailored Cut-Off Desk (Plyxl Tidewater Fasteners Pattern) */}
            <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-6 flex flex-col justify-between">
              <div className="mb-5">
                <span className="text-xs font-mono uppercase tracking-widest font-bold text-maritime-teal">
                  After — With SupplyOps
                </span>
                <h3 className="text-xl font-bold mt-1">
                  Your own forwarding desk. Every mismatch flagged with cropped proof, ready to post in one click.
                </h3>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-lg bg-white dark:bg-canvas-darkSub">
                <div className="bg-[#16323F] text-white px-3.5 py-2 flex items-center justify-between text-xs">
                  <span className="font-bold">Meridian CHA Desk · Thursday Cut-offs</span>
                  <span className="font-mono text-[11px] text-teal-300">Logi-Sys Bridge: Connected</span>
                </div>
                <div className="p-3">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-[10.5px] uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                        <th className="py-1.5 text-left">Job</th>
                        <th className="py-1.5 text-left">Route</th>
                        <th className="py-1.5 text-left">Gate-In</th>
                        <th className="py-1.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11.5px]">
                      <tr>
                        <td className="py-2 font-bold">JOB-NSA-0842</td>
                        <td className="py-2">INNSA → DEHAM</td>
                        <td className="py-2">17:00 IST</td>
                        <td className="py-2 text-right">
                          <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 text-[10px] font-bold">
                            3 Caught ($4.6k)
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 font-bold">JOB-MUN-1109</td>
                        <td className="py-2">INMUN → NLRTM</td>
                        <td className="py-2">20:00 IST</td>
                        <td className="py-2 text-right">
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                            Chasing BL
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 font-bold">JOB-BLR-0518</td>
                        <td className="py-2">INBLR → DEFRA</td>
                        <td className="py-2">22:30 IST</td>
                        <td className="py-2 text-right">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                            Ready → ERP
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Port Cutoff Progress Strip */}
                  <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2">
                      <div className="flex justify-between font-semibold">
                        <span>JNPT</span>
                        <span className="font-mono">78%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-maritime-teal rounded-full" style={{ width: '78%' }} />
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2">
                      <div className="flex justify-between font-semibold">
                        <span>Mundra</span>
                        <span className="font-mono">83%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-maritime-teal rounded-full" style={{ width: '83%' }} />
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2">
                      <div className="flex justify-between font-semibold">
                        <span>BLR Air</span>
                        <span className="font-mono">92%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full" style={{ width: '92%' }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE SWIMLANE WORKFLOW MAP (Plyxl Screenshots 1 & 3 Pattern) */}
      <section id="workflow-map" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-3xl mb-8">
          <h2 className="font-serif text-4xl sm:text-5xl tracking-tight mb-3">
            SupplyOps maps your pre-filing loop,{' '}
            <span className="italic">then removes the re-typing.</span>
          </h2>
          <p className="text-sm sm:text-base text-[#16323F]/75 dark:text-slate-300">
            Toggle between a typical 180-shipment/month CHA desk today versus running with SupplyOps AI above your existing ERP.
          </p>
        </div>

        <div className="rounded-2xl border border-[#16323F]/15 dark:border-white/15 bg-white dark:bg-canvas-darkCard p-5 sm:p-7 shadow-lg">
          {/* Segmented Toggle + Live Headline Metrics */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="inline-flex rounded-xl bg-canvas-sub dark:bg-canvas-darkSub p-1 border border-[#16323F]/10 dark:border-white/10">
              <button
                type="button"
                onClick={() => setSwimlaneMode('today')}
                className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                  swimlaneMode === 'today'
                    ? 'bg-white dark:bg-canvas-darkCard text-[#16323F] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                How it runs today
              </button>
              <button
                type="button"
                onClick={() => setSwimlaneMode('supplyops')}
                className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                  swimlaneMode === 'supplyops'
                    ? 'bg-white dark:bg-canvas-darkCard text-[#16323F] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                With SupplyOps AI
              </button>
            </div>

            {swimlaneMode === 'today' ? (
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-mono">
                <span className="inline-block w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-slate-500 dark:text-slate-400">Export job, pre-alert to SB</span>
                <span>·</span>
                <strong className="text-slate-900 dark:text-white">44 mins / job</strong>
                <span>·</span>
                <span className="text-slate-600 dark:text-slate-300">14 manual steps</span>
                <span>·</span>
                <strong className="text-red-600 dark:text-red-400">4 typed in twice</strong>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-mono">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-slate-500 dark:text-slate-400">Export job, pre-alert to SB</span>
                <span>·</span>
                <strong className="text-slate-900 dark:text-white">3.4 mins / job</strong>
                <span>·</span>
                <span className="text-slate-600 dark:text-slate-300">3 clicks for people</span>
                <span>·</span>
                <strong className="text-emerald-700 dark:text-emerald-400">Nothing typed twice</strong>
              </div>
            )}
          </div>

          {/* Swimlane Grid */}
          {swimlaneMode === 'today' ? (
            <div className="space-y-3 text-xs">
              {[
                {
                  lane: 'Tools',
                  nodes: [
                    { text: 'Shared ops email', bad: false },
                    { text: 'WhatsApp groups', bad: false },
                    { text: 'Cutoff_Tracker_v7.xlsx', bad: false },
                    { text: 'Logi-Sys / CargoWise', bad: false },
                    { text: 'ICEGATE Portal', bad: false },
                  ],
                },
                {
                  lane: 'Doc Clerk',
                  nodes: [
                    { text: 'Download 4 PDFs by hand', bad: false },
                    { text: 'Copy into Excel tracker', bad: true, badge: 'Typed 1x' },
                    { text: 'Eyeball weights & HS codes', bad: false },
                    { text: 'Miss hyphen typo (KCM-26)', bad: true, badge: 'SB005 Risk' },
                  ],
                },
                {
                  lane: 'Carrier / Shipper',
                  nodes: [
                    { text: 'Draft BL arrives late', bad: false },
                    { text: '12,040 vs 12,400 kg missed', bad: true, badge: '$175 BL Fee' },
                    { text: '2 days email ping-pong', bad: true, badge: '+48 hrs' },
                  ],
                },
                {
                  lane: 'Customs & ERP',
                  nodes: [
                    { text: 'Re-type line items into ERP', bad: true, badge: 'Typed 2x' },
                    { text: 'RoDTEP left as RODTEPN', bad: true, badge: '$1,577 lost' },
                    { text: 'IGST scroll stuck at port', bad: true },
                  ],
                },
              ].map((row, idx) => (
                <div
                  key={row.lane}
                  className={`grid grid-cols-12 items-center gap-3 p-3 rounded-xl ${
                    idx % 2 === 1 ? 'bg-slate-50/90 dark:bg-canvas-darkSub/50' : ''
                  }`}
                >
                  <div className="col-span-12 sm:col-span-2 font-semibold text-slate-500 dark:text-slate-400">
                    {row.lane}
                  </div>
                  <div className="col-span-12 sm:col-span-10 flex flex-wrap items-center gap-2.5">
                    {row.nodes.map((n, i) => (
                      <React.Fragment key={n.text}>
                        <div
                          className={`rounded-lg border px-3 py-2 font-medium flex items-center gap-2 ${
                            n.bad
                              ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-canvas-darkCard text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span>{n.text}</span>
                          {n.badge && (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-600 text-white">
                              {n.badge}
                            </span>
                          )}
                        </div>
                        {i < row.nodes.length - 1 && (
                          <span className="text-slate-400 font-mono">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {/* Unified Teal Software Bar (Exact Plyxl "Built by Plyxl" Pattern) */}
              <div className="grid grid-cols-12 items-center gap-3 p-3">
                <div className="col-span-12 sm:col-span-2 font-semibold text-maritime-teal">
                  SupplyOps Layer
                </div>
                <div className="col-span-12 sm:col-span-10 rounded-xl border-2 border-maritime-teal bg-teal-50/70 dark:bg-teal-950/30 p-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <div className="font-bold text-maritime-teal">1. Auto-Collect</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      Reads Email &amp; WhatsApp PDFs
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-maritime-teal">2. Calibrated Verify</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      Decimal math + SB005 + RoDTEP
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-maritime-teal">3. Amendment Chase</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      Drafts notice &amp; re-checks v2 PDF
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-maritime-teal">4. ERP Sync</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      Writes straight to Logi-Sys / CW
                    </div>
                  </div>
                </div>
              </div>

              {[
                {
                  lane: 'Doc Clerk',
                  step: 'Glances at cropped PDF cell for any low-confidence field (< 3.4 mins)',
                },
                {
                  lane: 'Carrier / Shipper',
                  step: 'Clicks 1-Click Send on pre-drafted BL weight & checklist amendment notice',
                },
                {
                  lane: 'Ops Lead',
                  step: 'Approves 100% green verified packet → Job auto-posted to ERP with audit log',
                },
              ].map((row, idx) => (
                <div
                  key={row.lane}
                  className={`grid grid-cols-12 items-center gap-3 p-3 rounded-xl ${
                    idx % 2 === 0 ? 'bg-slate-50/90 dark:bg-canvas-darkSub/50' : ''
                  }`}
                >
                  <div className="col-span-12 sm:col-span-2 font-semibold text-slate-500 dark:text-slate-400">
                    {row.lane}
                  </div>
                  <div className="col-span-12 sm:col-span-10">
                    <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-3.5 py-2 font-semibold text-emerald-950 dark:text-emerald-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{row.step}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* HARPER-STYLE 1 · 2 · 3 EDITORIAL STEPS */}
      <section
        id="how-it-works"
        className="py-16 sm:py-20 border-t border-[#16323F]/10 dark:border-white/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <h2 className="font-serif text-4xl sm:text-5xl tracking-tight mb-14 max-w-xl">
            You shouldn&apos;t have to{' '}
            <span className="harper-highlight italic">babysit shipping drafts.</span>
          </h2>

          <div className="grid md:grid-cols-3 gap-10 md:divide-x divide-[#16323F]/[0.12] dark:divide-white/10">
            {[
              {
                num: '1',
                icon: <Mail className="w-6 h-6 text-coral" />,
                title: 'Forward the pre-alert.',
                body: 'CC check@yourdesk.supplyops.ai or forward shipper PDFs on WhatsApp. We group Commercial Invoices, Packing Lists, Draft BLs, and ICEGATE Checklists automatically.',
              },
              {
                num: '2',
                icon: <ShieldCheck className="w-6 h-6 text-maritime-teal" />,
                title: 'We catch what tired eyes miss.',
                body: 'Native PDF text + Gemini structured extraction flags unconfirmed scans for human glance, then pure Python rules check weights, cartons, HS format, SB005 slashes, and eligible RoDTEP chapters.',
              },
              {
                num: '3',
                icon: <FileCheck className="w-6 h-6 text-coral" />,
                title: 'Chase once, post clean.',
                body: 'Send our clause-cited amendment draft in one click. When the revised BL returns, we re-verify automatically and push the job straight into your ERP.',
              },
            ].map((s, idx) => (
              <div key={s.num} className={idx > 0 ? 'md:pl-10' : ''}>
                <div className="w-12 h-12 rounded-2xl bg-coral/10 dark:bg-white/10 flex items-center justify-center mb-5">
                  {s.icon}
                </div>
                <div className="font-serif text-4xl text-[#16323F] dark:text-white mb-2">
                  {s.num}
                </div>
                <h3 className="text-lg font-bold mb-2">{s.title}</h3>
                <p className="text-sm leading-relaxed text-[#16323F]/75 dark:text-slate-300">
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HARPER-INSPIRED TRADE CORRIDOR & COMMODITY GRID (Screenshots 9–12 Pattern) */}
      <section
        id="corridors"
        className="py-16 bg-canvas-sub/60 dark:bg-canvas-darkSub/40 border-t border-[#16323F]/10 dark:border-white/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
            <div>
              <h2 className="font-serif text-4xl tracking-tight">
                Built for the cargo <span className="italic">you actually clear.</span>
              </h2>
              <p className="text-sm text-[#16323F]/70 dark:text-slate-400 mt-1">
                Pre-configured tariff, checklist, and carrier draft rules across high-volume export &amp; import verticals.
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterApp}
              className="text-sm font-semibold text-maritime-teal hover:underline inline-flex items-center gap-1"
            >
              <span>Inspect live packets in Ops Desk</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {[
              { icon: Container, label: 'Apparel & Textiles', sub: 'Ch. 61–63 · RoDTEP' },
              { icon: Truck, label: 'Auto Components', sub: 'Ch. 87 · Pallet Tally' },
              { icon: Plane, label: 'Pharma Cold-Chain', sub: 'Ch. 30 · Air AWB' },
              { icon: Anchor, label: 'FCL Ocean Freight', sub: 'VGM & BL Cut-offs' },
              { icon: FileSpreadsheet, label: 'CHA Checklists', sub: 'ICEGATE SB005 Guard' },
              { icon: Building2, label: 'Optional Bank LCs', sub: 'UCP 600 Pre-Check' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  onClick={onEnterApp}
                  className="cursor-pointer group rounded-2xl p-4 hover:bg-white dark:hover:bg-canvas-darkCard transition border border-transparent hover:border-[#16323F]/10 dark:hover:border-white/10"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#F9E7D6] dark:bg-slate-800 flex items-center justify-center mb-3 text-[#16323F] dark:text-coral group-hover:scale-105 transition-transform">
                    <Icon className="w-6 h-6 stroke-[1.75]" />
                  </div>
                  <div className="font-bold text-sm">{item.label}</div>
                  <div className="text-xs font-mono text-[#16323F]/60 dark:text-slate-400 mt-0.5">
                    {item.sub}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HARPER SCREENSHOT 13 INSPIRED SWEEPING CONVEX DARK FOOTER CTA */}
      <section className="relative pt-10">
        <div
          className="bg-[#16323F] text-white pt-16 pb-16 px-5 sm:px-8"
          style={{ borderTopLeftRadius: '50% 48px', borderTopRightRadius: '50% 48px' }}
        >
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <h2 className="font-serif text-4xl sm:text-5xl leading-tight">
              You forward one draft packet,{' '}
              <span className="italic text-coral">we catch the $1,500 typo.</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
              Start with a 100-shipment historical backtest on uncorrected drafts. Pricing is simple: $500/month base (first 50 shipments) + $8 per additional shipment.
            </p>
            <div className="pt-3 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onEnterApp}
                className="inline-flex items-center gap-2 rounded-full bg-coral hover:bg-[#df5340] px-6 py-3 text-sm font-bold text-white transition shadow-lg"
              >
                <span>Launch Interactive Ops Workspace</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-10 mt-10 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
              <span>SupplyOps AI · Freight Forwarding &amp; CHA Operations</span>
              <span>Zero Data Retention (ZDR) · Tenant-Isolated RLS · Audit-Ready</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
