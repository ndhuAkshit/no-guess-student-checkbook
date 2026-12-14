import {
  CategoryMeta,
  CheckbookRow,
  CurrencyCode,
  RunwayConfig,
} from '../types/checkbook';

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export interface RowFinancialBreakdown {
  originalAmount: number;
  discountAmount: number;
  afterDiscountOriginal: number;
  effectiveOriginal: number; // respects provisional_only (uses original undiscounted price)
  fxRate: number;
  baseTwd: number;
  fxFeeTwd: number;
  totalTwd: number;
  countedInSettled: boolean;
  perPersonSharesTwd: Record<string, number>;
  paidByPersonTwd: Record<string, number>;
  roundingNote: string | null;
}

/**
 * Distributes `totalCents` across `weights` using the largest-remainder method
 * so shares always sum to the exact total without losing or inventing cents.
 */
export function distributeWithCentRule(
  totalAmount: number,
  members: string[],
  weights?: Record<string, number>
): { shares: Record<string, number>; roundingNote: string | null } {
  const shares: Record<string, number> = {};
  if (members.length === 0) return { shares, roundingNote: null };

  const totalCents = Math.round(totalAmount * 100);
  const effectiveWeights = members.map((m) =>
    weights && typeof weights[m] === 'number' && weights[m] >= 0 ? weights[m] : 1
  );
  const weightSum = effectiveWeights.reduce((a, b) => a + b, 0);

  if (weightSum <= 0) {
    members.forEach((m) => {
      shares[m] = 0;
    });
    return { shares, roundingNote: null };
  }

  const rawCents = effectiveWeights.map((w) => (totalCents * w) / weightSum);
  const floorCents = rawCents.map((c) => Math.floor(c));
  let remainder = totalCents - floorCents.reduce((a, b) => a + b, 0);

  const remainders = rawCents
    .map((c, idx) => ({ idx, rem: c - floorCents[idx] }))
    .sort((a, b) => b.rem - a.rem);

  let extraAllocated = 0;
  for (let i = 0; i < remainders.length && remainder > 0; i++) {
    floorCents[remainders[i].idx] += 1;
    remainder -= 1;
    extraAllocated += 1;
  }

  members.forEach((m, idx) => {
    shares[m] = round2(floorCents[idx] / 100);
  });

  const roundingNote =
    extraAllocated > 0
      ? `1-cent rounding rule: +NT$0.01 assigned to first ${extraAllocated} participant(s) by largest remainder so shares sum exactly to NT$${round2(totalCents / 100).toFixed(2)}.`
      : null;

  return { shares, roundingNote };
}

export function isRowCountedInSettled(row: CheckbookRow): boolean {
  if (row.status === 'VERIFIED') return true;
  // Section 6: conditional discount not confirmed -> counted ONLY at undiscounted price, marked provisional
  // OR cap warning on an otherwise verified row -> counted if verified, warning stays visible
  if (row.status === 'FLAGGED' && row.provisional_only && row.amount !== null && row.payers.length > 0 && row.split_rule !== null) {
    return true;
  }
  return false;
}

