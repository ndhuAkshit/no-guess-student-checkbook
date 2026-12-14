import React, { useEffect, useState } from 'react';
import { ChevronRight, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';

type AppTab = 'workspace' | 'readback' | 'tests' | 'taiwan' | 'evidence';

interface DemoSpotlightProps {
  onClose: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

const BEATS: Array<{
  title: string;
  durationSec: number;
  tab: AppTab;
  script: string;
  actionHint: string;
}> = [
  {
    title: '1. Problem & Audience (15s)',
    durationSec: 15,
    tab: 'workspace',
    script:
      '“Group expense apps often hide guesses inside clean totals. Our No-Guess Student Checkbook never guesses—missing amounts, unstated payers, and conditional discounts stay out of settled totals until a human confirms them.”',
    actionHint: 'Show the Checkbook with VERIFIED, NEEDS_INPUT, and FLAGGED rows.',
  },
  {
    title: '2. Task Contract & UI (25s)',
    durationSec: 25,
    tab: 'workspace',
    script:
      '“Here are our 6 color-coded categories, the TWD-versus-home currency toggle, the budget cap bars, and our sound cue toggle—muted by default, now turned on for the demo.”',
    actionHint: 'Toggle TWD ⇄ Home Currency, point to Events 85% bar, toggle Sound On.',
  },
  {
    title: '3. Tests & Failure → Recovery (30s)',
    durationSec: 30,
    tab: 'readback',
    script:
      '“In Test 3, missing taxi fares land in NEEDS_INPUT. In Test 2, an unmet 8折 voucher + Ben’s unclear split + cap overrun trigger FLAGGED. And here in Read-Back Audit, we catch a loose-prompt guess and revert it.”',
    actionHint: 'Show Read-Back Audit side-by-side raw note vs parsed value, then Test Lab.',
  },
  {
    title: '4. Final Output & AI Disclosure (20s)',
    durationSec: 20,
    tab: 'evidence',
    script:
      '“After Iteration 2, all verified totals match our hand-checked numbers and simplify into minimal transfers. AI drafted the parser and UI; I wrote the contract, verified every number, and resolved every flagged row.”',
    actionHint: 'Show simplified Who Pays Whom, export CSV, and Section 16 AI Disclosure.',
  },
];

export const DemoSpotlight: React.FC<DemoSpotlightProps> = ({
  onClose,
  onNavigateTab,
}) => {
  const [beatIdx, setBeatIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setElapsed((e) => (e < 90 ? e + 1 : 90));
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  const beat = BEATS[beatIdx];

  const goBeat = (idx: number) => {
    setBeatIdx(idx);
    onNavigateTab(BEATS[idx].tab);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 w-[min(440px,calc(100vw-2rem))] bg-stone-900 text-white border border-stone-700 rounded-2xl shadow-2xl p-4 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-extrabold text-amber-300">
          <Timer className="w-4 h-4" />
          <span>90-Second Live Demo Teleprompter</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono-num font-bold bg-stone-800 px-2 py-0.5 rounded">
            {elapsed}s / 90s
          </span>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="p-1 rounded hover:bg-stone-800 cursor-pointer"
            title={running ? 'Pause timer' : 'Resume timer'}
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setElapsed(0);
              goBeat(0);
              setRunning(true);
            }}
            className="p-1 rounded hover:bg-stone-800 cursor-pointer"
            title="Restart 90s demo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Beat Progress Pills */}
      <div className="grid grid-cols-4 gap-1">
        {BEATS.map((b, i) => (
          <button
            key={b.title}
            type="button"
            onClick={() => goBeat(i)}
            className={`h-1.5 rounded-full cursor-pointer transition ${
              i === beatIdx ? 'bg-amber-400' : i < beatIdx ? 'bg-emerald-400' : 'bg-stone-700'
            }`}
          />
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="font-bold text-sm text-white">{beat.title}</div>
        <p className="text-stone-200 leading-relaxed">{beat.script}</p>
        <div className="text-[11px] text-teal-300 font-medium">
          Action: {beat.actionHint}
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          disabled={beatIdx === 0}
          onClick={() => goBeat(beatIdx - 1)}
          className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 cursor-pointer"
        >
          Previous
        </button>
        {beatIdx < BEATS.length - 1 ? (
          <button
            type="button"
            onClick={() => goBeat(beatIdx + 1)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold cursor-pointer"
          >
            <span>Next Beat</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-emerald-500 text-stone-950 font-bold cursor-pointer"
          >
            Finish Demo
          </button>
        )}
      </div>
    </div>
  );
};
