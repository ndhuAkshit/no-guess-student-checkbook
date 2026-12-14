import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  Play,
  Presentation,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import {
  CategoryMeta,
  CheckbookRow,
  CurrencyCode,
  Language,
  ParserMode,
  RowStatus,
} from '../types/checkbook';
import {
  computeCategorySummaries,
  computeRowBreakdown,
  formatCurrency,
  isRowCountedInSettled,
  simplifyDebts,
} from '../utils/mathEngine';
import { parseMessyNote } from '../utils/parserEngine';
import { exportCheckbookPptx } from '../utils/pptxExporter';
import { StatusBadge } from './Badges';

interface InteractivePptDeckProps {
  groupName: string;
  lang: Language;
  rows: CheckbookRow[];
  categories: CategoryMeta[];
  ratesToTwd: Record<CurrencyCode, number>;
  rateDate: string;
  isFullscreenModal?: boolean;
  onCloseModal?: () => void;
  onJumpToLiveApp: (tab?: 'workspace' | 'readback' | 'tests' | 'taiwan' | 'evidence') => void;
  onPlayVerified: () => void;
  onPlayFlagged: () => void;
}

const SLIDE_TITLES_EN = [
  '1. Title & Core Promise',
  '2. Problem vs Guardrail',
  '3. Status Guardrails',
  '4. Categories & Transfers',
  '5. Live Parser Sandbox',
  '6. Three Hand-Checked Tests',
  '7. Failure → Recovery',
  '8. Taiwan Student Hub',
  '9. AI Disclosure & Demo',
];

const SLIDE_TITLES_ZH = [
  '1. 封面與核心承諾',
  '2. 痛點與防呆對比',
  '3. 三種狀態防呆邏輯',
  '4. 六大分類與簡化轉帳',
  '5. 即時解析器沙盒',
  '6. 三項手算驗證測試',
  '7. 錯誤與修正演練',
  '8. 台灣與國際生模組',
  '9. AI 揭露與總結',
];

const SPEAKER_NOTES = [
  'Open strong: Most split-bill apps silently guess when notes are messy. Our No-Guess Student Checkbook keeps unknowns out of settled totals until a human confirms them.',
  'Click the toggle on Slide 2 to show how a normal app invents NT$350 for "Amy paid taxi, split with Leo", while ours tags it NEEDS_INPUT.',
  'Click each status card to show live rows from the checkbook: VERIFIED counts, NEEDS_INPUT stays out, FLAGGED alerts without hiding issues.',
  'Point out the 6 color-coded categories (Events at 85% amber warning) and simplified Who Pays Whom transfers in single-currency TWD.',
  'Run a live parse right on the slide! Toggle Iteration 1 (Loose) vs Iteration 2 (Strict) so the audience sees the difference immediately.',
  'Walk through Test 1 (NT$570 & NT$1,047.48), Test 2 (8折 unmet min spend + Ben + cap), and Test 3 (missing fare & payer).',
  'Step through the 3 Failure -> Recovery buttons: loose prompt guesses NT$450, Read-Back Audit catches it, strict contract prevents it.',
  'Highlight Taiwan student modules: THSR/TRA verify tags, ISIC + passport, EasyCard 20-day rule, and 20h/week work-hours tracker.',
  'Close with AI Disclosure: AI drafted UI & parser scaffolding; human wrote the contract, verified arithmetic, and decided every flagged row.',
];

