import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  History,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CategoryMeta,
  CheckbookRow,
  CurrencyCode,
  SplitRule,
} from '../types/checkbook';
import { computeRowBreakdown, formatCurrency } from '../utils/mathEngine';
import { KNOWN_MEMBERS, evaluateRowStatus } from '../utils/parserEngine';
import { StatusBadge } from './Badges';

interface RowInspectorModalProps {
  row: CheckbookRow;
  allRows: CheckbookRow[];
  categories: CategoryMeta[];
  homeCurrency: CurrencyCode;
  ratesToTwd: Record<CurrencyCode, number>;
  onClose: () => void;
  onSaveRow: (updated: CheckbookRow, becameVerified: boolean, becameFlagged: boolean) => void;
  onDeleteRow: (rowId: string) => void;
}

export const RowInspectorModal: React.FC<RowInspectorModalProps> = ({
  row,
  allRows,
  categories,
  homeCurrency,
  ratesToTwd,
  onClose,
  onSaveRow,
  onDeleteRow,
}) => {
  const [item, setItem] = useState(row.item);
  const [amountStr, setAmountStr] = useState(row.amount === null ? '' : String(row.amount));
  const [payerName, setPayerName] = useState(row.payers[0]?.person ?? '');
  const [participants, setParticipants] = useState<string[]>(row.participants);
  const [splitRule, setSplitRule] = useState<SplitRule | ''>(row.split_rule ?? '');
  const [conditionConfirmed, setConditionConfirmed] = useState(row.condition_confirmed);
  const [twConfirmed, setTwConfirmed] = useState(row.taiwan_tag?.confirmed ?? true);
  const [itemizedLines, setItemizedLines] = useState(row.itemized_lines ?? []);
  const [commentText, setCommentText] = useState('');
  const [reasonNote, setReasonNote] = useState('Human verified against receipt');

  const draftAmount = amountStr.trim() === '' ? null : parseFloat(amountStr);
  const previewRow: CheckbookRow = {
    ...row,
    item,
    amount: draftAmount !== null && !Number.isNaN(draftAmount) ? draftAmount : null,
    payers:
      row.payers.length > 1
        ? row.payers
        : payerName
          ? [{ person: payerName, amount: draftAmount || 0 }]
          : [],
    participants,
    split_rule: splitRule === '' ? null : splitRule,
    condition_confirmed: conditionConfirmed,
    itemized_lines: row.split_rule === 'itemized' ? itemizedLines : row.itemized_lines,
    taiwan_tag: row.taiwan_tag ? { ...row.taiwan_tag, confirmed: twConfirmed } : undefined,
    ai_guess_detected: undefined, // cleared when human confirms or reverts
  };

  const evalRes = evaluateRowStatus(previewRow, allRows, categories);
  previewRow.status = evalRes.status;
  previewRow.status_reasons = evalRes.reasons;
  previewRow.cap_warning = evalRes.capWarning;
  previewRow.provisional_only = evalRes.provisionalOnly;

  const breakdown = computeRowBreakdown(previewRow);

  const toggleParticipant = (person: string) => {
    setParticipants((prev) =>
      prev.includes(person) ? prev.filter((p) => p !== person) : [...prev, person]
    );
  };

  const toggleItemClaim = (lineId: string, person: string) => {
    setItemizedLines((prev) =>
      prev.map((l) => {
        if (l.id !== lineId) return l;
        const has = l.claimedBy.includes(person);
        return {
          ...l,
          claimedBy: has ? l.claimedBy.filter((p) => p !== person) : [...l.claimedBy, person],
        };
      })
    );
  };

  const handleConfirmSave = () => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const logs = [...row.change_log];
    logs.push({
      id: `log-${Date.now()}`,
      timestamp: now,
      who: 'Human Reviewer',
      action: previewRow.status === 'VERIFIED' ? 'VERIFIED' : 'EDITED',
      what: `Updated fields → status ${previewRow.status}`,
      why: reasonNote || 'Human review in Row Inspector',
    });
    if (commentText.trim()) {
      logs.push({
        id: `log-c-${Date.now() + 1}`,
        timestamp: now,
        who: 'Comment',
        action: 'COMMENT',
        what: commentText.trim(),
        why: 'User note',
      });
    }
    const finalRow: CheckbookRow = {
      ...previewRow,
      change_log: logs,
    };
    onSaveRow(
      finalRow,
      row.status !== 'VERIFIED' && finalRow.status === 'VERIFIED',
      finalRow.status === 'FLAGGED'
    );
  };

  const handleRejectGuessRevert = () => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const reverted: CheckbookRow = {
      ...row,
      amount: row.ai_guess_detected?.field === 'amount' ? null : row.amount,
      payers: row.ai_guess_detected?.field === 'payer' ? [] : row.payers,
      condition_confirmed:
        row.ai_guess_detected?.field === 'discount_condition' ? false : row.condition_confirmed,
      ai_guess_detected: undefined,
      status: 'NEEDS_INPUT',
      status_reasons: ['Reverted to NEEDS_INPUT after Read-Back Audit rejected AI guess.'],
      change_log: [
        ...row.change_log,
        {
          id: `log-rev-${Date.now()}`,
          timestamp: now,
          who: 'Human Reviewer',
          action: 'REVERTED',
          what: 'Rejected AI guess & restored NEEDS_INPUT',
          why: 'Conservative fallback rule: never keep unconfirmed AI guesses in totals.',
        },
      ],
    };
    onSaveRow(reverted, false, true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-stone-200 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-white/95 backdrop-blur-xs border-b border-stone-200 px-6 py-4 flex items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-base font-extrabold text-stone-900">
              Row Inspector & Audit Log
            </h3>
            <StatusBadge
              status={previewRow.status}
              capWarning={previewRow.cap_warning}
              provisionalOnly={previewRow.provisional_only}
            />
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Side-by-Side Raw Note vs Parsed Evidence */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-4 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Original Raw Note (Locked · Never Overwritten)
              </div>
              <p className="text-sm font-medium text-stone-900 leading-relaxed bg-white border border-stone-200 rounded-lg p-3">
                “{row.raw_note}”
              </p>
              {row.ai_guess_detected && (
                <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-900 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    Read-Back Mismatch: AI guessed “{row.ai_guess_detected.field}” ={' '}
                    {row.ai_guess_detected.guessedValue}
                  </div>
                  <button
                    type="button"
                    onClick={handleRejectGuessRevert}
                    className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-lg font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reject Guess & Revert to NEEDS_INPUT
                  </button>
                </div>
              )}
              <div className="text-xs text-stone-600 space-y-1 pt-1">
                <div className="font-bold text-stone-800">Status Evaluation Reasons:</div>
                {previewRow.status_reasons.map((r, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <span>•</span>
                    <span>{r}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Editable Confirmation Form */}
            <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3 text-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Human Confirmation Controls
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Item Label</label>
                <input
                  type="text"
                  value={item}
                  onChange={(e) => setItem(e.target.value)}
                  className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 text-sm font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Amount ({row.currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={amountStr}
                    placeholder="Blank = NEEDS_INPUT"
                    onChange={(e) => setAmountStr(e.target.value)}
                    className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 font-mono-num text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">
                    Primary Payer
                  </label>
                  {row.payers.length > 1 ? (
                    <div className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg font-medium">
                      Multi-payer:{' '}
                      {row.payers.map((p) => `${p.person} (${p.amount})`).join(' + ')}
                    </div>
                  ) : (
                    <select
                      value={payerName}
                      onChange={(e) => setPayerName(e.target.value)}
                      className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 font-medium"
                    >
                      <option value="">-- Unstated (NEEDS_INPUT) --</option>
                      {KNOWN_MEMBERS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Split Rule</label>
                <select
                  value={splitRule}
                  onChange={(e) => setSplitRule(e.target.value as SplitRule | '')}
                  className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 font-medium"
                >
                  <option value="">-- Ambiguous / Unstated (FLAGGED) --</option>
                  <option value="equal">Equal split</option>
                  <option value="exact">Exact amounts</option>
                  <option value="percent">By percentage</option>
                  <option value="shares">By shares</option>
                  <option value="itemized">Itemized line claims</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">Participants</label>
                <div className="flex flex-wrap gap-1.5">
                  {KNOWN_MEMBERS.map((m) => {
                    const active = participants.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleParticipant(m)}
                        className={`px-2.5 py-1 rounded-full font-semibold cursor-pointer ${
                          active
                            ? 'bg-teal-600 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              {row.discount_type !== 'none' && (
                <label className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={conditionConfirmed}
                    onChange={(e) => setConditionConfirmed(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="text-amber-950">Confirm discount condition met:</strong>{' '}
                    <span className="text-amber-900">{row.discount_condition}</span>
                  </span>
                </label>
              )}

              {row.taiwan_tag && (
                <label className="flex items-start gap-2 bg-sky-50 border border-sky-200 rounded-lg p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={twConfirmed}
                    onChange={(e) => setTwConfirmed(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="text-sky-950">Taiwan Verify Check Confirmed:</strong>{' '}
                    <span className="text-sky-900">{row.taiwan_tag.note}</span>
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* Itemized Lines Claim Editor */}
          {row.split_rule === 'itemized' && itemizedLines.length > 0 && (
            <div className="bg-teal-50/40 border border-teal-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="font-bold text-teal-950">
                Itemized Line Claims (Click people to claim — unclaimed stays NEEDS_INPUT)
              </div>
              {itemizedLines.map((line) => (
                <div
                  key={line.id}
                  className="bg-white border border-teal-100 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="font-semibold text-stone-800">
                    {line.label} · <span className="font-mono-num">NT${line.amount}</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1">
                    {KNOWN_MEMBERS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleItemClaim(line.id, m)}
                        className={`px-2 py-0.5 rounded-full font-semibold cursor-pointer ${
                          line.claimedBy.includes(m)
                            ? 'bg-teal-600 text-white'
                            : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                    {line.claimedBy.length === 0 && (
                      <span className="text-amber-700 font-bold ml-1">UNCLAIMED</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Arithmetic Breakdown Card */}
          {previewRow.amount !== null && previewRow.fx_rate !== null && (
            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-4 text-xs space-y-2">
              <div className="font-bold text-stone-800">
                Transparent Math Breakdown (Original → Discount → FX & Fee → Per-Person Share)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
                <div className="bg-white border border-stone-200 rounded-lg p-2.5">
                  <div className="text-[10px] text-stone-500 font-sans">Original</div>
                  <div className="font-bold text-stone-900">
                    {row.currency} {breakdown.originalAmount.toFixed(2)}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-2.5">
                  <div className="text-[10px] text-stone-500 font-sans">After Discount</div>
                  <div className="font-bold text-stone-900">
                    {row.currency} {breakdown.effectiveOriginal.toFixed(2)}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-2.5">
                  <div className="text-[10px] text-stone-500 font-sans">
                    TWD Total (+{row.fx_fee_pct}% fee)
                  </div>
                  <div className="font-bold text-emerald-700">NT${breakdown.totalTwd.toFixed(2)}</div>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-2.5">
                  <div className="text-[10px] text-stone-500 font-sans">
                    Back Home ({homeCurrency})
                  </div>
                  <div className="font-bold text-indigo-700">
                    {formatCurrency(breakdown.totalTwd, homeCurrency, ratesToTwd)}
                  </div>
                </div>
              </div>
              {Object.keys(breakdown.perPersonSharesTwd).length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {Object.entries(breakdown.perPersonSharesTwd).map(([person, share]) => (
                    <span
                      key={person}
                      className="bg-white border border-stone-200 rounded-lg px-2.5 py-1 font-mono-num"
                    >
                      <strong className="font-sans">{person}:</strong> NT${share.toFixed(2)}
                    </span>
                  ))}
                </div>
              )}
              {breakdown.roundingNote && (
                <div className="text-[11px] text-stone-500 italic">{breakdown.roundingNote}</div>
              )}
            </div>
          )}

          {/* Audit Log & Comment */}
          <div className="space-y-2 text-xs">
            <div className="font-bold text-stone-800 flex items-center gap-1.5">
              <History className="w-4 h-4 text-stone-500" />
              Audit Log & Comments (Who · What · When · Why)
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {row.change_log.map((entry) => (
                <div
                  key={entry.id}
                  className="bg-[#FAF9F6] border border-stone-200 rounded-lg px-3 py-2 flex flex-wrap items-baseline justify-between gap-2"
                >
                  <div>
                    <span className="font-bold text-stone-900">{entry.who}</span>{' '}
                    <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">
                      {entry.action}
                    </span>{' '}
                    <span className="text-stone-800">{entry.what}</span>
                    <div className="text-[11px] text-stone-500">Why: {entry.why}</div>
                  </div>
                  <span className="text-[10px] font-mono-num text-stone-400">
                    {entry.timestamp}
                  </span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <input
                type="text"
                value={reasonNote}
                onChange={(e) => setReasonNote(e.target.value)}
                placeholder="Reason for this edit / verification…"
                className="border border-stone-200 rounded-lg px-3 py-1.5"
              />
              <div className="flex items-center gap-1.5">
                <MessageSquarePlus className="w-4 h-4 text-stone-400 shrink-0" />
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Optional comment…"
                  className="w-full border border-stone-200 rounded-lg px-3 py-1.5"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-[#FAF9F6] border-t border-stone-200 px-6 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDeleteRow(row.id)}
            className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
          >
            Delete Row
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-2xs"
            >
              {previewRow.status === 'VERIFIED' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>Save Changes ({previewRow.status})</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
