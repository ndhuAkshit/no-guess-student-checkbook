import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  ScanSearch,
} from 'lucide-react';
import { CheckbookRow } from '../types/checkbook';
import { runReadBackAudit } from '../utils/parserEngine';
import {
  downloadTextFile,
  generateCheckbookCsv,
  generateMarkdownSummary,
} from '../utils/exportUtils';
import { StatusBadge } from './Badges';

interface ReadBackAuditPanelProps {
  rows: CheckbookRow[];
  groupName: string;
  onInspectRow: (row: CheckbookRow) => void;
  onRevertGuess: (rowId: string) => void;
}

export const ReadBackAuditPanel: React.FC<ReadBackAuditPanelProps> = ({
  rows,
  groupName,
  onInspectRow,
  onRevertGuess,
}) => {
  const [auditExecutedAt, setAuditExecutedAt] = useState<string | null>(null);
  const [onlyIssues, setOnlyIssues] = useState(false);

  const auditResults = rows.map(runReadBackAudit);
  const mismatches = auditResults.filter((a) => a.hasMismatch);
  const displayed = onlyIssues
    ? auditResults.filter((a) => a.hasMismatch || a.status !== 'VERIFIED')
    : auditResults;

  const csvPreview = generateCheckbookCsv(rows);
  const mdPreview = generateMarkdownSummary(rows, groupName);

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
            <ScanSearch className="w-5 h-5 text-teal-600" />
            Read-Back Audit & Evidence Export
          </h2>
          <p className="text-xs text-stone-600 mt-0.5">
            Replays every original raw note beside parsed values and catches ungrounded AI guesses
            or silent exclusions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setAuditExecutedAt(new Date().toISOString().slice(11, 19) + ' local')
            }
            className="inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
          >
            <ScanSearch className="w-4 h-4" />
            Run Read-Back Audit
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile('no-guess-checkbook.csv', csvPreview, 'text/csv;charset=utf-8')
            }
            className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-white px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                'no-guess-summary.md',
                mdPreview,
                'text/markdown;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition"
          >
            <Download className="w-4 h-4" />
            Export Summary (.md)
          </button>
        </div>
      </div>

      {/* Audit Summary Banner */}
      <div
        className={`rounded-2xl p-4 border text-xs flex flex-wrap items-center justify-between gap-3 ${
          mismatches.length > 0
            ? 'bg-rose-50 border-rose-200 text-rose-950'
            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-2 font-bold">
          {mismatches.length > 0 ? (
            <>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>
                {mismatches.length} ungrounded AI guess(es) detected! Click “Revert to NEEDS_INPUT”
                below to enforce the No-Guess contract.
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                Read-Back Audit Clean: 0 silent AI guesses in settled totals.
                {auditExecutedAt ? ` (Verified at ${auditExecutedAt})` : ''}
              </span>
            </>
          )}
        </div>
        <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={onlyIssues}
            onChange={(e) => setOnlyIssues(e.target.checked)}
          />
          Show only non-VERIFIED / guesses
        </label>
      </div>

      {/* Side-by-Side Replay Table */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="divide-y divide-stone-100">
          {displayed.map((audit) => {
            const row = rows.find((r) => r.id === audit.rowId)!;
            return (
              <div
                key={audit.rowId}
                className={`p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-start text-xs ${
                  audit.hasMismatch ? 'bg-rose-50/40' : ''
                }`}
              >
                <div className="md:col-span-4 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-stone-400">
                    Raw Note (Ground Truth)
                  </div>
                  <div className="bg-[#FAF9F6] border border-stone-200 rounded-lg p-2.5 text-stone-800 italic">
                    “{audit.rawNote}”
                  </div>
                </div>

                <div className="md:col-span-4 space-y-1">
                  <div className="text-[10px] font-bold uppercase text-stone-400">
                    Parsed Values
                  </div>
                  <div className="font-bold text-stone-900">{row.item}</div>
                  <div className="font-mono-num text-stone-700">
                    Amount: {row.amount !== null ? `${row.currency} ${row.amount}` : 'BLANK'} ·
                    Payer:{' '}
                    {row.payers.length
                      ? row.payers.map((p) => p.person).join('+')
                      : 'BLANK'}
                  </div>
                  <StatusBadge
                    status={row.status}
                    capWarning={row.cap_warning}
                    provisionalOnly={row.provisional_only}
                  />
                </div>

                <div className="md:col-span-4 space-y-2">
                  <div className="text-[10px] font-bold uppercase text-stone-400">
                    Audit Finding
                  </div>
                  {audit.findings.map((f, i) => (
                    <div
                      key={i}
                      className={`font-medium ${
                        audit.hasMismatch ? 'text-rose-800 font-bold' : 'text-stone-600'
                      }`}
                    >
                      {f}
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {audit.hasMismatch && (
                      <button
                        type="button"
                        onClick={() => onRevertGuess(row.id)}
                        className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Revert Guess → NEEDS_INPUT
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onInspectRow(row)}
                      className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold cursor-pointer"
                    >
                      Inspect Row
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Markdown Summary Preview */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-2">
        <div className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-stone-500" />
          Evidence Board Summary Preview
        </div>
        <pre className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3 text-[11px] font-mono-num text-stone-700 overflow-x-auto whitespace-pre-wrap">
          {mdPreview}
        </pre>
      </div>
    </div>
  );
};
