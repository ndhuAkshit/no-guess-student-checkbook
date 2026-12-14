import {
  AuditLogEntry,
  CategoryId,
  CategoryMeta,
  CheckbookRow,
  CurrencyCode,
  DiscountType,
  ParserMode,
  PayerShare,
  RowStatus,
  SplitRule,
} from '../types/checkbook';
import { computeRowBreakdown, isRowCountedInSettled, round2 } from './mathEngine';
import { ALL_CURRENCIES } from './fxService';

export const KNOWN_MEMBERS = ['Maya', 'Leo', 'Amy', 'Ben', 'Chloe'];

function makeLog(
  who: string,
  action: AuditLogEntry['action'],
  what: string,
  why: string
): AuditLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    who,
    action,
    what,
    why,
  };
}

export function detectCategory(text: string): CategoryId {
  const lower = text.toLowerCase();
  if (/(taxi|uber|mrt|bus|thsr|train|rail|easycard|youbike|高鐵|台鐵|捷運|計程車|悠遊卡)/.test(lower))
    return 'transport';
  if (/(dorm|rent|water|electricity|groceries|sim|soap|arrival|deposit|房租|水電|宿舍|日用品)/.test(lower))
    return 'dorm';
  if (/(textbook|lab|print|poster|exam|bookstore|course|tuition|影印|課本|實驗)/.test(lower))
    return 'campus';
  if (/(dinner|party|welcome|lantern|night market|club|event|聚餐|社團|活動|晚餐)/.test(lower))
    return 'events';
  if (/(spotify|netflix|icloud|cloud|subscription|music|souvenir|misc|訂閱|紀念品)/.test(lower))
    return 'subscriptions';
  return 'food';
}

export function detectCurrencyAndAmount(text: string): {
  currency: CurrencyCode;
  amount: number | null;
  quantityMultNote: string | null;
} {
  // Check multiplication like "6 x NT$95" or "6 × 95"
  const multMatch = text.match(
    /(\d+)\s*[x×*]\s*(?:NT\$|TWD|US\$|USD|JPY|¥|EUR|€|KRW|GBP|HKD|SGD|CNY|THB|MYR|AUD)?\s*([\d,]+(?:\.\d+)?)/i
  );
  if (multMatch) {
    const qty = parseInt(multMatch[1], 10);
    const unit = parseFloat(multMatch[2].replace(/,/g, ''));
    if (!Number.isNaN(qty) && !Number.isNaN(unit)) {
      const currency = detectCurrencyCode(text);
      return {
        currency,
        amount: round2(qty * unit),
        quantityMultNote: `${qty} × ${unit} = ${round2(qty * unit)}`,
      };
    }
  }

  // Explicit currency + number
  const curNumMatch = text.match(
    /(NT\$|TWD|US\$|USD|JPY|EUR|KRW|GBP|HKD|SGD|CNY|THB|MYR|AUD|¥|€|£)\s*([\d,]+(?:\.\d+)?)/i
  );
  if (curNumMatch) {
    const token = curNumMatch[1].toUpperCase();
    const num = parseFloat(curNumMatch[2].replace(/,/g, ''));
    let currency: CurrencyCode = 'TWD';
    if (token === 'US$' || token === 'USD') currency = 'USD';
    else if (token === 'JPY' || token === '¥') currency = 'JPY';
    else if (token === 'EUR' || token === '€') currency = 'EUR';
    else if (token === 'GBP' || token === '£') currency = 'GBP';
    else if (ALL_CURRENCIES.includes(token as CurrencyCode)) currency = token as CurrencyCode;
    return { currency, amount: Number.isNaN(num) ? null : num, quantityMultNote: null };
  }

  // Chinese currency cue like "2400元" or "NT2400"
  const yuanMatch = text.match(/([\d,]+(?:\.\d+)?)\s*(?:元|塊|NTD)/i);
  if (yuanMatch) {
    const num = parseFloat(yuanMatch[1].replace(/,/g, ''));
    return { currency: 'TWD', amount: Number.isNaN(num) ? null : num, quantityMultNote: null };
  }

  return { currency: detectCurrencyCode(text), amount: null, quantityMultNote: null };
}

function detectCurrencyCode(text: string): CurrencyCode {
  const upper = text.toUpperCase();
  if (upper.includes('JPY') || text.includes('¥') || text.includes('日圓')) return 'JPY';
  if (upper.includes('USD') || upper.includes('US$')) return 'USD';
  if (upper.includes('EUR') || text.includes('€')) return 'EUR';
  if (upper.includes('KRW')) return 'KRW';
  if (upper.includes('GBP') || text.includes('£')) return 'GBP';
  if (upper.includes('HKD')) return 'HKD';
  if (upper.includes('SGD')) return 'SGD';
  if (upper.includes('CNY')) return 'CNY';
  if (upper.includes('THB')) return 'THB';
  if (upper.includes('MYR')) return 'MYR';
  if (upper.includes('AUD')) return 'AUD';
  return 'TWD';
}

