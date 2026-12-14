import React from 'react';
import { Award, Search, ShieldAlert, Sparkles } from 'lucide-react';
import {
  CategoryId,
  CategoryMeta,
  CheckbookRow,
  CurrencyCode,
  Language,
  RowStatus,
} from '../types/checkbook';
import { TRANSLATIONS } from '../i18n/translations';
import { CategoryIcon } from './Badges';

interface LeftFiltersProps {
  lang: Language;
  rows: CheckbookRow[];
  categories: CategoryMeta[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: RowStatus | 'ALL';
  onStatusFilterChange: (s: RowStatus | 'ALL') => void;
  categoryFilter: CategoryId | 'ALL';
  onCategoryFilterChange: (c: CategoryId | 'ALL') => void;
  personFilter: string | 'ALL';
  onPersonFilterChange: (p: string | 'ALL') => void;
  currencyFilter: CurrencyCode | 'ALL';
  onCurrencyFilterChange: (cur: CurrencyCode | 'ALL') => void;
}

export const LeftFilters: React.FC<LeftFiltersProps> = ({
  lang,
  rows,
  categories,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  personFilter,
  onPersonFilterChange,
  currencyFilter,
  onCurrencyFilterChange,
}) => {
  const t = TRANSLATIONS[lang];

  const verifiedCount = rows.filter((r) => r.status === 'VERIFIED').length;
  const needsCount = rows.filter((r) => r.status === 'NEEDS_INPUT').length;
  const flaggedCount = rows.filter((r) => r.status === 'FLAGGED').length;

  const people = Array.from(
    new Set(
      rows.flatMap((r) => [...r.payers.map((p) => p.person), ...r.participants])
    )
  ).sort();

  const currencies = Array.from(new Set(rows.map((r) => r.currency)));
  const allVerified = rows.length > 0 && verifiedCount === rows.length;

  return (
    <aside className="space-y-4">
      {/* Gentle non-stressful verification badge */}
      <div
        className={`rounded-2xl p-4 border transition ${
          allVerified
            ? 'bg-emerald-50/90 border-emerald-200'
            : 'bg-white border-stone-200/90 shadow-2xs'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
            {allVerified ? (
              <Award className="w-4 h-4 text-emerald-600" />
            ) : (
              <Sparkles className="w-4 h-4 text-teal-600" />
            )}
            {t.filters.verifiedBadgeTitle}
          </span>
          <span className="font-mono-num text-xs font-bold text-stone-800">
            {verifiedCount}/{rows.length}
          </span>
        </div>
        <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
            style={{
              width: `${rows.length > 0 ? Math.round((verifiedCount / rows.length) * 100) : 0}%`,
            }}
          />
        </div>
        <p className="text-[11px] text-stone-500 mt-2 flex items-start gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {allVerified
              ? 'All rows VERIFIED — ready for evidence export!'
              : t.filters.zeroGuesses}
          </span>
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t.filters.searchPlaceholder}
          className="w-full bg-white border border-stone-200 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-400"
        />
      </div>

      {/* Status Filter */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-3.5 shadow-2xs space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {t.filters.status}
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <button
            onClick={() => onStatusFilterChange('ALL')}
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              statusFilter === 'ALL'
                ? 'bg-stone-900 text-white'
                : 'hover:bg-stone-100 text-stone-700'
            }`}
          >
            <span>{t.filters.all}</span>
            <span className="font-mono-num">{rows.length}</span>
          </button>
          <button
            onClick={() => onStatusFilterChange('VERIFIED')}
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              statusFilter === 'VERIFIED'
                ? 'bg-emerald-600 text-white'
                : 'hover:bg-emerald-50 text-emerald-800'
            }`}
          >
            <span>● VERIFIED</span>
            <span className="font-mono-num">{verifiedCount}</span>
          </button>
          <button
            onClick={() => onStatusFilterChange('NEEDS_INPUT')}
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              statusFilter === 'NEEDS_INPUT'
                ? 'bg-amber-500 text-stone-950'
                : 'hover:bg-amber-50 text-amber-800'
            }`}
          >
            <span>◐ NEEDS_INPUT</span>
            <span className="font-mono-num">{needsCount}</span>
          </button>
          <button
            onClick={() => onStatusFilterChange('FLAGGED')}
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              statusFilter === 'FLAGGED'
                ? 'bg-rose-600 text-white'
                : 'hover:bg-rose-50 text-rose-800'
            }`}
          >
            <span>⚑ FLAGGED</span>
            <span className="font-mono-num">{flaggedCount}</span>
          </button>
        </div>
      </div>

      {/* Six Color-Coded Categories */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-3.5 shadow-2xs space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {t.filters.categories}
        </div>
        <div className="space-y-1">
          <button
            onClick={() => onCategoryFilterChange('ALL')}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
              categoryFilter === 'ALL'
                ? 'bg-stone-900 text-white'
                : 'hover:bg-stone-100 text-stone-700'
            }`}
          >
            {t.filters.all}
          </button>
          {categories.map((cat) => {
            const count = rows.filter((r) => r.category === cat.id).length;
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onCategoryFilterChange(cat.id)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition border ${
                  active
                    ? `${cat.bgClass} ${cat.textClass} ${cat.borderClass} font-bold`
                    : 'border-transparent hover:bg-stone-50 text-stone-700'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className={`w-2 h-2 rounded-full ${cat.barClass} shrink-0`} />
                  <CategoryIcon category={cat.id} className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{lang === 'zh' ? cat.zh : cat.en}</span>
                </span>
                <span className="font-mono-num text-[11px] opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* People Filter */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-3.5 shadow-2xs space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {t.filters.people}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onPersonFilterChange('ALL')}
            className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
              personFilter === 'ALL'
                ? 'bg-stone-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {t.filters.all}
          </button>
          {people.map((person) => (
            <button
              key={person}
              onClick={() => onPersonFilterChange(person)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition ${
                personFilter === person
                  ? 'bg-teal-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {person}
            </button>
          ))}
        </div>
      </div>

      {/* Currencies Filter */}
      <div className="bg-white border border-stone-200/90 rounded-2xl p-3.5 shadow-2xs space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-stone-500">
          {t.filters.currencies}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => onCurrencyFilterChange('ALL')}
            className={`px-2 py-0.5 rounded-md text-xs font-semibold cursor-pointer ${
              currencyFilter === 'ALL'
                ? 'bg-stone-900 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {t.filters.all}
          </button>
          {currencies.map((cur) => (
            <button
              key={cur}
              onClick={() => onCurrencyFilterChange(cur)}
              className={`px-2 py-0.5 rounded-md text-xs font-mono-num font-semibold cursor-pointer ${
                currencyFilter === cur
                  ? 'bg-indigo-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