export function computeRowBreakdown(row: CheckbookRow): RowFinancialBreakdown {
  if (row.amount === null || row.fx_rate === null) {
    return {
      originalAmount: row.amount ?? 0,
      discountAmount: 0,
      afterDiscountOriginal: row.amount ?? 0,
      effectiveOriginal: row.amount ?? 0,
      fxRate: row.fx_rate ?? 1,
      baseTwd: 0,
      fxFeeTwd: 0,
      totalTwd: 0,
      countedInSettled: false,
      perPersonSharesTwd: {},
      paidByPersonTwd: {},
      roundingNote: null,
    };
  }

  const originalAmount = round2(row.amount);
  let discountAmount = 0;

  if (row.discount_type === 'percent' && row.discount_value > 0) {
    discountAmount = round2(originalAmount * (row.discount_value / 100));
  } else if (row.discount_type === 'zhe' && row.discount_value > 0) {
    // e.g. 8折 = 80% price => 20% off; 85折 = 85% price => 15% off
    const multiplier = row.discount_value >= 10 ? row.discount_value / 100 : row.discount_value / 10;
    discountAmount = round2(originalAmount * (1 - multiplier));
  } else if (row.discount_type === 'flat' && row.discount_value > 0) {
    discountAmount = round2(Math.min(originalAmount, row.discount_value));
  }

  const afterDiscountOriginal = round2(Math.max(0, originalAmount - discountAmount));
  // If discount exists with condition and NOT confirmed, use undiscounted price if provisional
  const discountApplied =
    row.discount_type === 'none' || !row.discount_condition || row.condition_confirmed;
  const effectiveOriginal = discountApplied ? afterDiscountOriginal : originalAmount;

  const fxRate = row.currency === 'TWD' ? 1 : row.fx_rate;
  const baseTwd = round2(effectiveOriginal * fxRate);
  const fxFeeTwd = row.currency === 'TWD' ? 0 : round2(baseTwd * (row.fx_fee_pct / 100));
  const totalTwd = round2(baseTwd + fxFeeTwd);

  const countedInSettled = isRowCountedInSettled(row);

  // Payers in TWD
  const paidByPersonTwd: Record<string, number> = {};
  if (row.payers.length > 0) {
    const payerSumOrig = row.payers.reduce((s, p) => s + p.amount, 0);
    if (payerSumOrig > 0) {
      const payerWeights: Record<string, number> = {};
      row.payers.forEach((p) => {
        payerWeights[p.person] = (payerWeights[p.person] || 0) + p.amount;
      });
      const { shares } = distributeWithCentRule(
        totalTwd,
        Object.keys(payerWeights),
        payerWeights
      );
      Object.assign(paidByPersonTwd, shares);
    }
  }

  // Participant shares in TWD
  let perPersonSharesTwd: Record<string, number> = {};
  let roundingNote: string | null = null;

  if (row.participants.length > 0 && row.split_rule) {
    if (row.split_rule === 'equal') {
      const res = distributeWithCentRule(totalTwd, row.participants);
      perPersonSharesTwd = res.shares;
      roundingNote = res.roundingNote;
    } else if (row.split_rule === 'shares' && row.share_weights) {
      const res = distributeWithCentRule(totalTwd, row.participants, row.share_weights);
      perPersonSharesTwd = res.shares;
      roundingNote = res.roundingNote;
    } else if (row.split_rule === 'percent' && row.percent_splits) {
      const res = distributeWithCentRule(totalTwd, row.participants, row.percent_splits);
      perPersonSharesTwd = res.shares;
      roundingNote = res.roundingNote;
    } else if (row.split_rule === 'exact' && row.exact_splits) {
      const res = distributeWithCentRule(totalTwd, row.participants, row.exact_splits);
      perPersonSharesTwd = res.shares;
      roundingNote = res.roundingNote;
    } else if (row.split_rule === 'itemized' && row.itemized_lines) {
      const rawPersonTotals: Record<string, number> = {};
      row.participants.forEach((p) => {
        rawPersonTotals[p] = 0;
      });
      const notes: string[] = [];
      row.itemized_lines.forEach((line) => {
        if (line.claimedBy.length > 0) {
          const lineTwd = round2(
            line.amount * fxRate * (1 + (row.currency === 'TWD' ? 0 : row.fx_fee_pct / 100))
          );
          const res = distributeWithCentRule(lineTwd, line.claimedBy);
          Object.entries(res.shares).forEach(([person, share]) => {
            rawPersonTotals[person] = round2((rawPersonTotals[person] || 0) + share);
          });
          if (res.roundingNote) notes.push(`${line.label}: ${res.roundingNote}`);
        }
      });
      perPersonSharesTwd = rawPersonTotals;
      roundingNote = notes.length > 0 ? notes[0] : null;
    }
  }

  return {
    originalAmount,
    discountAmount,
    afterDiscountOriginal,
    effectiveOriginal,
    fxRate,
    baseTwd,
    fxFeeTwd,
    totalTwd,
    countedInSettled,
    perPersonSharesTwd,
    paidByPersonTwd,
    roundingNote,
  };
}

export interface SettlementTransfer {
  from: string;
  to: string;
  amountTwd: number;
}

export interface SimplifiedDebtsResult {
  balances: Array<{ person: string; paidTwd: number; owedTwd: number; netTwd: number }>;
  transfers: SettlementTransfer[];
  trailSteps: string[];
}

/**
 * Computes net balances across all counted rows and produces minimum-transfer
 * settlement instructions with a complete visible arithmetic trail.
 */