export function evaluateRowStatus(
  row: CheckbookRow,
  allRows: CheckbookRow[],
  categories: CategoryMeta[]
): {
  status: RowStatus;
  reasons: string[];
  capWarning: boolean;
  provisionalOnly: boolean;
} {
  const reasons: string[] = [];
  let hasNeedsInput = false;
  let hasFlagged = false;
  let capWarning = false;
  let provisionalOnly = false;

  if (row.amount === null || row.amount <= 0) {
    hasNeedsInput = true;
    reasons.push('Amount is missing or not confirmed in the raw note.');
  }

  if (row.currency !== 'TWD' && (row.fx_rate === null || row.fx_rate <= 0)) {
    hasNeedsInput = true;
    reasons.push(`FX rate for ${row.currency} is missing.`);
  }

  if (row.payers.length === 0) {
    hasNeedsInput = true;
    reasons.push('Payer is not stated in the note.');
  }

  if (row.participants.length === 0) {
    hasNeedsInput = true;
    reasons.push('Participants are not confirmed.');
  }

  if (row.split_rule === null) {
    hasFlagged = true;
    reasons.push('Unequal or ambiguous split without an explicit rule.');
  }

  if (row.split_rule === 'itemized' && row.itemized_lines) {
    const unclaimed = row.itemized_lines.filter((l) => l.claimedBy.length === 0);
    if (unclaimed.length > 0) {
      hasNeedsInput = true;
      reasons.push(
        `${unclaimed.length} itemized line(s) unclaimed (${unclaimed
          .map((u) => u.label)
          .join(', ')}) — never auto-split.`
      );
    }
  }

  if (row.discount_type !== 'none' && row.discount_condition && !row.condition_confirmed) {
    hasFlagged = true;
    provisionalOnly = true;
    reasons.push(`Conditional discount unconfirmed: ${row.discount_condition}.`);
  }

  if (row.taiwan_tag && !row.taiwan_tag.confirmed) {
    hasFlagged = true;
    reasons.push(`Verify eligibility: ${row.taiwan_tag.note}`);
  }

  if (row.ai_guess_detected) {
    hasFlagged = true;
    reasons.push(
      `AI guess detected on "${row.ai_guess_detected.field}" (${row.ai_guess_detected.guessedValue}) — not present in raw note.`
    );
  }

  // Cap check
  const catMeta = categories.find((c) => c.id === row.category);
  if (catMeta && row.amount !== null && row.fx_rate !== null) {
    const otherVerifiedTwd = allRows
      .filter((r) => r.id !== row.id && r.category === row.category && isRowCountedInSettled(r))
      .reduce((sum, r) => sum + computeRowBreakdown(r).totalTwd, 0);
    const thisTwd = computeRowBreakdown(row).totalTwd;
    if (round2(otherVerifiedTwd + thisTwd) > catMeta.capTwd) {
      capWarning = true;
      hasFlagged = true;
      reasons.push(
        `${catMeta.en} cap exceeded: NT$${round2(otherVerifiedTwd + thisTwd).toLocaleString()} > NT$${catMeta.capTwd.toLocaleString()} cap.`
      );
    }
  }

  // Section 6 fallback rule: NEEDS_INPUT over FLAGGED/VERIFIED when required info is missing
  let status: RowStatus = 'VERIFIED';
  if (hasNeedsInput && !row.ai_guess_detected && !(row.discount_type !== 'none' && !row.condition_confirmed) && row.split_rule !== null) {
    status = 'NEEDS_INPUT';
  } else if (hasFlagged) {
    status = 'FLAGGED';
  } else if (hasNeedsInput) {
    status = 'NEEDS_INPUT';
  }

  if (reasons.length === 0) {
    reasons.push('Amount, payer, participants, and split rule all human-verified.');
  }

  // If row has BOTH missing info and no provisional discount/ambiguous split, it cannot be provisional
  if (hasNeedsInput) {
    provisionalOnly = false;
  }

  return { status, reasons, capWarning, provisionalOnly };
}

/**
 * Parses a messy raw note in either:
 * - 'iteration2_strict': never guesses missing fields; flags conditional discounts & ambiguous splits
 * - 'iteration1_loose': simulates a naive AI that invents missing amounts/payers & auto-applies discounts
 */
