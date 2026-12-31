import React, { useMemo, useState } from 'react';
import { FileText, ZoomIn, ZoomOut, AlertTriangle, CheckCircle2, Eye } from 'lucide-react';
import { Discrepancy, ReconciliationRun } from '../types';

interface Props {
  run: ReconciliationRun;
  focusedDocKey: string;
  focusedField: string | null;
  onSelectDoc: (docKey: string) => void;
  compact?: boolean;
}

const DOC_TABS = [
  { key: 'commercial_invoice', short: 'Invoice.pdf', compactLabel: 'Invoice', title: 'COMMERCIAL INVOICE' },
  { key: 'packing_list', short: 'PackingList.pdf', compactLabel: 'Packing List', title: 'PACKING LIST' },
  { key: 'bill_of_lading', short: 'Draft_BL.pdf', compactLabel: 'Draft BL', title: 'DRAFT BILL OF LADING' },
  { key: 'icegate_checklist', short: 'ICEGATE_SB.pdf', compactLabel: 'ICEGATE SB', title: 'ICEGATE SHIPPING BILL CHECKLIST' },
  { key: 'letter_of_credit', short: 'LC_Copy.pdf', compactLabel: 'LC MT700', title: 'DOCUMENTARY CREDIT (MT700)' },
];

export const DocumentViewer: React.FC<Props> = ({
  run,
  focusedDocKey,
  focusedField,
  onSelectDoc,
  compact = false,
}) => {
  const [zoom, setZoom] = useState<number>(100);
  const docs = run.extracted_documents || {};

  const availableTabs = useMemo(
    () => DOC_TABS.filter((t) => Boolean(docs[t.key])),
    [docs]
  );

  const activeKey = docs[focusedDocKey]
    ? focusedDocKey
    : availableTabs[0]?.key || 'commercial_invoice';

  const activeDiscrepancies = useMemo(
    () =>
      run.discrepancies.filter(
        (d) => d.target_doc_key === activeKey && d.severity !== 'pass'
      ),
    [run.discrepancies, activeKey]
  );

  const fieldIssue = (fieldName: string): Discrepancy | undefined =>
    activeDiscrepancies.find((d) => d.field === fieldName);

  const highlightBoxClass = (fieldName: string) => {
    const issue = fieldIssue(fieldName);
    const isFocused = focusedField === fieldName;
    if (issue) {
      return `relative rounded px-1.5 py-0.5 transition-all ${
        issue.severity === 'critical'
          ? 'bg-red-100/95 ring-2 ring-red-600 text-red-950 font-semibold'
          : 'bg-amber-100/95 ring-2 ring-amber-500 text-amber-950 font-semibold'
      } ${isFocused ? 'scale-[1.02] shadow-md' : ''}`;
    }
    if (isFocused) {
      return 'relative rounded px-1.5 py-0.5 bg-teal-100/90 ring-2 ring-teal-600 text-slate-900 font-semibold';
    }
    return 'px-1 py-0.5';
  };

  const renderCalloutTag = (fieldName: string) => {
    const issue = fieldIssue(fieldName);
    if (!issue) return null;
    return (
      <span
        className={`mt-1.5 inline-flex items-start gap-1 rounded px-1.5 py-0.5 text-[10px] leading-tight font-mono font-bold uppercase tracking-tight ${
          issue.severity === 'critical'
            ? 'bg-red-600 text-white'
            : 'bg-amber-500 text-slate-950'
        }`}
      >
        <AlertTriangle className="w-2.5 h-2.5 shrink-0 mt-0.5" />
        <span>{issue.rule_id}: Exp {issue.expected}</span>
      </span>
    );
  };

  const inv = docs.commercial_invoice;
  const pkl = docs.packing_list;
  const bl = docs.bill_of_lading;
  const chk = docs.icegate_checklist;
  const lc = docs.letter_of_credit;

  return (
    <div className="doc-viewer-dark flex flex-col h-full rounded-xl border border-slate-800 overflow-hidden shadow-xl">
      {/* Dark PDF Chrome Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#111b22] border-b border-slate-800">
        <div className="flex flex-wrap items-center gap-1">
          {availableTabs.map((tab) => {
            const tabErrors = run.discrepancies.filter(
              (d) => d.target_doc_key === tab.key && d.severity !== 'pass'
            ).length;
            const active = tab.key === activeKey;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectDoc(tab.key)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-800 text-white border border-slate-600 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <FileText className="w-3 h-3 text-teal-400 shrink-0" />
                <span>{tab.compactLabel}</span>
                {tabErrors > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-red-500/90 text-[10px] font-bold text-white">
                    {tabErrors}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {!compact && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
            <span className="font-mono text-[11px] hidden sm:inline">1 / 1</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(85, z - 10))}
              className="p-1 rounded hover:bg-slate-800 text-slate-300"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] w-10 text-center text-slate-200">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(120, z + 10))}
              className="p-1 rounded hover:bg-slate-800 text-slate-300"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Rendered Paper Canvas */}
      <div className="flex-1 overflow-auto p-3 sm:p-5 bg-[#0b1218]">
        <div
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
          className="mx-auto max-w-[620px] bg-[#fcfcfa] text-slate-900 rounded shadow-2xl border border-slate-300 p-5 sm:p-6 font-sans text-xs leading-relaxed transition-transform"
        >
          {/* COMMERCIAL INVOICE PAPER */}
          {activeKey === 'commercial_invoice' && inv && (
            <div>
              <div className="flex justify-between items-start border-b-2 border-slate-800 pb-3 mb-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                    Export Tax &amp; Commercial Document
                  </div>
                  <div className="text-base font-extrabold tracking-tight text-slate-900">
                    {inv.exporter_name}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    COMMERCIAL INVOICE
                  </div>
                  <div className={highlightBoxClass('invoice_number')}>
                    <span className="font-mono font-bold">{inv.invoice_number}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">Date: {inv.invoice_date}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border border-slate-300 rounded p-2.5 mb-3 bg-slate-50/70">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Consignee / Buyer</div>
                  <div className="font-semibold text-slate-900">{inv.consignee_name}</div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">Loading</div>
                    <div className="font-mono">{inv.port_of_loading}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">Discharge</div>
                    <div className="font-mono">{inv.port_of_discharge}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">Incoterms</div>
                    <div className={highlightBoxClass('incoterms')}>
                      <span className="font-mono font-bold">{inv.incoterms}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">Packages</div>
                    <div className="font-mono font-semibold">{inv.total_packages} CTNS</div>
                  </div>
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-300 text-[11px] mb-3">
                <thead>
                  <tr className="bg-slate-200/80 text-slate-800">
                    <th className="border border-slate-300 p-1.5 text-left">Description of Goods</th>
                    <th className="border border-slate-300 p-1.5 text-left">ITC-HS</th>
                    <th className="border border-slate-300 p-1.5 text-right">Qty</th>
                    <th className="border border-slate-300 p-1.5 text-right">Rate</th>
                    <th className="border border-slate-300 p-1.5 text-right">Amount ({inv.currency})</th>
                  </tr>
                </thead>
                <tbody>
                  {(inv.line_items || []).map((item: any, idx: number) => (
                    <tr key={idx}>
                      <td className="border border-slate-300 p-1.5 font-medium">{item.description}</td>
                      <td className={`border border-slate-300 p-1.5 font-mono ${highlightBoxClass('hs_code')}`}>
                        {item.hs_code}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-right font-mono">
                        {Number(item.quantity).toLocaleString()} {item.unit}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-right font-mono">
                        ${Number(item.unit_price).toFixed(2)}
                      </td>
                      <td className={`border border-slate-300 p-1.5 text-right font-mono ${highlightBoxClass('line_items')}`}>
                        ${Number(item.line_total).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {renderCalloutTag('line_items')}
              {renderCalloutTag('hs_code')}

              <div className="flex justify-between items-end pt-2 border-t border-slate-300">
                <div className="text-[11px] font-mono space-y-0.5">
                  <div>Gross Weight: <strong>{Number(inv.gross_weight_kg).toLocaleString()} kg</strong></div>
                  <div>Net Weight: <strong>{Number(inv.net_weight_kg).toLocaleString()} kg</strong></div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-600 font-mono">
                    Freight &amp; Ins: ${Number(inv.freight_and_insurance || 0).toLocaleString()}
                  </div>
                  <div className={highlightBoxClass('grand_total')}>
                    <span className="text-sm font-extrabold font-mono">
                      TOTAL {inv.currency} ${Number(inv.grand_total).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  {renderCalloutTag('grand_total')}
                </div>
              </div>
            </div>
          )}

          {/* DRAFT BILL OF LADING PAPER */}
          {activeKey === 'bill_of_lading' && bl && (
            <div>
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-3 mb-3">
                <div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-teal-800">
                    NON-NEGOTIABLE DRAFT VERIFICATION COPY
                  </div>
                  <div className="text-base font-extrabold text-slate-900">
                    {bl.carrier_name || 'OCEAN CARRIER LINE'}
                  </div>
                  <div className="text-[11px] font-mono text-slate-600">
                    Vessel / Voyage: {bl.vessel_voyage || 'MAERSK SEOUL / 649W'}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase font-bold text-slate-500">B/L Number</div>
                  <div className="text-sm font-mono font-extrabold text-slate-900">{bl.bl_number}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    Container: {bl.container_number || 'TBA'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border border-slate-300 rounded p-2.5 mb-3 bg-slate-50">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Shipper</div>
                  <div className="font-semibold">{bl.shipper_name}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Consignee</div>
                  <div className="font-semibold">{bl.consignee_name}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Port of Loading</div>
                  <div className="font-mono">{bl.port_of_loading}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Port of Discharge</div>
                  <div className={highlightBoxClass('port_of_discharge')}>
                    <span className="font-mono">{bl.port_of_discharge}</span>
                  </div>
                </div>
              </div>

              <div className="border border-slate-300 rounded p-3 mb-3 bg-white">
                <div className="grid grid-cols-3 gap-2.5 border-b border-slate-200 pb-2.5 mb-2">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">Packages</div>
                    <div className={highlightBoxClass('total_packages')}>
                      <span className="font-mono text-xs font-bold whitespace-nowrap">{bl.total_packages} PKGS</span>
                    </div>
                    {renderCalloutTag('total_packages')}
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">
                      Cargo Gross Weight
                    </div>
                    <div className={highlightBoxClass('gross_weight_kg')}>
                      <span className="font-mono text-xs font-bold whitespace-nowrap">
                        {Number(bl.gross_weight_kg).toLocaleString(undefined, { minimumFractionDigits: 1 })} KG
                      </span>
                    </div>
                    {renderCalloutTag('gross_weight_kg')}
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500">On-Board Date</div>
                    <div className={highlightBoxClass('shipped_on_board_date')}>
                      <span className="font-mono text-xs font-bold whitespace-nowrap">{bl.shipped_on_board_date}</span>
                    </div>
                  </div>
                </div>
                <div className="text-[10px] uppercase font-bold text-slate-500 mb-0.5">
                  Particulars Furnished by Shipper
                </div>
                <div className="font-mono text-[11.5px] text-slate-800">{bl.goods_description}</div>
              </div>

              <div className="flex items-center justify-between text-[10.5px] text-slate-500 font-mono">
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Calibrated Dual-Pass OCR + Vision Check Active
                </span>
                <span>VGM CUTOFF VERIFICATION</span>
              </div>
            </div>
          )}

          {/* ICEGATE SHIPPING BILL CHECKLIST PAPER */}
          {activeKey === 'icegate_checklist' && chk && (
            <div>
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-2.5 mb-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
                    INDIAN CUSTOMS EDI SYSTEM — ICEGATE 2.0
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    DRAFT SHIPPING BILL CHECKLIST (ANNEXURE-C)
                  </div>
                </div>
                <div className="text-right font-mono text-[11px]">
                  <div className="font-bold">{chk.checklist_sb_ref}</div>
                  <div className="text-slate-500">Port: {chk.port_code}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border border-slate-300 rounded p-3 mb-3 bg-slate-50 font-mono text-[11.5px]">
                <div className="min-w-0">
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">
                    Declared Invoice Number (GSTR-1 Match)
                  </div>
                  <div className={`inline-block max-w-full ${highlightBoxClass('declared_invoice_number')}`}>
                    <span className="font-bold text-[11px] sm:text-xs whitespace-nowrap">{chk.declared_invoice_number}</span>
                  </div>
                  <div>{renderCalloutTag('declared_invoice_number')}</div>
                </div>

                <div className="min-w-0">
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">
                    RoDTEP Scheme Claim Flag
                  </div>
                  <div className={`inline-block max-w-full ${highlightBoxClass('rodtep_flag')}`}>
                    <span className="font-bold text-[11px] sm:text-xs whitespace-nowrap">{chk.rodtep_flag}</span>
                  </div>
                  <div>{renderCalloutTag('rodtep_flag')}</div>
                </div>

                <div>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">IEC / AD Code</div>
                  <div>IEC {chk.iec_code} · AD {chk.ad_code}</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">FOB Value / DBK</div>
                  <div>USD {Number(chk.fob_value_usd).toLocaleString()} · DBK {chk.dbk_serial}</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">Total Packages</div>
                  <div>{chk.total_packages} NOS</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">Gross Weight</div>
                  <div>{Number(chk.gross_weight_kg).toLocaleString()} KGS</div>
                </div>
              </div>

              <div className="rounded bg-slate-100 border border-slate-300 p-2 text-[11px] text-slate-700">
                <strong>CHA Warning:</strong> Post-EGM amendment of RoDTEP or SB005 invoice punctuation requires manual officer recall and blocks automated IGST scroll generation.
              </div>
            </div>
          )}

          {/* PACKING LIST PAPER */}
          {activeKey === 'packing_list' && pkl && (
            <div>
              <div className="flex justify-between border-b-2 border-slate-800 pb-2.5 mb-3">
                <div>
                  <div className="text-sm font-extrabold">EXPORT PACKING LIST</div>
                  <div className="text-[11px] font-mono text-slate-600">
                    Ref Invoice: {pkl.invoice_reference}
                  </div>
                </div>
                <div className="font-mono font-bold">{pkl.packing_list_number}</div>
              </div>
              <div className="grid grid-cols-2 gap-3 border border-slate-300 rounded p-3 bg-slate-50 font-mono text-xs">
                <div>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">Consignee</div>
                  <div className="font-sans font-semibold">{pkl.consignee_name}</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">Total Volume</div>
                  <div>{pkl.total_cbm} CBM</div>
                </div>
                <div className={highlightBoxClass('total_packages')}>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">Verified Cartons</div>
                  <div className="text-sm font-bold">{pkl.total_packages} CARTONS</div>
                </div>
                <div>
                  <div className="text-[10px] font-sans uppercase font-bold text-slate-500">Verified Weights</div>
                  <div className="text-sm font-bold">
                    Gross: {Number(pkl.gross_weight_kg).toLocaleString()} kg · Net:{' '}
                    {Number(pkl.net_weight_kg).toLocaleString()} kg
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* OPTIONAL LC PAPER */}
          {activeKey === 'letter_of_credit' && lc && (
            <div className="font-mono text-[11.5px]">
              <div className="border-b-2 border-slate-800 pb-2 mb-3 flex justify-between">
                <div>
                  <div className="font-bold text-xs">SWIFT MT700 — DOCUMENTARY CREDIT (OPTIONAL MODULE)</div>
                  <div className="text-slate-600">{lc.issuing_bank}</div>
                </div>
                <div className="font-bold">:20: {lc.lc_number}</div>
              </div>
              <div className="space-y-2 bg-slate-50 border border-slate-300 rounded p-3">
                <div>:50: APPLICANT — {lc.applicant_name}</div>
                <div>:59: BENEFICIARY — {lc.beneficiary_name}</div>
                <div>
                  :32B: AMOUNT — {lc.currency} {Number(lc.max_amount).toLocaleString()} (+/-
                  {lc.amount_tolerance_pct}%)
                </div>
                <div className={highlightBoxClass('incoterms')}>
                  :45A: TERMS — <strong>{lc.incoterms}</strong> ({lc.port_of_loading} TO{' '}
                  {lc.port_of_discharge})
                </div>
                {renderCalloutTag('incoterms')}
                <div className={highlightBoxClass('shipped_on_board_date')}>
                  :44C: LATEST DATE OF SHIPMENT — <strong>{lc.latest_shipment_date}</strong>
                </div>
                {renderCalloutTag('shipped_on_board_date')}
              </div>
            </div>
          )}

          {activeDiscrepancies.length === 0 && (
            <div className="mt-4 flex items-center gap-2 rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11.5px] font-medium text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>All deterministic fields on this document match across the shipment packet.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