export function simplifyDebts(rows: CheckbookRow[]): SimplifiedDebtsResult {
  const paidMap: Record<string, number> = {};
  const owedMap: Record<string, number> = {};
  const trailSteps: string[] = [];

  const countedRows = rows.filter(isRowCountedInSettled);

  countedRows.forEach((row) => {
    const b = computeRowBreakdown(row);
    Object.entries(b.paidByPersonTwd).forEach(([person, amt]) => {
      paidMap[person] = round2((paidMap[person] || 0) + amt);
    });
    Object.entries(b.perPersonSharesTwd).forEach(([person, amt]) => {
      owedMap[person] = round2((owedMap[person] || 0) + amt);
    });
  });

  const allPeople = Array.from(new Set([...Object.keys(paidMap), ...Object.keys(owedMap)])).sort();

  const balances = allPeople.map((person) => {
    const paidTwd = round2(paidMap[person] || 0);
    const owedTwd = round2(owedMap[person] || 0);
    const netTwd = round2(paidTwd - owedTwd);
    trailSteps.push(
      `${person}: paid NT$${paidTwd.toFixed(2)} − share NT$${owedTwd.toFixed(2)} = ${netTwd >= 0 ? '+' : ''}NT$${netTwd.toFixed(2)}`
    );
    return { person, paidTwd, owedTwd, netTwd };
  });

  const debtors = balances
    .filter((b) => b.netTwd < -0.005)
    .map((b) => ({ person: b.person, amount: Math.abs(b.netTwd) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.netTwd > 0.005)
    .map((b) => ({ person: b.person, amount: b.netTwd }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferAmt = round2(Math.min(debtor.amount, creditor.amount));

    if (transferAmt > 0.005) {
      transfers.push({
        from: debtor.person,
        to: creditor.person,
        amountTwd: transferAmt,
      });
      trailSteps.push(
        `Match ${debtor.person} (owes NT$${debtor.amount.toFixed(2)}) → ${creditor.person} (owed NT$${creditor.amount.toFixed(2)}): transfer NT$${transferAmt.toFixed(2)}`
      );
    }

    debtor.amount = round2(debtor.amount - transferAmt);
    creditor.amount = round2(creditor.amount - transferAmt);

    if (debtor.amount <= 0.005) i++;
    if (creditor.amount <= 0.005) j++;
  }

  return { balances, transfers, trailSteps };
}

export interface CategorySpendSummary {
  category: CategoryMeta;
  verifiedTwd: number;
  pendingPotentialTwd: number;
  pctOfCap: number;
  state: 'ok' | 'warning80' | 'over100';
}

export function computeCategorySummaries(
  rows: CheckbookRow[],
  categories: CategoryMeta[]
): CategorySpendSummary[] {
  return categories.map((cat) => {
    const catRows = rows.filter((r) => r.category === cat.id);
    const verifiedTwd = round2(
      catRows
        .filter(isRowCountedInSettled)
        .reduce((sum, r) => sum + computeRowBreakdown(r).totalTwd, 0)
    );
    const pendingPotentialTwd = round2(
      catRows
        .filter((r) => !isRowCountedInSettled(r) && r.amount !== null && r.fx_rate !== null)
        .reduce((sum, r) => sum + computeRowBreakdown(r).totalTwd, 0)
    );
    const pctOfCap = cat.capTwd > 0 ? round2((verifiedTwd / cat.capTwd) * 100) : 0;
    const state: 'ok' | 'warning80' | 'over100' =
      pctOfCap >= 100 ? 'over100' : pctOfCap >= 80 ? 'warning80' : 'ok';

    return {
      category: cat,
      verifiedTwd,
      pendingPotentialTwd,
      pctOfCap,
      state,
    };
  });
}

export interface RunwaySummary {
  confirmedSpendTwd: number;
  recurringBillsTwd: number;
  remainingPoolTwd: number;
  weeksRemaining: number;
  safeToSpendPerWeekTwd: number;
  lastsUntilWeek: number;
  isShortfall: boolean;
}

export function computeRunwayAndSafeToSpend(
  rows: CheckbookRow[],
  config: RunwayConfig
): RunwaySummary {
  const counted = rows.filter(isRowCountedInSettled);
  const confirmedSpendTwd = round2(
    counted.reduce((sum, r) => sum + computeRowBreakdown(r).totalTwd, 0)
  );
  const recurringBillsTwd = round2(
    counted
      .filter((r) => r.is_recurring)
      .reduce((sum, r) => sum + computeRowBreakdown(r).totalTwd, 0)
  );

  // Remaining lump sum after confirmed spending & savings goal
  const remainingPoolTwd = round2(
    config.lumpSumIncomeTwd - confirmedSpendTwd - config.savingsGoalTwd
  );
  const weeksRemaining = Math.max(1, config.semesterWeeks - config.currentWeek + 1);
  const safeToSpendPerWeekTwd = round2(remainingPoolTwd / weeksRemaining);

  const burnRate = Math.max(1, config.weeklyVariableEstimateTwd);
  const extraWeeksFunded = Math.floor(Math.max(0, remainingPoolTwd) / burnRate);
  const lastsUntilWeek = Math.min(
    config.semesterWeeks,
    config.currentWeek + extraWeeksFunded - (remainingPoolTwd <= 0 ? 1 : 0)
  );

  return {
    confirmedSpendTwd,
    recurringBillsTwd,
    remainingPoolTwd,
    weeksRemaining,
    safeToSpendPerWeekTwd,
    lastsUntilWeek: Math.max(config.currentWeek, lastsUntilWeek),
    isShortfall: remainingPoolTwd < 0 || lastsUntilWeek < config.semesterWeeks,
  };
}

export function formatCurrency(
  amountTwd: number,
  displayCurrency: CurrencyCode,
  ratesToTwd: Record<CurrencyCode, number>
): string {
  const rate = ratesToTwd[displayCurrency] || 1;
  const converted = displayCurrency === 'TWD' ? amountTwd : amountTwd / rate;
  const decimals = displayCurrency === 'JPY' || displayCurrency === 'KRW' ? 0 : 2;
  const prefix =
    displayCurrency === 'TWD'
      ? 'NT$'
      : displayCurrency === 'USD'
        ? 'US$'
        : displayCurrency === 'JPY'
          ? '¥'
          : displayCurrency === 'EUR'
            ? '€'
            : displayCurrency === 'GBP'
              ? '£'
              : `${displayCurrency} `;
  return `${prefix}${converted.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}