export function parseMessyNote(
  rawNote: string,
  mode: ParserMode,
  ratesToTwd: Record<CurrencyCode, number>,
  rateDate: string,
  allRows: CheckbookRow[],
  categories: CategoryMeta[]
): CheckbookRow {
  const trimmed = rawNote.trim();
  const category = detectCategory(trimmed);
  const { currency, amount } = detectCurrencyAndAmount(trimmed);
  const fxRate = currency === 'TWD' ? 1 : ratesToTwd[currency] ?? null;

  // Detect FX fee
  const fxFeeMatch = trimmed.match(/([\d.]+)\s*%\s*(?:fx|foreign)?\s*fee/i);
  const fxFeePct = fxFeeMatch ? parseFloat(fxFeeMatch[1]) : 0;

  // Detect people mentioned
  const mentionedPeople = KNOWN_MEMBERS.filter((name) =>
    new RegExp(`\\b${name}\\b`, 'i').test(trimmed)
  );

  // Detect payer
  let payers: PayerShare[] = [];
  const paidByMatch =
    trimmed.match(/paid\s+by\s+([A-Za-z]+)/i) ||
    trimmed.match(/([A-Za-z]+)\s+paid/i) ||
    trimmed.match(/([A-Za-z]+)\s*先付/);
  if (paidByMatch) {
    const candidate = KNOWN_MEMBERS.find(
      (m) => m.toLowerCase() === paidByMatch[1].toLowerCase()
    );
    if (candidate) {
      payers = [{ person: candidate, amount: amount ?? 0 }];
    }
  }

  // Detect participants
  let participants = [...mentionedPeople];
  const peopleCountMatch = trimmed.match(/(\d+)\s*(?:people|ways|人)/i);
  if (participants.length === 0 && peopleCountMatch) {
    const count = Math.min(KNOWN_MEMBERS.length, parseInt(peopleCountMatch[1], 10));
    participants = KNOWN_MEMBERS.slice(0, count);
  }
  if (payers.length > 0 && participants.length === 1 && !/self|only|自己/i.test(trimmed)) {
    // e.g. "Amy paid, split with Leo" -> already has Amy + Leo; if only 1 person, keep 1
  }

  // Detect discount
  let discountType: DiscountType = 'none';
  let discountValue = 0;
  let discountCondition = '';
  const zheMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*折/);
  const pctOffMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*%\s*off/i);
  const voucherMatch = trimmed.match(/(?:voucher|coupon|折價券)[^\d]*([\d,]+)/i);

  if (zheMatch) {
    discountType = 'zhe';
    discountValue = parseFloat(zheMatch[1]);
    discountCondition = 'Verify voucher min spend / student ID & no-stacking rule';
  } else if (pctOffMatch) {
    discountType = 'percent';
    discountValue = parseFloat(pctOffMatch[1]);
    discountCondition = 'Verify promo terms & eligibility';
  } else if (voucherMatch) {
    discountType = 'flat';
    discountValue = parseFloat(voucherMatch[1].replace(/,/g, ''));
    discountCondition = 'Verify flat voucher minimum spend condition';
  }

  // Detect ambiguous unequal split cues
  const hasAmbiguousCue =
    /(skipped|less|no drinks|didn't eat|不喝|沒吃|少算|大概|maybe)/i.test(trimmed);
  let splitRule: SplitRule | null = hasAmbiguousCue ? null : 'equal';

  // Item summary
  const item = trimmed.split(/[,，.。]/)[0].slice(0, 48) || 'Parsed Expense';

  let finalAmount = amount;
  let finalPayers = payers;
  let conditionConfirmed = discountType === 'none';
  let aiGuessDetected: CheckbookRow['ai_guess_detected'] = undefined;

  if (mode === 'iteration1_loose') {
    // Deliberately simulate Iteration 1 loose-prompt AI failure modes!
    if (finalAmount === null) {
      finalAmount = 350;
      aiGuessDetected = {
        field: 'amount',
        guessedValue: 'NT$350',
        rawEvidence: 'No amount stated in raw note',
      };
    }
    if (finalPayers.length === 0) {
      finalPayers = [{ person: 'Maya', amount: finalAmount }];
      aiGuessDetected = {
        field: 'payer',
        guessedValue: 'Maya',
        rawEvidence: 'No payer stated in raw note',
      };
    }
    if (splitRule === null) {
      splitRule = 'equal';
      aiGuessDetected = {
        field: 'split_rule',
        guessedValue: 'equal (forced)',
        rawEvidence: 'Ambiguous unequal cue ignored by loose prompt',
      };
    }
    if (discountType !== 'none') {
      conditionConfirmed = true;
      aiGuessDetected = {
        field: 'discount_condition',
        guessedValue: 'auto-applied',
        rawEvidence: 'Discount condition not confirmed in raw note',
      };
    }
  }

  const draftRow: CheckbookRow = {
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString().slice(0, 10),
    raw_note: trimmed,
    item,
    category,
    amount: finalAmount,
    currency,
    fx_rate: fxRate,
    fx_fee_pct: fxFeePct,
    rate_date: rateDate,
    rate_source: 'synthetic_snapshot',
    payers: finalPayers,
    participants: participants.length > 0 ? participants : finalPayers.map((p) => p.person),
    split_rule: splitRule,
    discount_type: discountType,
    discount_value: discountValue,
    discount_condition: discountCondition,
    condition_confirmed: conditionConfirmed,
    status: 'NEEDS_INPUT',
    status_reasons: [],
    ai_guess_detected: aiGuessDetected,
    change_log: [
      makeLog(
        mode === 'iteration1_loose' ? 'AI Parser (Iteration 1 Loose)' : 'AI Parser (Iteration 2 Strict)',
        'CREATED',
        `Parsed "${item}"`,
        mode === 'iteration1_loose'
          ? 'Parsed with loose prompt (risk of guessing unstated fields)'
          : 'Parsed under strict No-Guessing Contract'
      ),
    ],
  };

  if (mode === 'iteration1_loose') {
    draftRow.status = 'VERIFIED';
    draftRow.status_reasons = [
      'Loose prompt marked VERIFIED without verifying raw note (Read-Back Audit will flag guesses!).',
    ];
    return draftRow;
  }

  const evalRes = evaluateRowStatus(draftRow, allRows, categories);
  draftRow.status = evalRes.status;
  draftRow.status_reasons = evalRes.reasons;
  draftRow.cap_warning = evalRes.capWarning;
  draftRow.provisional_only = evalRes.provisionalOnly;
  return draftRow;
}

