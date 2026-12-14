import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { CategoryMeta, CheckbookRow } from '../types/checkbook';
import { ITERATION_LOG_ENTRIES } from '../data/syntheticPack';
import { computeRowBreakdown, isRowCountedInSettled } from '../utils/mathEngine';
import { parseMessyNote } from '../utils/parserEngine';
import { SYNTHETIC_FX_SNAPSHOT } from '../utils/fxService';

interface TestsAndIterationsLabProps {
  rows: CheckbookRow[];
  categories: CategoryMeta[];
  onPlayVerified: () => void;
  onPlayFlagged: () => void;
  onInjectFailureDemo: (row: CheckbookRow) => void;
}

export const TestsAndIterationsLab: React.FC<TestsAndIterationsLabProps> = ({
  rows,
  categories,
  onPlayVerified,
  onPlayFlagged,
  onInjectFailureDemo,
}) => {
  const [simStep, setSimStep] = useState<number>(0);
  const [simNote, setSimNote] = useState(
    'Uber to Hsinchu Science Park visit, Leo paid, split with Ben and Chloe'
  );
  const [simRow, setSimRow] = useState<CheckbookRow | null>(null);

  // Live check of Tests 1, 2, 3 against current rows
  const t1a = rows.find((r) => r.id === 'row-test1-a');
  const t1b = rows.find((r) => r.id === 'row-test1-b');
  const t2 = rows.find((r) => r.id === 'row-test2');
  const t3a = rows.find((r) => r.id === 'row-test3-a');
  const t3b = rows.find((r) => r.id === 'row-test3-b');

  const t1aB = t1a ? computeRowBreakdown(t1a) : null;
  const t1bB = t1b ? computeRowBreakdown(t1b) : null;

  const test1Pass =
    Boolean(t1a && t1a.status === 'VERIFIED' && t1aB?.totalTwd === 570) &&
    Boolean(t1b && t1b.status === 'VERIFIED' && t1bB?.totalTwd === 1047.48);

  const test2Pass = Boolean(
    t2 &&
      t2.status === 'FLAGGED' &&
      !isRowCountedInSettled(t2) &&
      t2.status_reasons.length >= 3
  );

  const test3Pass = Boolean(
    t3a &&
      t3b &&
      (t3a.status === 'NEEDS_INPUT' || t3a.status === 'VERIFIED') &&
      (t3b.status === 'NEEDS_INPUT' || t3b.status === 'VERIFIED')
  );

  const runFailureStep = (nextStep: number) => {
    setSimStep(nextStep);
    if (nextStep === 1) {
      const loose = parseMessyNote(
        simNote,
        'iteration1_loose',
        SYNTHETIC_FX_SNAPSHOT.ratesToTwd,
        SYNTHETIC_FX_SNAPSHOT.date,
        rows,
        categories
      );
      setSimRow(loose);
      onPlayFlagged();
    } else if (nextStep === 3 && simRow) {
      const reverted: CheckbookRow = {
        ...simRow,
        amount: null,
        ai_guess_detected: undefined,
        status: 'NEEDS_INPUT',
        status_reasons: ['Reverted to NEEDS_INPUT; guessed fare removed from settled totals.'],
      };
      setSimRow(reverted);
    } else if (nextStep === 6) {
      const strict = parseMessyNote(
        simNote,
        'iteration2_strict',
        SYNTHETIC_FX_SNAPSHOT.ratesToTwd,
        SYNTHETIC_FX_SNAPSHOT.date,
        rows,
        categories
      );
      setSimRow(strict);
      onPlayVerified();
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 10: Three Tests with Hand-Checked Numbers */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-indigo-600" />
              Section 10 · Three Live Verification Tests (Hand-Checked)
            </h2>
            <p className="text-xs text-stone-600">
              Live assertions computed directly from the active checkbook state.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          {/* Test 1 */}
          <div className="border border-stone-200 rounded-xl p-4 bg-[#FAF9F6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-stone-900">
                Test 1 · Arithmetic Check
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold ${
                  test1Pass
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {test1Pass ? 'PASS' : 'CHECK'}
              </span>
            </div>
            <div className="space-y-1.5 text-stone-700 font-mono-num bg-white border border-stone-200 rounded-lg p-2.5">
              <div>
                <strong>Item A (TWD):</strong> 6 × NT$95 ={' '}
                <span className="text-emerald-700 font-bold">
                  NT${t1aB?.totalTwd.toFixed(2) ?? '—'}
                </span>{' '}
                (÷4 = NT${t1aB?.perPersonSharesTwd?.Maya?.toFixed(2) ?? '—'}/ea)
              </div>
              <div>
                <strong>Item B (JPY):</strong> 4,800 × 0.215 = NT${t1bB?.baseTwd.toFixed(2) ?? '—'} +
                1.5% fee NT${t1bB?.fxFeeTwd.toFixed(2) ?? '—'} ={' '}
                <span className="text-emerald-700 font-bold">
                  NT${t1bB?.totalTwd.toFixed(2) ?? '—'}
                </span>{' '}
                (÷3 = NT${t1bB?.perPersonSharesTwd?.Leo?.toFixed(2) ?? '—'}/ea)
              </div>
            </div>
            <p className="text-[11px] text-stone-500">
              Hand-checked target: Item A NT$570.00 (NT$142.50/ea) · Item B NT$1,047.48
              (NT$349.16/ea).
            </p>
          </div>

          {/* Test 2 */}
          <div className="border border-stone-200 rounded-xl p-4 bg-[#FAF9F6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-stone-900">
                Test 2 · Voucher, Split & Cap Conflict
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold ${
                  test2Pass
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {test2Pass ? 'PASS (FLAGGED)' : 'CHECK'}
              </span>
            </div>
            <div className="bg-white border border-stone-200 rounded-lg p-2.5 space-y-1 text-stone-700">
              <div>
                <strong>Input:</strong> “Group dinner NT$2,400, 5 people, 8折 voucher, Ben skipped
                drinks.”
              </div>
              <ul className="list-disc pl-4 text-[11px] space-y-0.5 text-rose-800">
                <li>Min spend NT$2,500 unmet (NT$1,920 / NT$384 NOT in settled totals)</li>
                <li>Ben skipped drinks → ambiguous split rule</li>
                <li>Events NT$5,100 + NT$2,400 = NT$7,500 &gt; NT$6,000 cap</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={onPlayFlagged}
              className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
            >
              Test gentle flagged alert tone
            </button>
          </div>

          {/* Test 3 */}
          <div className="border border-stone-200 rounded-xl p-4 bg-[#FAF9F6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-stone-900">
                Test 3 · Missing Info (NEEDS_INPUT)
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold ${
                  test3Pass
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {test3Pass ? 'PASS' : 'CHECK'}
              </span>
            </div>
            <div className="bg-white border border-stone-200 rounded-lg p-2.5 space-y-1.5 text-stone-700">
              <div>
                <strong>3A:</strong> Taxi note (no amount) →{' '}
                <span className="font-bold text-amber-800">{t3a?.status ?? 'N/A'}</span>
              </div>
              <div>
                <strong>3B:</strong> Snacks NT$260 (no payer) →{' '}
                <span className="font-bold text-amber-800">{t3b?.status ?? 'N/A'}</span>
              </div>
              <div className="text-[11px] text-stone-500">
                Inspect either row in Checkbook to fill confirmed values → moves to VERIFIED with
                audit entry & soft chime!
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 11: Interactive Failure & Recovery Walkthrough */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-rose-600" />
            Section 11 · Interactive Failure → Recovery Walkthrough
          </h2>
          <p className="text-xs text-stone-600">
            Step through a real loose-prompt hallucination, catch it in Read-Back Audit, revert it,
            and re-run under Iteration 2’s strict contract.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 items-center text-xs">
          <input
            type="text"
            value={simNote}
            onChange={(e) => setSimNote(e.target.value)}
            className="flex-1 min-w-[260px] bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-2 font-medium"
          />
          <button
            type="button"
            onClick={() => runFailureStep(1)}
            className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-xl font-bold cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" />
            1. Run Loose Prompt (Failure)
          </button>
          <button
            type="button"
            disabled={!simRow}
            onClick={() => runFailureStep(3)}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-stone-950 px-3.5 py-2 rounded-xl font-bold cursor-pointer"
          >
            2–4. Catch & Revert
          </button>
          <button
            type="button"
            onClick={() => runFailureStep(6)}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl font-bold cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            5–6. Harden & Re-run
          </button>
          {simRow && (
            <button
              type="button"
              onClick={() => onInjectFailureDemo(simRow)}
              className="px-3 py-2 rounded-xl border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50 cursor-pointer"
            >
              Send to Checkbook
            </button>
          )}
        </div>

        {simRow && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
              <div className="font-bold text-stone-500 uppercase text-[10px]">Step State</div>
              <div className="font-extrabold text-stone-900 mt-1">
                {simStep === 1 && 'Step 1: AI Guessed Missing Fare!'}
                {simStep === 3 && 'Steps 2–4: Caught & Reverted to NEEDS_INPUT'}
                {simStep === 6 && 'Steps 5–6: Strict Contract Re-run Passed'}
              </div>
              <p className="text-stone-600 mt-1">{simRow.status_reasons[0]}</p>
            </div>
            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
              <div className="font-bold text-stone-500 uppercase text-[10px]">Parsed Amount</div>
              <div className="font-mono-num text-lg font-extrabold mt-1">
                {simRow.amount === null ? (
                  <span className="text-amber-700">BLANK (Safe)</span>
                ) : (
                  <span className="text-rose-700">NT${simRow.amount} (HALLUCINATED)</span>
                )}
              </div>
            </div>
            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
              <div className="font-bold text-stone-500 uppercase text-[10px]">Status</div>
              <div className="mt-1 font-bold flex items-center gap-1.5">
                {simRow.ai_guess_detected ? (
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                )}
                <span>{simRow.status}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 9: Iteration 1 vs Iteration 2 Log Table */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
        <h2 className="text-lg font-extrabold text-stone-900">
          Section 9 · Iteration 1 vs Iteration 2 Change-Reason Log
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-bold uppercase text-stone-500">
                <th className="py-2.5 px-3">Case</th>
                <th className="py-2.5 px-3">Iteration 1 (Loose)</th>
                <th className="py-2.5 px-3">Guess / Risk Found</th>
                <th className="py-2.5 px-3">Iteration 2 (Strict Contract)</th>
                <th className="py-2.5 px-3">Written Reason for Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {ITERATION_LOG_ENTRIES.map((it) => (
                <tr key={it.id} className="hover:bg-stone-50/70">
                  <td className="py-2.5 px-3 font-bold text-stone-900">{it.rowLabel}</td>
                  <td className="py-2.5 px-3 text-rose-800">{it.iteration1Behavior}</td>
                  <td className="py-2.5 px-3 text-amber-800 font-medium">{it.guessFound}</td>
                  <td className="py-2.5 px-3 text-emerald-800 font-semibold">
                    {it.iteration2Behavior}
                  </td>
                  <td className="py-2.5 px-3 text-stone-600">{it.reasonForChange}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
