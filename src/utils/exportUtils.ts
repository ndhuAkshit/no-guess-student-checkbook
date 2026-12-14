import { CheckbookRow } from '../types/checkbook';
import { computeRowBreakdown, simplifyDebts } from './mathEngine';

function escapeCsvCell(val: string | number | boolean | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function generateCheckbookCsv(rows: CheckbookRow[]): string {
  const headers = [
    'id',
    'date',
    'item',
    'category',
    'status',
    'counted_in_settled',
    'original_amount',
    'currency',
    'fx_rate',
    'fx_fee_pct',
    'rate_date',
    'discount_type',
    'discount_value',
    'discount_condition',
    'condition_confirmed',
    'total_twd',
    'payers',
    'participants',
    'split_rule',
    'status_reasons',
    'raw_note',
    'audit_log_count',
  ];

  const lines = rows.map((row) => {
    const b = computeRowBreakdown(row);
    const payersStr = row.payers.map((p) => `${p.person}:${p.amount}`).join(' | ');
    const participantsStr = row.participants.join(' | ');
    const reasonsStr = row.status_reasons.join(' ; ');

    return [
      row.id,
      row.date,
      row.item,
      row.category,
      row.status,
      b.countedInSettled,
      row.amount,
      row.currency,
      row.fx_rate,
      row.fx_fee_pct,
      row.rate_date,
      row.discount_type,
      row.discount_value,
      row.discount_condition,
      row.condition_confirmed,
      b.countedInSettled ? b.totalTwd.toFixed(2) : 'EXCLUDED',
      payersStr,
      participantsStr,
      row.split_rule ?? 'UNSTATED',
      reasonsStr,
      row.raw_note,
      row.change_log.length,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...lines].join('\n');
}

export function generateMarkdownSummary(rows: CheckbookRow[], groupName: string): string {
  const verified = rows.filter((r) => r.status === 'VERIFIED');
  const needsInput = rows.filter((r) => r.status === 'NEEDS_INPUT');
  const flagged = rows.filter((r) => r.status === 'FLAGGED');
  const settledTotal = rows
    .filter((r) => computeRowBreakdown(r).countedInSettled)
    .reduce((s, r) => s + computeRowBreakdown(r).totalTwd, 0);
  const debts = simplifyDebts(rows);

  const lines: string[] = [
    `# ${groupName} — No-Guess Student Checkbook Summary`,
    `Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
    '',
    `## Status Overview`,
    `- **VERIFIED**: ${verified.length} rows`,
    `- **NEEDS_INPUT** (excluded): ${needsInput.length} rows`,
    `- **FLAGGED**: ${flagged.length} rows`,
    `- **Settled Group Total (TWD)**: NT$${settledTotal.toFixed(2)}`,
    '',
    `## Simplified Settlement (Who Pays Whom)`,
    ...(debts.transfers.length > 0
      ? debts.transfers.map((t) => `- **${t.from}** pays **${t.to}**: NT$${t.amountTwd.toFixed(2)}`)
      : ['- All verified balances settled.']),
    '',
    `## Excluded / Flagged Rows Requiring Human Confirmation`,
    ...rows
      .filter((r) => r.status !== 'VERIFIED')
      .map(
        (r) =>
          `- [${r.status}] **${r.item}** — ${r.status_reasons.join('; ')} *(Raw: "${r.raw_note}")*`
      ),
  ];

  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
