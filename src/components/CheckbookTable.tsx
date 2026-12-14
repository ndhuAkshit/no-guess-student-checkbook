import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Eye,
  PlaneLanding,
  Repeat,
  Tag,
} from 'lucide-react';
import {
  CategoryMeta,
  CheckbookRow,
  CurrencyCode,
  Language,
} from '../types/checkbook';
import { TRANSLATIONS } from '../i18n/translations';
import { computeRowBreakdown, formatCurrency } from '../utils/mathEngine';
import { CategoryBadge, StatusBadge } from './Badges';

interface CheckbookTableProps {
  lang: Language;
  rows: CheckbookRow[];
  categories: CategoryMeta[];
  displayCurrency: CurrencyCode;
  ratesToTwd: Record<CurrencyCode, number>;
  homeCurrency: CurrencyCode;
  onSelectRow: (row: CheckbookRow) => void;
}

export const CheckbookTable: React.FC<CheckbookTableProps> = ({
  lang,
  rows,
  categories,
  displayCurrency,
  ratesToTwd,
  homeCurrency,
  onSelectRow,
}) => {
  const t = TRANSLATIONS[lang];

  if (rows.length === 0) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
        {t.table.empty}
      </div>
    );
  }

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl shadow-2xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-bold uppercase tracking-wider text-stone-500">
              <th className="py-3 px-4">{t.table.dateItem}</th>
              <th className="py-3 px-3">{t.table.amount}</th>
              <th className="py-3 px-3">{t.table.payerSplit}</th>
              <th className="py-3 px-3">{t.table.status}</th>
              <th className="py-3 px-3 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 text-xs">
            {rows.map((row) => {
              const cat = categories.find((c) => c.id === row.category) || categories[0];
              const b = computeRowBreakdown(row);
              const isExcluded = !b.countedInSettled;
              const homeFeelStr =
                row.amount !== null && row.fx_rate !== null
                  ? formatCurrency(b.totalTwd, homeCurrency, ratesToTwd)
                  : null;

              return (
                <tr
                  key={row.id}
                  onClick={() => onSelectRow(row)}
                  className={`group cursor-pointer transition hover:bg-amber-50/40 ${
                    row.status === 'NEEDS_INPUT'
                      ? 'bg-amber-50/20'
                      : row.status === 'FLAGGED'
                        ? 'bg-rose-50/20'
                        : ''
                  }`}
                >
                  {/* Date & Item + Raw Note */}
                  <td className="py-3 px-4 align-top max-w-[290px]">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-mono-num text-[11px] text-stone-400">
                        {row.date}
                      </span>
                      <CategoryBadge meta={cat} lang={lang} />
                      {row.is_recurring && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          <Repeat className="w-2.5 h-2.5" />
                          {row.renewal_date ? row.renewal_date.slice(5) : 'Recurring'}
                        </span>
                      )}
                      {row.is_arrival_setup && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-semibold">
                          <PlaneLanding className="w-2.5 h-2.5" />
                          Arrival
                        </span>
                      )}
                      {row.taiwan_tag && (
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            row.taiwan_tag.confirmed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          <Tag className="w-2.5 h-2.5" />
                          {row.taiwan_tag.confirmed ? 'TW Verified' : 'VERIFY'}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-stone-900 text-sm leading-snug">
                      {row.item}
                    </div>
                    <div className="text-[11px] text-stone-500 mt-1 line-clamp-1 italic">
                      “{row.raw_note}”
                    </div>
                    {row.ai_guess_detected && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-100/70 px-2 py-0.5 rounded">
                        <AlertTriangle className="w-3 h-3" />
                        AI Guessed: {row.ai_guess_detected.field}
                      </div>
                    )}
                  </td>

                  {/* Amount & Math */}
                  <td className="py-3 px-3 align-top whitespace-nowrap">
                    {row.amount === null ? (
                      <span className="inline-block font-mono-num text-xs font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded">
                        [MISSING]
                      </span>
                    ) : (
                      <div>
                        <div
                          className={`font-mono-num text-sm font-bold ${
                            isExcluded ? 'text-stone-400 line-through' : 'text-stone-900'
                          }`}
                        >
                          {formatCurrency(b.totalTwd, displayCurrency, ratesToTwd)}
                        </div>
                        {row.currency !== 'TWD' && (
                          <div className="font-mono-num text-[11px] text-stone-500">
                            {row.currency} {row.amount.toLocaleString()} × {row.fx_rate}
                            {row.fx_fee_pct > 0 ? ` +${row.fx_fee_pct}%` : ''}
                          </div>
                        )}
                        {displayCurrency === 'TWD' && homeFeelStr && (
                          <div className="text-[11px] text-indigo-600 font-medium">
                            ≈ {homeFeelStr} back home
                          </div>
                        )}
                        {row.discount_type !== 'none' && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            <span>
                              {row.discount_type === 'zhe'
                                ? `${row.discount_value}折`
                                : row.discount_type === 'percent'
                                  ? `${row.discount_value}% off`
                                  : `-NT$${row.discount_value}`}
                            </span>
                            <ArrowRight className="w-2.5 h-2.5" />
                            <span>
                              {row.condition_confirmed ? 'Confirmed' : 'Unconfirmed'}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Payer & Split */}
                  <td className="py-3 px-3 align-top">
                    {row.payers.length === 0 ? (
                      <span className="inline-block text-[11px] font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded">
                        [NO PAYER]
                      </span>
                    ) : (
                      <div className="font-semibold text-stone-800">
                        {row.payers.map((p) =>
                          row.payers.length > 1
                            ? `${p.person} (${p.amount})`
                            : p.person
                        ).join(' + ')}
                      </div>
                    )}
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {row.split_rule ? (
                        <>
                          <span className="capitalize font-medium text-stone-700">
                            {row.split_rule}
                          </span>
                          {row.participants.length > 0 &&
                            ` · ${row.participants.join(', ')}`}
                        </>
                      ) : (
                        <span className="text-rose-700 font-semibold">
                          Ambiguous split rule
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3 px-3 align-top">
                    <StatusBadge
                      status={row.status}
                      capWarning={row.cap_warning}
                      provisionalOnly={row.provisional_only}
                    />
                    <div className="text-[11px] text-stone-500 mt-1 max-w-[220px] leading-snug">
                      {row.status_reasons[0]}
                    </div>
                    <div className="text-[10px] font-medium mt-1">
                      {b.countedInSettled ? (
                        row.provisional_only ? (
                          <span className="text-amber-700">{t.table.provisionalNote}</span>
                        ) : (
                          <span className="text-emerald-700">{t.table.settledNote}</span>
                        )
                      ) : (
                        <span className="text-stone-400">{t.table.excludedNote}</span>
                      )}
                    </div>
                  </td>

                  {/* Action */}
                  <td className="py-3 px-3 align-top text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRow(row);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 group-hover:bg-stone-900 group-hover:text-white text-stone-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t.table.inspect}</span>
                    </button>
                    {row.renewal_date && (
                      <div className="text-[10px] text-stone-400 mt-1 flex items-center justify-end gap-1">
                        <CalendarClock className="w-3 h-3" />
                        {row.renewal_date}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
