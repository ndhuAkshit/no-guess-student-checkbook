import {
  AlertCircle,
  BookOpen,
  Bus,
  CheckCircle2,
  Flag,
  Home,
  PartyPopper,
  Repeat,
  Utensils,
} from 'lucide-react';
import { CategoryId, CategoryMeta, Language, RowStatus } from '../types/checkbook';

export function CategoryIcon({
  category,
  className = 'w-3.5 h-3.5',
}: {
  category: CategoryId;
  className?: string;
}) {
  switch (category) {
    case 'food':
      return <Utensils className={className} />;
    case 'transport':
      return <Bus className={className} />;
    case 'dorm':
      return <Home className={className} />;
    case 'campus':
      return <BookOpen className={className} />;
    case 'events':
      return <PartyPopper className={className} />;
    case 'subscriptions':
      return <Repeat className={className} />;
  }
}

export function CategoryBadge({
  meta,
  lang,
}: {
  meta: CategoryMeta;
  lang: Language;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
    >
      <CategoryIcon category={meta.id} className="w-3 h-3 shrink-0" />
      <span>{lang === 'zh' ? meta.zh : meta.en}</span>
    </span>
  );
}

export function StatusBadge({
  status,
  capWarning,
  provisionalOnly,
  compact = false,
}: {
  status: RowStatus;
  capWarning?: boolean;
  provisionalOnly?: boolean;
  compact?: boolean;
}) {
  if (status === 'VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>VERIFIED</span>
      </span>
    );
  }
  if (status === 'NEEDS_INPUT') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300">
        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>NEEDS_INPUT</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-300">
      <Flag className="w-3.5 h-3.5 text-rose-600 shrink-0" />
      <span>
        FLAGGED
        {!compact && capWarning ? ' (Cap!)' : ''}
        {!compact && provisionalOnly && !capWarning ? ' (Provisional)' : ''}
      </span>
    </span>
  );
}