export const InteractivePptDeck: React.FC<InteractivePptDeckProps> = ({
  groupName,
  lang,
  rows,
  categories,
  ratesToTwd,
  rateDate,
  isFullscreenModal = false,
  onCloseModal,
  onJumpToLiveApp,
  onPlayVerified,
  onPlayFlagged,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [theater, setTheater] = useState(isFullscreenModal);
  const [exportingPptx, setExportingPptx] = useState(false);

  // Slide 2 interactive state: Standard App vs No-Guess Guardrail
  const [compareMode, setCompareMode] = useState<'standard' | 'noguess'>('noguess');

  // Slide 3 interactive state: Selected Status
  const [selectedStatus, setSelectedStatus] = useState<RowStatus>('VERIFIED');

  // Slide 5 interactive state: Live Parser Sandbox
  const [sandboxNote, setSandboxNote] = useState(
    'Taxi back from the station, Amy paid, split with Leo'
  );
  const [sandboxMode, setSandboxMode] = useState<ParserMode>('iteration2_strict');
  const [sandboxResult, setSandboxResult] = useState<CheckbookRow>(() =>
    parseMessyNote(
      'Taxi back from the station, Amy paid, split with Leo',
      'iteration2_strict',
      ratesToTwd,
      rateDate,
      rows,
      categories
    )
  );

  // Slide 6 interactive state: Active Test Tab
  const [activeTest, setActiveTest] = useState<1 | 2 | 3>(1);

  // Slide 7 interactive state: Failure -> Recovery Step (1..3)
  const [recoveryStep, setRecoveryStep] = useState<1 | 2 | 3>(1);

  // Slide 8 interactive state: Taiwan Student Quick Checks
  const [slideWorkHours, setSlideWorkHours] = useState(18);
  const [slideIdStamped, setSlideIdStamped] = useState(true);
  const [slideStacking, setSlideStacking] = useState(false);

  const totalSlides = 9;
  const titles = lang === 'zh' ? SLIDE_TITLES_ZH : SLIDE_TITLES_EN;

  const goNext = useCallback(() => {
    setSlideIdx((i) => Math.min(totalSlides - 1, i + 1));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIdx((i) => Math.max(0, i - 1));
  }, []);

  // Keyboard shortcuts (←, →, Space, N for notes, F for theater, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === 'f') {
        setTheater((v) => !v);
      } else if (e.key === 'Escape') {
        if (onCloseModal) onCloseModal();
        else setTheater(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onCloseModal]);

  const runSandbox = (note: string, mode: ParserMode) => {
    setSandboxNote(note);
    setSandboxMode(mode);
    const parsed = parseMessyNote(note, mode, ratesToTwd, rateDate, rows, categories);
    setSandboxResult(parsed);
    if (parsed.status === 'VERIFIED' && !parsed.ai_guess_detected) {
      onPlayVerified();
    } else {
      onPlayFlagged();
    }
  };

  const handleDownloadPptx = async () => {
    setExportingPptx(true);
    try {
      await exportCheckbookPptx(groupName, rows, categories);
    } finally {
      setExportingPptx(false);
    }
  };

  // Live metrics from app
  const verifiedRows = rows.filter((r) => r.status === 'VERIFIED');
  const needsRows = rows.filter((r) => r.status === 'NEEDS_INPUT');
  const flaggedRows = rows.filter((r) => r.status === 'FLAGGED');
  const settledTotalTwd = rows
    .filter(isRowCountedInSettled)
    .reduce((s, r) => s + computeRowBreakdown(r).totalTwd, 0);
  const catSummaries = computeCategorySummaries(rows, categories);
  const debts = simplifyDebts(rows);

  const statusExamples =
    selectedStatus === 'VERIFIED'
      ? verifiedRows.slice(0, 3)
      : selectedStatus === 'NEEDS_INPUT'
        ? needsRows.slice(0, 3)
        : flaggedRows.slice(0, 3);

  const shellClass = theater
    ? 'fixed inset-0 z-50 bg-stone-950/95 backdrop-blur-sm flex flex-col p-3 sm:p-6 overflow-y-auto'
    : 'space-y-4';

  return (
    <div className={shellClass}>
      {/* Deck Top Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 border ${
          theater
            ? 'bg-stone-900 border-stone-700 text-white max-w-6xl w-full mx-auto'
            : 'bg-white border-stone-200 text-stone-900 shadow-2xs'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center">
            <Presentation className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-tight">
              {lang === 'zh' ? '互動簡報模式 (Interactive PPT)' : 'Interactive PPT Deck'}
            </div>
            <div className={`text-[11px] ${theater ? 'text-stone-400' : 'text-stone-500'}`}>
              Use ← / → or Space to navigate · Slide {slideIdx + 1} of {totalSlides}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold cursor-pointer border transition ${
              showNotes
                ? 'bg-amber-500 text-stone-950 border-amber-500'
                : theater
                  ? 'bg-stone-800 border-stone-700 text-stone-200 hover:bg-stone-700'
                  : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
            title="Toggle speaker notes (N)"
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Notes (N)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPptx}
            disabled={exportingPptx}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer transition disabled:opacity-50"
            title="Download real PowerPoint .pptx file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingPptx ? 'Building .pptx…' : 'Download .pptx'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheater((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold cursor-pointer border transition ${
              theater
                ? 'bg-stone-800 border-stone-700 text-white hover:bg-stone-700'
                : 'bg-stone-900 border-stone-900 text-white hover:bg-stone-800'
            }`}
            title="Toggle fullscreen presentation (F)"
          >
            {theater ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{theater ? 'Exit Theater' : 'Present Fullscreen'}</span>
          </button>

          {onCloseModal && (
            <button
              type="button"
              onClick={onCloseModal}
              className="p-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
              title="Close presentation (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main 16:9 Slide Canvas */}
      <div
        className={`${
          theater ? 'max-w-6xl w-full mx-auto flex-1 flex flex-col justify-center' : ''
        }`}
      >
        <div className="relative bg-white border border-stone-200 rounded-3xl shadow-md overflow-hidden min-h-[470px] sm:min-h-[520px] flex flex-col justify-between p-6 sm:p-10">
          {/* Subtle top progress bar */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-stone-100">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500 transition-all duration-300"
              style={{ width: `${((slideIdx + 1) / totalSlides) * 100}%` }}
            />
          </div>

          {/* Slide Body */}
          <div className="flex-1 flex flex-col justify-center">
            {/* SLIDE 1: Title & Core Promise */}
            {slideIdx === 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {lang === 'zh'
                        ? '可驗證學生分帳與活動記帳系統'
                        : 'Verifiable Student Expense & Split-Bill Planner'}
                    </span>
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-stone-900 leading-[1.12]">
                    No-Guess Student Checkbook
                  </h1>
                  <p className="text-lg sm:text-xl text-stone-600 font-medium leading-relaxed">
                    {lang === 'zh'
                      ? 'AI 負責草擬整理，人類負責確認，拒絕任何偷渡猜測。'
                      : 'AI drafts messy chat notes. Humans confirm unknowns. Zero silent guesses inside settled totals.'}
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={goNext}
                      className="inline-flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white px-5 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition"
                    >
                      <span>Start Walkthrough</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToLiveApp('workspace')}
                      className="inline-flex items-center gap-2 bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-900 px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open Live App</span>
                    </button>
                  </div>
                </div>

                {/* Live Snapshot Card */}
                <div className="lg:col-span-5 bg-[#FAF9F6] border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Live Deck Telemetry · {groupName}
                  </div>
                  <div className="bg-stone-900 text-white rounded-xl p-4">
                    <div className="text-xs text-stone-300">Confirmed Settled Total</div>
                    <div className="text-3xl font-extrabold font-mono-num mt-1">
                      NT${settledTotalTwd.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                      <div className="font-mono-num text-xl font-extrabold text-emerald-700">
                        {verifiedRows.length}
                      </div>
                      <div className="font-bold text-emerald-900">VERIFIED</div>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      <div className="font-mono-num text-xl font-extrabold text-amber-700">
                        {needsRows.length}
                      </div>
                      <div className="font-bold text-amber-900">NEEDS_INPUT</div>
                    </div>
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                      <div className="font-mono-num text-xl font-extrabold text-rose-700">
                        {flaggedRows.length}
                      </div>
                      <div className="font-bold text-rose-900">FLAGGED</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 2: Problem vs Guardrail (Interactive Toggle) */}
            {slideIdx === 1 && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                      Audience & Problem
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                      Why Student Group Splits Go Wrong
                    </h2>
                  </div>
                  <div className="bg-stone-100 p-1 rounded-xl flex items-center gap-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setCompareMode('standard');
                        onPlayFlagged();
                      }}
                      className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                        compareMode === 'standard'
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Typical AI / Split App
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCompareMode('noguess');
                        onPlayVerified();
                      }}
                      className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                        compareMode === 'noguess'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      No-Guess Checkbook
                    </button>
                  </div>
                </div>

                {/* Interactive Example Box */}
                <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="text-xs font-bold text-stone-500 uppercase">
                    Messy Group Chat Note:
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-stone-900 italic bg-white border border-stone-200 rounded-xl px-4 py-3">
                    “Taxi back from the station, Amy paid, split with Leo”
                  </div>

                  {compareMode === 'standard' ? (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3">
                      <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-extrabold text-rose-900 text-sm">
                          Silent Failure: Estimated NT$350 & Settled Immediately!
                        </div>
                        <p className="text-xs text-rose-800 leading-relaxed">
                          The app wanted a clean total, so it guessed NT$350 and added NT$175 to
                          Leo’s debt. Everyone assumes the math is accurate, hiding a fake number.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-extrabold text-emerald-900 text-sm">
                          Safe Guardrail: Tagged NEEDS_INPUT · Excluded from Settled Totals
                        </div>
                        <p className="text-xs text-emerald-800 leading-relaxed">
                          Payer (Amy) and participants (Amy, Leo) are recorded, amount stays BLANK,
                          and NT$0 enters Who Pays Whom until Amy confirms the receipt.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    ['Campus Trips & Events', 'Budget caps warn at 80% & flag overruns before overspending.'],
                    ['Dorm Roommates', 'Itemized splits & multi-payer bills without silent equal-splits.'],
                    ['Int’l Students in Taiwan', 'Lump-sum semester runway + verify-tagged rail, ISIC & ARC rules.'],
                  ].map(([t, d]) => (
                    <div key={t} className="border border-stone-200 rounded-xl p-3 bg-white">
                      <div className="font-extrabold text-stone-900">{t}</div>
                      <p className="text-stone-600 mt-1">{d}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SLIDE 3: Status Guardrails (Interactive Explorer) */}
            {slideIdx === 2 && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    Section 6 · Conservative Fallback Rule
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                    Click a Status Tag to Inspect Live Rows
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        status: 'VERIFIED' as RowStatus,
                        count: verifiedRows.length,
                        rule: 'Amount, payer, participants & split rule confirmed.',
                        settled: 'Counted in settled totals: YES',
                        activeCls: 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200',
                      },
                      {
                        status: 'NEEDS_INPUT' as RowStatus,
                        count: needsRows.length,
                        rule: 'Missing price, payer, FX rate, or unclaimed itemized line.',
                        settled: 'Counted in settled totals: NO',
                        activeCls: 'border-amber-500 bg-amber-50 ring-2 ring-amber-200',
                      },
                      {
                        status: 'FLAGGED' as RowStatus,
                        count: flaggedRows.length,
                        rule: 'Unstated unequal split, unmet promo, or over budget cap.',
                        settled: 'Counted: NO (or provisional undiscounted)',
                        activeCls: 'border-rose-500 bg-rose-50 ring-2 ring-rose-200',
                      },
                    ]
                  ).map((card) => (
                    <button
                      key={card.status}
                      type="button"
                      onClick={() => setSelectedStatus(card.status)}
                      className={`text-left rounded-2xl p-4 border cursor-pointer transition ${
                        selectedStatus === card.status
                          ? card.activeCls
                          : 'border-stone-200 bg-white hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <StatusBadge status={card.status} />
                        <span className="font-mono-num font-extrabold text-lg text-stone-800">
                          {card.count}
                        </span>
                      </div>
                      <p className="text-xs text-stone-700 mt-2">{card.rule}</p>
                      <div className="text-[11px] font-bold text-stone-900 mt-2">
                        {card.settled}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 space-y-2">
                  <div className="text-xs font-bold text-stone-500 uppercase">
                    Live Examples Currently in {selectedStatus}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    {statusExamples.map((r) => (
                      <div key={r.id} className="bg-white border border-stone-200 rounded-xl p-3">
                        <div className="font-bold text-stone-900 truncate">{r.item}</div>
                        <div className="text-[11px] text-stone-500 italic mt-0.5 line-clamp-2">
                          “{r.raw_note}”
                        </div>
                        <div className="text-[11px] text-stone-700 font-medium mt-1.5">
                          {r.status_reasons[0]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 4: 6 Categories & Who Pays Whom */}
            {slideIdx === 3 && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    Live Financial State
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                    6 Color-Coded Caps & Simplified Transfers
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 space-y-2.5">
                    <div className="text-xs font-bold uppercase text-stone-500">
                      Category Spend vs Caps (80% Amber · 100% Red)
                    </div>
                    {catSummaries.map((s) => (
                      <div key={s.category.id} className="space-y-1 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>{lang === 'zh' ? s.category.zh : s.category.en}</span>
                          <span className="font-mono-num">
                            NT${s.verifiedTwd.toLocaleString()} / {s.category.capTwd.toLocaleString()}{' '}
                            ({s.pctOfCap}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              s.state === 'over100'
                                ? 'bg-rose-600'
                                : s.state === 'warning80'
                                  ? 'bg-amber-500'
                                  : s.category.barClass
                            }`}
                            style={{ width: `${Math.min(100, s.pctOfCap)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 space-y-3">
                    <div className="text-xs font-bold uppercase text-stone-500">
                      Who Pays Whom (Fewest Transfers · Verified Only)
                    </div>
                    <div className="space-y-2">
                      {debts.transfers.map((tr, i) => (
                        <div
                          key={i}
                          className="bg-white border border-stone-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-sm font-bold"
                        >
                          <span className="flex items-center gap-2">
                            <span>{tr.from}</span>
                            <ArrowRight className="w-4 h-4 text-teal-600" />
                            <span>{tr.to}</span>
                          </span>
                          <span className="font-mono-num text-teal-700">
                            {formatCurrency(tr.amountTwd, 'TWD', ratesToTwd)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-stone-500">
                      All foreign-currency rows (JPY, USD) convert using dated snapshots before
                      settling in one shared currency (TWD).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 5: Live Interactive Parser Sandbox */}
            {slideIdx === 4 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                      Try It Live On This Slide
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                      Iteration 1 (Loose) vs Iteration 2 (Strict Contract)
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => runSandbox(sandboxNote, 'iteration1_loose')}
                      className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                        sandboxMode === 'iteration1_loose'
                          ? 'bg-rose-600 text-white'
                          : 'text-stone-600'
                      }`}
                    >
                      Iteration 1 · Loose
                    </button>
                    <button
                      type="button"
                      onClick={() => runSandbox(sandboxNote, 'iteration2_strict')}
                      className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                        sandboxMode === 'iteration2_strict'
                          ? 'bg-emerald-600 text-white'
                          : 'text-stone-600'
                      }`}
                    >
                      Iteration 2 · Strict
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    'Taxi back from the station, Amy paid, split with Leo',
                    'Snacks NT$260 for the club meeting',
                    'Group dinner NT$2,400, 5 people, 8折 voucher, Ben skipped drinks',
                    'Group bento 6 x NT$95, Maya paid, split among Maya, Leo, Amy, Ben',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => runSandbox(preset, sandboxMode)}
                      className="px-3 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sandboxNote}
                    onChange={(e) => setSandboxNote(e.target.value)}
                    className="flex-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-4 py-2.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => runSandbox(sandboxNote, sandboxMode)}
                    className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Parse Now
                  </button>
                </div>

                <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-stone-400">
                      Parsed Amount & Payer
                    </div>
                    <div className="font-mono-num text-base font-extrabold text-stone-900 mt-1">
                      {sandboxResult.amount !== null
                        ? `${sandboxResult.currency} ${sandboxResult.amount}`
                        : '[BLANK — Missing]'}
                    </div>
                    <div className="text-stone-700 mt-0.5">
                      Payer:{' '}
                      {sandboxResult.payers.length
                        ? sandboxResult.payers.map((p) => p.person).join(', ')
                        : '[BLANK — Missing]'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-stone-400">Status Tag</div>
                    <div className="mt-1">
                      <StatusBadge
                        status={sandboxResult.status}
                        capWarning={sandboxResult.cap_warning}
                      />
                    </div>
                    {sandboxResult.ai_guess_detected && (
                      <div className="mt-1.5 text-rose-700 font-bold">
                        Guess Detected: {sandboxResult.ai_guess_detected.field} (
                        {sandboxResult.ai_guess_detected.guessedValue})
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-stone-400">
                      Guardrail Reason
                    </div>
                    <p className="text-stone-700 mt-1 leading-relaxed">
                      {sandboxResult.status_reasons[0]}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 6: Three Hand-Checked Tests (Interactive Tabs) */}
            {slideIdx === 5 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                      Section 10 · Hand-Checked Math
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                      Three Verification Tests
                    </h2>
                  </div>
                  <div className="flex gap-1.5 bg-stone-100 p-1 rounded-xl text-xs font-bold">
                    {([1, 2, 3] as const).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setActiveTest(num)}
                        className={`px-3.5 py-1.5 rounded-lg cursor-pointer ${
                          activeTest === num
                            ? 'bg-stone-900 text-white'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        Test {num}
                      </button>
                    ))}
                  </div>
                </div>

                {activeTest === 1 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-2">
                      <div className="flex justify-between font-extrabold text-emerald-950">
                        <span>Item A (TWD) · Group Bento</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-xs">
                          PASS
                        </span>
                      </div>
                      <div className="font-mono-num text-stone-800 space-y-1 text-xs">
                        <div>6 × NT$95 = NT$570.00</div>
                        <div>Split equally (4 ways): 570 ÷ 4 = NT$142.50 each</div>
                        <div className="font-bold text-emerald-800 pt-1">Status: VERIFIED</div>
                      </div>
                    </div>
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-2">
                      <div className="flex justify-between font-extrabold text-emerald-950">
                        <span>Item B (JPY + FX Fee) · Souvenir</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-xs">
                          PASS
                        </span>
                      </div>
                      <div className="font-mono-num text-stone-800 space-y-1 text-xs">
                        <div>JPY 4,800 × 0.215 snapshot = NT$1,032.00</div>
                        <div>+ 1.5% FX fee (1,032 × 0.015) = NT$15.48</div>
                        <div>Total NT$1,047.48 ÷ 3 = NT$349.16 each</div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTest === 2 && (
                  <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 space-y-3 text-sm">
                    <div className="flex justify-between items-center font-extrabold text-rose-950">
                      <span>Note: “Group dinner NT$2,400, 5 people, 8折 voucher, Ben skipped drinks.”</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs">
                        PASS · FLAGGED
                      </span>
                    </div>
                    <ul className="list-disc pl-5 text-xs text-rose-900 space-y-1.5">
                      <li>
                        <strong>Unmet Voucher Condition:</strong> Min spend NT$2,500 not met (bill
                        is NT$2,400). The invalid NT$1,920 (NT$384/ea) never enters settled totals.
                      </li>
                      <li>
                        <strong>Unclear Split:</strong> “Ben skipped drinks” has no stated amount.
                      </li>
                      <li>
                        <strong>Cap Exceeded:</strong> Events NT$5,100 + NT$2,400 = NT$7,500 &gt;
                        NT$6,000 cap.
                      </li>
                    </ul>
                  </div>
                )}

                {activeTest === 3 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2">
                      <div className="font-extrabold text-amber-950 text-sm">
                        3A · Missing Amount
                      </div>
                      <p className="italic">“Taxi back from the station, Amy paid, split with Leo”</p>
                      <div className="font-bold text-amber-900">
                        Result: NEEDS_INPUT · Amount stays BLANK · Excluded from settled totals.
                      </div>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2">
                      <div className="font-extrabold text-amber-950 text-sm">
                        3B · Missing Payer
                      </div>
                      <p className="italic">“Snacks NT$260 for the club meeting”</p>
                      <div className="font-bold text-amber-900">
                        Result: NEEDS_INPUT · Payer stays BLANK · Moves to VERIFIED once confirmed.
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SLIDE 7: Failure -> Recovery (Interactive Stepper) */}
            {slideIdx === 6 && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-rose-600">
                      Section 11 · Honest Error & Fix
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                      Failure → Recovery Walkthrough
                    </h2>
                  </div>
                  <div className="flex gap-1.5 text-xs font-bold">
                    {([1, 2, 3] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setRecoveryStep(s);
                          if (s === 1) onPlayFlagged();
                          if (s === 3) onPlayVerified();
                        }}
                        className={`px-3 py-1.5 rounded-xl cursor-pointer transition ${
                          recoveryStep === s
                            ? 'bg-stone-900 text-white'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        Step {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-5 space-y-4">
                  <div className="text-xs text-stone-500 font-bold">
                    Note: “Uber to Hsinchu Science Park visit, Leo paid, split with Ben and Chloe”
                  </div>

                  {recoveryStep === 1 && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-2">
                      <div className="font-extrabold text-rose-900 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        1. Failure (Iteration 1 Loose Prompt)
                      </div>
                      <p className="text-xs text-rose-800">
                        Loose prompt (“make the totals balance”) hallucinated <strong>NT$450</strong>{' '}
                        for the missing Uber fare and marked the row VERIFIED.
                      </p>
                    </div>
                  )}

                  {recoveryStep === 2 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
                      <div className="font-extrabold text-amber-900 flex items-center gap-2">
                        <RotateCcw className="w-5 h-5" />
                        2. Catch & Revert (Read-Back Audit)
                      </div>
                      <p className="text-xs text-amber-800">
                        Read-Back Audit replayed <code>raw_note</code> beside the parsed amount,
                        flagged that “450” never existed in the note, rejected the guess, and
                        restored the row to <strong>NEEDS_INPUT</strong>.
                      </p>
                    </div>
                  )}

                  {recoveryStep === 3 && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                      <div className="font-extrabold text-emerald-900 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5" />
                        3. Prevent & Re-Run (Iteration 2 Strict Contract)
                      </div>
                      <p className="text-xs text-emerald-800">
                        Added strict prompt rule + audit-checker rule (“never fill a field not in
                        raw_note”). Re-running the exact same note leaves the fare BLANK in{' '}
                        <strong>NEEDS_INPUT</strong>.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SLIDE 8: Taiwan & Int'l Student Modules */}
            {slideIdx === 7 && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-700 flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    Section 4.2 & 19 · Verify-Tag Modules
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                    Taiwan & International Student Guardrails
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 space-y-2.5">
                    <div className="font-extrabold text-stone-900 flex justify-between">
                      <span>THSR / Rail Student Discount Check</span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px]">
                        VERIFY
                      </span>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={slideIdStamped}
                        onChange={(e) => setSlideIdStamped(e.target.checked)}
                      />
                      <span>Student ID has current semester stamp / Enrollment Cert</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-rose-800">
                      <input
                        type="checkbox"
                        checked={slideStacking}
                        onChange={(e) => setSlideStacking(e.target.checked)}
                      />
                      <span>Combining with another promo? (No stacking)</span>
                    </label>
                    <div
                      className={`p-2 rounded-lg font-bold ${
                        slideIdStamped && !slideStacking
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-rose-50 text-rose-800'
                      }`}
                    >
                      {slideIdStamped && !slideStacking
                        ? 'Checklist met — still verify on THSR/TRA official site.'
                        : 'FLAGGED: Missing ID/Cert or promo stacking conflict!'}
                    </div>
                  </div>

                  <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 space-y-2.5">
                    <div className="font-extrabold text-stone-900 flex justify-between">
                      <span>MOL Work Permit Weekly Hours Tracker</span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px]">
                        VERIFY
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={26}
                        value={slideWorkHours}
                        onChange={(e) => setSlideWorkHours(parseInt(e.target.value, 10))}
                        className="flex-1"
                      />
                      <span className="font-mono-num font-bold">{slideWorkHours}h / 20h max</span>
                    </div>
                    <div
                      className={`p-2 rounded-lg font-bold ${
                        slideWorkHours > 20
                          ? 'bg-rose-50 text-rose-800'
                          : slideWorkHours >= 18
                            ? 'bg-amber-50 text-amber-900'
                            : 'bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      {slideWorkHours > 20
                        ? 'FLAGGED: Exceeds 20h/week semester cap!'
                        : slideWorkHours >= 18
                          ? 'Warning: Approaching 20h/week semester limit.'
                          : 'Safe buffer below 20h/week.'}
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Plus: ISIC + Passport check, EasyCard 20-day warning, Group → 6-mo ARC → NHI
                      timeline, and TWD ⇄ Home currency toggle.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 9: AI Disclosure & Demo Jump */}
            {slideIdx === 8 && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    Section 16 · Disclosure & Wrap-Up
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900">
                    AI Disclosure, Personal Rules & Live Demo
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 space-y-2">
                    <div className="font-extrabold text-stone-900 text-sm">
                      Human vs AI Responsibility
                    </div>
                    <p className="text-stone-700">
                      <strong>AI Drafted:</strong> Parser output drafts, UI layout scaffolding,
                      and bilingual EN / 繁中 copy.
                    </p>
                    <p className="text-stone-700">
                      <strong>Human Verified:</strong> Wrote the Task Contract, designed status
                      rules, built the 18-note synthetic pack, hand-checked Tests 1–3, and resolved
                      every flagged row.
                    </p>
                  </div>
                  <div className="bg-[#FAF9F6] border border-stone-200 rounded-2xl p-4 space-y-2">
                    <div className="font-extrabold text-stone-900 text-sm">Personal AI Rules</div>
                    <ol className="list-decimal pl-4 space-y-1 text-stone-700">
                      <li>AI output is a draft, never a source of truth.</li>
                      <li>Hand-check any number I will rely on.</li>
                      <li>Missing information stays missing until human-confirmed.</li>
                      <li>Always disclose where AI helped.</li>
                    </ol>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadPptx}
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download PowerPoint (.pptx)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheater(false);
                      if (onCloseModal) onCloseModal();
                      onJumpToLiveApp('workspace');
                    }}
                    className="inline-flex items-center gap-2 bg-stone-900 hover:bg-stone-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Jump to Live Checkbook Demo
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Slide Bottom Bar: Prev / Slide Dots / Next */}
          <div className="pt-5 mt-4 border-t border-stone-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              disabled={slideIdx === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-35 text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full px-1">
              {titles.map((title, idx) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  title={title}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition ${
                    idx === slideIdx
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={slideIdx === totalSlides - 1}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-35 text-white text-xs font-bold cursor-pointer"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Optional Presenter Speaker Notes */}
        {showNotes && (
          <div
            className={`mt-3 rounded-2xl p-4 border text-xs ${
              theater
                ? 'bg-stone-900 border-stone-700 text-stone-200'
                : 'bg-amber-50/70 border-amber-200 text-amber-950'
            }`}
          >
            <div className="font-extrabold mb-1">
              Presenter Notes — {titles[slideIdx]}
            </div>
            <p className="leading-relaxed">{SPEAKER_NOTES[slideIdx]}</p>
          </div>
        )}
      </div>
    </div>
  );
};
