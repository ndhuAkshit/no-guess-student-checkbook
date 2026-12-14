export type CurrencyCode =
  | 'TWD'
  | 'USD'
  | 'EUR'
  | 'JPY'
  | 'KRW'
  | 'GBP'
  | 'HKD'
  | 'SGD'
  | 'CNY'
  | 'THB'
  | 'MYR'
  | 'AUD';

export type CategoryId =
  | 'food'
  | 'transport'
  | 'dorm'
  | 'campus'
  | 'events'
  | 'subscriptions';

export type RowStatus = 'VERIFIED' | 'NEEDS_INPUT' | 'FLAGGED';

export type SplitRule = 'equal' | 'exact' | 'percent' | 'shares' | 'itemized';

export type DiscountType = 'none' | 'percent' | 'zhe' | 'flat';

export interface PayerShare {
  person: string;
  amount: number; // in original currency (or TWD if amount is in TWD)
}

export interface ItemizedLine {
  id: string;
  label: string;
  amount: number;
  claimedBy: string[]; // empty => unclaimed => forces NEEDS_INPUT
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  who: string;
  action: 'CREATED' | 'EDITED' | 'VERIFIED' | 'FLAGGED' | 'REVERTED' | 'COMMENT';
  what: string;
  why: string;
}

export interface TaiwanVerifyTag {
  tagType: 'rail' | 'thsr' | 'isic' | 'easycard' | 'arrival';
  confirmed: boolean;
  hasStudentIdStamp?: boolean;
  hasEnrollmentCert?: boolean;
  hasIsicAndPassport?: boolean;
  stackingConflict?: boolean;
  note: string;
}

export interface CheckbookRow {
  id: string;
  date: string;
  raw_note: string; // Never overwritten!
  item: string;
  category: CategoryId;
  amount: number | null; // null if missing in raw note
  currency: CurrencyCode;
  fx_rate: number | null; // TWD per 1 unit of currency (1 for TWD)
  fx_fee_pct: number; // e.g., 1.5 for 1.5%
  rate_date: string;
  rate_source: 'synthetic_snapshot' | 'live_online';

  payers: PayerShare[]; // empty if unstated
  participants: string[];
  split_rule: SplitRule | null; // null if ambiguous/unstated
  exact_splits?: Record<string, number>;
  percent_splits?: Record<string, number>;
  share_weights?: Record<string, number>;
  itemized_lines?: ItemizedLine[];

  discount_type: DiscountType;
  discount_value: number; // e.g., 8 for 8折, 15 for 15%, 100 for NT$100 flat
  discount_condition: string; // e.g. "Min spend NT$2,500"
  condition_confirmed: boolean;

  is_recurring?: boolean;
  renewal_date?: string;
  is_arrival_setup?: boolean;
  taiwan_tag?: TaiwanVerifyTag;

  status: RowStatus;
  status_reasons: string[];
  cap_warning?: boolean;
  provisional_only?: boolean; // e.g. conditional discount counted at undiscounted price
  ai_guess_detected?: {
    field: string;
    guessedValue: string;
    rawEvidence: string;
  };
  change_log: AuditLogEntry[];
}

export interface CategoryMeta {
  id: CategoryId;
  en: string;
  zh: string;
  capTwd: number;
  colorHex: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  barClass: string;
}

export interface FxRateSnapshot {
  date: string;
  sourceName: string;
  sourceUrl: string;
  isLive: boolean;
  ratesToTwd: Record<CurrencyCode, number>;
}

export interface VerifySourceItem {
  id: string;
  ruleEn: string;
  ruleZh: string;
  officialSourceName: string;
  url: string;
  dateChecked: string;
  summaryEn: string;
  summaryZh: string;
}

export interface RunwayConfig {
  lumpSumIncomeTwd: number;
  semesterWeeks: number;
  currentWeek: number;
  savingsGoalTwd: number;
  emergencyJarTwd: number;
  weeklyVariableEstimateTwd: number;
}

export interface IterationLogEntry {
  id: string;
  rowLabel: string;
  iteration1Behavior: string;
  guessFound: string;
  iteration2Behavior: string;
  reasonForChange: string;
  passed: boolean;
}

export interface EventTaskItem {
  id: string;
  title: string;
  assignee: string;
  done: boolean;
  brings?: string;
}

export interface RsvpMember {
  name: string;
  status: 'Going' | 'Pending' | 'CantMakeIt';
  role: string;
}

export interface TextbookDeadline {
  id: string;
  title: string;
  dueDate: string;
  estimatedTwd: number;
  paid: boolean;
}

export type Language = 'en' | 'zh';
export type ParserMode = 'iteration2_strict' | 'iteration1_loose';
