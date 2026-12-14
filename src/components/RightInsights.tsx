import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Coins,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  CategoryMeta,
  CheckbookRow,
  CurrencyCode,
  Language,
  RunwayConfig,
} from '../types/checkbook';
import { TRANSLATIONS } from '../i18n/translations';
import {
  computeCategorySummaries,
  computeRowBreakdown,
  computeRunwayAndSafeToSpend,
  formatCurrency,
  isRowCountedInSettled,
  simplifyDebts,
} from '../utils/mathEngine';

interface RightInsightsProps {
  lang: Language;
  rows: CheckbookRow[];
  categories: CategoryMeta[];
  displayCurrency: CurrencyCode;
  ratesToTwd: Record<CurrencyCode, number>;
  runwayConfig: RunwayConfig;
  onUpdateRunway: (cfg: RunwayConfig) => void;
}

export const RightInsights: React.FC<RightInsightsProps> = ({
  lang,
  rows,
  categories,
  displayCurrency,
  ratesToTwd,
  runwayConfig,
  onUpdateRunway,
}) => {
  const t = TRANSLATIONS[lang];
  const [showTrail, setShowTrail] = useState(false);
  const [editRunway, setEditRunway] = useState(false);

  const countedRows = rows.filter(isRowCountedInSettled);
  const settledTotalTwd = countedRows.reduce(
    (sum, r) => sum + computeRowBreakdown(r).totalTwd,
    0
  );
  const excludedCount = rows.length - countedRows.length;

  const debts = simplifyDebts(rows);
  const catSummaries = computeCategorySummaries(rows, categories);
  const runway = computeRunwayAndSafeToSpend(rows, runwayConfig);
  const recurringRows = rows.filter((r) => r.is_recurring);

  return (
    <aside className="space-y-4">
      {/* Settled Group Total Card */}
      <div className="bg-stone-900 text-white rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs text-stone-300 mb-1">
          <span>{t.insights.settledTotal}</span>
          <span className="px-2 py-0.5 rounded-full bg-white/10 font-mono-num">
            {countedRows.length} counted
          </span>
        </div>
        <div className="text-2xl font-extrabold font-mono-num tracking-tight">
          {formatCurrency(settledTotalTwd, displayCurrency, ratesToTwd)}
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-stone-300">
          <span>{t.insights.excludedCount}:</span>
          <span className="font-bold text-amber-300 font-mono-num">
            {excludedCount} rows safely held out
          </span>
        </div>
      </div>

      {/* Who Pays Whom (Simplified Debts) */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-teal-600" />
            {t.insights.whoPaysWhom}
          </h3>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800">
            {debts.transfers.length} transfer{debts.transfers.length === 1 ? '' : 's'}
          </span>
        </div>

        <p className="text-[11px] text-stone-500">{t.insights.singleCurrencyNote}</p>

        {debts.transfers.length === 0 ? (
          <div className="text-xs text-emerald-700 font-semibold py-2">
            {t.insights.noDebts}
          </div>
        ) : (
          <div className="space-y-2">
            {debts.transfers.map((tr, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-1.5 font-bold text-stone-800">
                  <span>{tr.from}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-teal-600" />
                  <span>{tr.to}</span>
                </div>
                <span className="font-mono-num font-extrabold text-teal-800">
                  {formatCurrency(tr.amountTwd, displayCurrency, ratesToTwd)}
                </span>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowTrail((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
        >
          {showTrail ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{showTrail ? t.insights.hideTrail : t.insights.showTrail}</span>
        </button>

        {showTrail && (
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-2.5 text-[11px] font-mono-num text-stone-700 space-y-1 max-h-48 overflow-y-auto">
            {debts.trailSteps.map((step, i) => (
              <div key={i}>{step}</div>
            ))}
          </div>
        )}
      </div>

      {/* Safe-to-Spend & Semester Runway */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-indigo-600" />
            {t.insights.safeToSpend}
          </h3>
          <button
            type="button"
            onClick={() => setEditRunway((v) => !v)}
            className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            {editRunway ? 'Done' : 'Adjust'}
          </button>
        </div>

        <div className="flex items-baseline justify-between">
          <span className="text-xl font-extrabold font-mono-num text-indigo-950">
            {formatCurrency(runway.safeToSpendPerWeekTwd, displayCurrency, ratesToTwd)}
            <span className="text-xs font-medium text-stone-500 font-sans"> / wk</span>
          </span>
          <span className="text-[11px] text-stone-500">
            {runway.weeksRemaining} wks left
          </span>
        </div>
        <p className="text-[11px] text-stone-500 -mt-1">{t.insights.perWeekRemaining}</p>

        {/* Semester Runway Bar */}
        <div className="pt-2 border-t border-stone-100 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-stone-700 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              {t.insights.semesterRunway}
            </span>
            <span
              className={`font-bold font-mono-num ${
                runway.isShortfall ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {t.insights.lastsUntilWeek} {runway.lastsUntilWeek}/{runwayConfig.semesterWeeks}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                runway.isShortfall ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{
                width: `${Math.min(
                  100,
                  Math.round((runway.lastsUntilWeek / runwayConfig.semesterWeeks) * 100)
                )}%`,
              }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-stone-400 font-mono-num">
            <span>Pool: NT${runwayConfig.lumpSumIncomeTwd.toLocaleString()}</span>
            <span>Savings Goal: NT${runwayConfig.savingsGoalTwd.toLocaleString()}</span>
          </div>
        </div>

        {editRunway && (
          <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-2.5 space-y-2 text-[11px]">
            <label className="flex items-center justify-between gap-2">
              <span className="font-medium text-stone-700">Lump-sum aid (TWD):</span>
              <input
                type="number"
                value={runwayConfig.lumpSumIncomeTwd}
                onChange={(e) =>
                  onUpdateRunway({
                    ...runwayConfig,
                    lumpSumIncomeTwd: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-24 bg-white border border-indigo-200 rounded px-2 py-0.5 font-mono-num"
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="font-medium text-stone-700">Savings goal (TWD):</span>
              <input
                type="number"
                value={runwayConfig.savingsGoalTwd}
                onChange={(e) =>
                  onUpdateRunway({
                    ...runwayConfig,
                    savingsGoalTwd: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-24 bg-white border border-indigo-200 rounded px-2 py-0.5 font-mono-num"
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span className="font-medium text-stone-700">Est. weekly burn:</span>
              <input
                type="number"
                value={runwayConfig.weeklyVariableEstimateTwd}
                onChange={(e) =>
                  onUpdateRunway({
                    ...runwayConfig,
                    weeklyVariableEstimateTwd: parseInt(e.target.value, 10) || 1,
                  })
                }
                className="w-24 bg-white border border-indigo-200 rounded px-2 py-0.5 font-mono-num"
              />
            </label>
          </div>
        )}
      </div>

      {/* Category & Event Budget Caps (80% warning / 100% red) */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
          {t.insights.budgetCaps}
        </h3>
        <div className="space-y-2.5">
          {catSummaries.map((s) => {
            const barColor =
              s.state === 'over100'
                ? 'bg-rose-600'
                : s.state === 'warning80'
                  ? 'bg-amber-500'
                  : s.category.barClass;
            return (
              <div key={s.category.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-800 flex items-center gap-1">
                    {lang === 'zh' ? s.category.zh : s.category.en}
                    {s.state !== 'ok' && (
                      <AlertTriangle
                        className={`w-3.5 h-3.5 ${
                          s.state === 'over100' ? 'text-rose-600' : 'text-amber-600'
                        }`}
                      />
                    )}
                  </span>
                  <span className="font-mono-num text-[11px] text-stone-600">
                    NT${s.verifiedTwd.toLocaleString()} / {s.category.capTwd.toLocaleString()} (
                    {s.pctOfCap}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${Math.min(100, s.pctOfCap)}%` }}
                  />
                </div>
                {s.pendingPotentialTwd > 0 && (
                  <div className="text-[10px] text-rose-700 font-medium">
                    +NT${s.pendingPotentialTwd.toLocaleString()} flagged/pending would bring total to
                    NT${(s.verifiedTwd + s.pendingPotentialTwd).toLocaleString()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recurring Bills & Subscriptions */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-2xs space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
          <CalendarClock className="w-4 h-4 text-teal-600" />
          {t.insights.recurringBills}
        </h3>
        <div className="space-y-1.5 text-xs">
          {recurringRows.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between bg-[#FAF9F6] border border-stone-200 rounded-lg px-2.5 py-1.5"
            >
              <div>
                <div className="font-semibold text-stone-800">{r.item}</div>
                <div className="text-[10px] text-stone-500">
                  Renews: <span className="font-mono-num">{r.renewal_date || 'Monthly'}</span>
                </div>
              </div>
              <span className="font-mono-num font-bold text-stone-900">
                NT${computeRowBreakdown(r).totalTwd.toFixed(0)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
