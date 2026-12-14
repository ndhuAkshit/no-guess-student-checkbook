import { describe, expect, it } from 'vitest';
import { CATEGORY_METAS, DEFAULT_RUNWAY_CONFIG, createSyntheticDataPack } from '../../data/syntheticPack';
import {
  computeCategorySummaries,
  computeRowBreakdown,
  computeRunwayAndSafeToSpend,
  isRowCountedInSettled,
  simplifyDebts,
} from '../mathEngine';
import { SYNTHETIC_FX_SNAPSHOT } from '../fxService';
import { parseMessyNote, runReadBackAudit } from '../parserEngine';

describe('No-Guess Student Checkbook — Section 10 & 11 Verification', () => {
  it('Test 1: Matches hand-checked arithmetic for Item A (TWD) and Item B (JPY + 1.5% FX fee)', () => {
    const pack = createSyntheticDataPack();
    const itemA = pack.find((r) => r.id === 'row-test1-a')!;
    const itemB = pack.find((r) => r.id === 'row-test1-b')!;

    const bA = computeRowBreakdown(itemA);
    expect(itemA.status).toBe('VERIFIED');
    expect(bA.totalTwd).toBe(570);
    expect(bA.perPersonSharesTwd.Maya).toBe(142.5);
    expect(bA.perPersonSharesTwd.Leo).toBe(142.5);
    expect(bA.perPersonSharesTwd.Amy).toBe(142.5);
    expect(bA.perPersonSharesTwd.Ben).toBe(142.5);

    const bB = computeRowBreakdown(itemB);
    expect(itemB.status).toBe('VERIFIED');
    expect(bB.baseTwd).toBe(1032);
    expect(bB.fxFeeTwd).toBe(15.48);
    expect(bB.totalTwd).toBe(1047.48);
    expect(bB.perPersonSharesTwd.Leo).toBe(349.16);
    expect(bB.perPersonSharesTwd.Maya).toBe(349.16);
    expect(bB.perPersonSharesTwd.Amy).toBe(349.16);
  });

  it('Test 2: Flags unmet 8折 voucher, ambiguous split, and Events cap overrun (NT$5,100 + NT$2,400 > NT$6,000)', () => {
    const pack = createSyntheticDataPack();
    const eventsSummary = computeCategorySummaries(pack, CATEGORY_METAS).find(
      (c) => c.category.id === 'events'
    )!;
    // Verified Events rows sum to NT$5,100 (85% warning)
    expect(eventsSummary.verifiedTwd).toBe(5100);
    expect(eventsSummary.state).toBe('warning80');

    const test2Row = pack.find((r) => r.id === 'row-test2')!;
    expect(test2Row.status).toBe('FLAGGED');
    expect(isRowCountedInSettled(test2Row)).toBe(false);
    expect(test2Row.status_reasons.length).toBe(3);
    expect(eventsSummary.verifiedTwd + test2Row.amount!).toBe(7500);
  });

  it('Test 3: Missing amount or missing payer stays NEEDS_INPUT and excluded from settled totals', () => {
    const pack = createSyntheticDataPack();
    const t3a = parseMessyNote(
      'Taxi back from the station, Amy paid, split with Leo',
      'iteration2_strict',
      SYNTHETIC_FX_SNAPSHOT.ratesToTwd,
      SYNTHETIC_FX_SNAPSHOT.date,
      pack,
      CATEGORY_METAS
    );
    expect(t3a.amount).toBeNull();
    expect(t3a.status).toBe('NEEDS_INPUT');
    expect(isRowCountedInSettled(t3a)).toBe(false);

    const t3b = parseMessyNote(
      'Snacks NT$260 for the club meeting',
      'iteration2_strict',
      SYNTHETIC_FX_SNAPSHOT.ratesToTwd,
      SYNTHETIC_FX_SNAPSHOT.date,
      pack,
      CATEGORY_METAS
    );
    expect(t3b.payers.length).toBe(0);
    expect(t3b.status).toBe('NEEDS_INPUT');
    expect(isRowCountedInSettled(t3b)).toBe(false);
  });

  it('Section 11 Failure & Recovery: Read-Back Audit detects loose-prompt guessed fare', () => {
    const pack = createSyntheticDataPack();
    const looseRow = parseMessyNote(
      'Uber to Hsinchu Science Park visit, Leo paid, split with Ben and Chloe',
      'iteration1_loose',
      SYNTHETIC_FX_SNAPSHOT.ratesToTwd,
      SYNTHETIC_FX_SNAPSHOT.date,
      pack,
      CATEGORY_METAS
    );
    expect(looseRow.amount).not.toBeNull();
    expect(looseRow.ai_guess_detected?.field).toBe('amount');

    const audit = runReadBackAudit(looseRow);
    expect(audit.hasMismatch).toBe(true);
  });

  it('Itemized split & Simplify Debts conserve exact TWD cents', () => {
    const pack = createSyntheticDataPack();
    const unclaimedHotpot = pack.find((r) => r.id === 'row-itemized-unclaimed')!;
    expect(unclaimedHotpot.status).toBe('NEEDS_INPUT');
    expect(isRowCountedInSettled(unclaimedHotpot)).toBe(false);

    const debts = simplifyDebts(pack);
    const netSum = debts.balances.reduce((s, b) => s + b.netTwd, 0);
    expect(Math.abs(netSum)).toBeLessThan(0.05);
    expect(debts.transfers.length).toBeGreaterThan(0);

    const runway = computeRunwayAndSafeToSpend(pack, DEFAULT_RUNWAY_CONFIG);
    expect(runway.weeksRemaining).toBe(13);
    expect(runway.safeToSpendPerWeekTwd).toBeGreaterThan(0);
  });
});