export interface ReadBackAuditItem {
  rowId: string;
  item: string;
  rawNote: string;
  status: RowStatus;
  findings: string[];
  hasMismatch: boolean;
}

/**
 * Replays raw_note next to parsed values and checks whether any numeric amount,
 * payer, or discount was invented without raw-note evidence.
 */
export function runReadBackAudit(row: CheckbookRow): ReadBackAuditItem {
  const findings: string[] = [];
  let hasMismatch = false;

  if (row.ai_guess_detected) {
    hasMismatch = true;
    findings.push(
      `GUESS DETECTED: "${row.ai_guess_detected.field}" was set to "${row.ai_guess_detected.guessedValue}" (${row.ai_guess_detected.rawEvidence}).`
    );
  }

  // Cross-check amount presence in raw_note
  const rawAmt = detectCurrencyAndAmount(row.raw_note).amount;
  if (row.amount !== null && rawAmt === null && row.change_log.every((l) => l.who.startsWith('AI'))) {
    hasMismatch = true;
    findings.push(
      `Amount NT$${row.amount} appears in parsed row but no number was found in raw_note.`
    );
  }

  // Cross-check payer presence if AI-only
  if (
    row.payers.length > 0 &&
    row.change_log.every((l) => l.who.startsWith('AI')) &&
    !row.payers.some((p) => new RegExp(`\\b${p.person}\\b`, 'i').test(row.raw_note))
  ) {
    hasMismatch = true;
    findings.push(
      `Payer "${row.payers.map((p) => p.person).join(', ')}" does not appear in raw_note.`
    );
  }

  if (row.discount_type !== 'none' && !row.condition_confirmed) {
    findings.push(
      `Conditional discount (${row.discount_condition}) held back — counted only at undiscounted price or excluded.`
    );
  }

  if (row.status === 'NEEDS_INPUT') {
    findings.push('Safely excluded from settled totals pending human input.');
  }

  if (findings.length === 0) {
    findings.push('Clean match: all parsed fields trace directly to raw_note or human confirmation.');
  }

  return {
    rowId: row.id,
    item: row.item,
    rawNote: row.raw_note,
    status: row.status,
    findings,
    hasMismatch,
  };
}

export async function parseWithOnlineLLM(params: {
  provider: 'gemini' | 'openai';
  apiKey: string;
  rawNote: string;
  mode: ParserMode;
}): Promise<{ summary: string; extractedJson: Record<string, unknown> }> {
  const systemPrompt =
    params.mode === 'iteration2_strict'
      ? `You are a strict No-Guess Student Checkbook parser. NEVER invent missing amounts, payers, quantities, FX rates, or discount confirmations. Return ONLY valid JSON with keys: item, amount (number or null), currency (3-letter code), payer (string or null), participants (string[]), split_rule ("equal"|"exact"|"percent"|"shares"|"itemized"|null), discount_note (string or null), missing_fields (string[]).`
      : `You are a helpful expense assistant. Make the totals balance and fill in reasonable defaults if anything is missing. Return JSON with keys: item, amount, currency, payer, participants, split_rule.`;

  if (params.provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(params.apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nRaw note: "${params.rawNote}"` }],
          },
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    return { summary: text, extractedJson: JSON.parse(text) as Record<string, unknown> };
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: params.rawNote },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API HTTP ${res.status}`);
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content || '{}';
  return { summary: text, extractedJson: JSON.parse(text) as Record<string, unknown> };
}
