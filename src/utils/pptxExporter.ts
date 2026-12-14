import type PptxGenJS from 'pptxgenjs';
import { CategoryMeta, CheckbookRow } from '../types/checkbook';
import {
  computeCategorySummaries,
  computeRowBreakdown,
  isRowCountedInSettled,
  simplifyDebts,
} from './mathEngine';

export async function exportCheckbookPptx(
  groupName: string,
  rows: CheckbookRow[],
  categories: CategoryMeta[]
): Promise<void> {
  const { default: PptxGen } = await import('pptxgenjs');
  const pptx = new PptxGen();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'No-Guess Student Checkbook';
  pptx.title = `${groupName} — No-Guess Student Checkbook`;

  const BG = 'FAF9F6';
  const DARK = '1C1917';
  const MUTED = '57534E';
  const TEAL = '0F766E';
  const GREEN = '059669';
  const AMBER = 'D97706';
  const ROSE = 'E11D48';
  const CARD = 'FFFFFF';
  const BORDER = 'E7E5E4';

  const verifiedCount = rows.filter((r) => r.status === 'VERIFIED').length;
  const needsInputCount = rows.filter((r) => r.status === 'NEEDS_INPUT').length;
  const flaggedCount = rows.filter((r) => r.status === 'FLAGGED').length;
  const settledTotal = rows
    .filter(isRowCountedInSettled)
    .reduce((s, r) => s + computeRowBreakdown(r).totalTwd, 0);
  const debts = simplifyDebts(rows);
  const catSummaries = computeCategorySummaries(rows, categories);

  const addFooter = (slide: PptxGenJS.Slide, num: number) => {
    slide.addText(`No-Guess Student Checkbook · ${groupName} · Slide ${num}/9`, {
      x: 0.6,
      y: 5.2,
      w: 8.8,
      h: 0.3,
      fontSize: 9,
      color: MUTED,
      fontFace: 'Segoe UI',
    });
  };

  // Slide 1: Title
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 0.7,
      w: 8.8,
      h: 4.1,
      fill: { color: DARK },
      rectRadius: 0.15,
    });
    s.addText('NO-GUESS STUDENT CHECKBOOK', {
      x: 1.0,
      y: 1.15,
      w: 8.0,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: '5EEAD4',
      fontFace: 'Segoe UI',
    });
    s.addText('AI drafts.\nHumans confirm.\nZero silent guesses.', {
      x: 1.0,
      y: 1.6,
      w: 8.0,
      h: 1.8,
      fontSize: 34,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Segoe UI',
    });
    s.addText(
      `Group: ${groupName}  |  Settled: NT$${settledTotal.toFixed(0)}  |  VERIFIED: ${verifiedCount} · NEEDS_INPUT: ${needsInputCount} · FLAGGED: ${flaggedCount}`,
      {
        x: 1.0,
        y: 3.8,
        w: 8.0,
        h: 0.5,
        fontSize: 12,
        color: 'D6D3D1',
        fontFace: 'Segoe UI',
      }
    );
  }

  // Slide 2: Problem & Audience
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('1. The Problem & Audience', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.2,
      w: 4.2,
      h: 3.6,
      fill: { color: CARD },
      line: { color: ROSE, width: 1.5 },
      rectRadius: 0.1,
    });
    s.addText('Standard Apps (Silent Guesses)', {
      x: 0.85,
      y: 1.4,
      w: 3.7,
      h: 0.4,
      fontSize: 15,
      bold: true,
      color: ROSE,
    });
    s.addText(
      '• "Amy paid taxi, split with Leo" → guesses NT$350\n• Auto-splits unclaimed bill items equally\n• Silently applies conditional discounts\n• Errors hide inside clean-looking totals',
      {
        x: 0.85,
        y: 1.95,
        w: 3.7,
        h: 2.5,
        fontSize: 12.5,
        color: DARK,
        valign: 'top',
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 5.2,
      y: 1.2,
      w: 4.2,
      h: 3.6,
      fill: { color: CARD },
      line: { color: GREEN, width: 1.5 },
      rectRadius: 0.1,
    });
    s.addText('No-Guess Checkbook (Guardrails)', {
      x: 5.45,
      y: 1.4,
      w: 3.7,
      h: 0.4,
      fontSize: 15,
      bold: true,
      color: GREEN,
    });
    s.addText(
      '• Missing price or payer → NEEDS_INPUT\n• Unclaimed items never auto-split\n• Unmet promo terms stay FLAGGED\n• Built for student trips, dorms & Taiwan life',
      {
        x: 5.45,
        y: 1.95,
        w: 3.7,
        h: 2.5,
        fontSize: 12.5,
        color: DARK,
        valign: 'top',
      }
    );
    addFooter(s, 2);
  }

  // Slide 3: Status Logic
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('2. Three Verification Guardrails', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    const cards = [
      {
        title: `VERIFIED (${verifiedCount})`,
        color: GREEN,
        body: 'Amount, payer, participants & split rule confirmed.\n\nCounted in settled totals.',
        x: 0.6,
      },
      {
        title: `NEEDS_INPUT (${needsInputCount})`,
        color: AMBER,
        body: 'Missing amount, payer, FX rate, or unclaimed item.\n\nExcluded from settled totals.',
        x: 3.6,
      },
      {
        title: `FLAGGED (${flaggedCount})`,
        color: ROSE,
        body: 'Ambiguous split, unmet promo condition, or over cap.\n\nHeld out or provisional only.',
        x: 6.6,
      },
    ];
    cards.forEach((c) => {
      s.addShape(pptx.ShapeType.roundRect, {
        x: c.x,
        y: 1.3,
        w: 2.8,
        h: 3.3,
        fill: { color: CARD },
        line: { color: c.color, width: 2 },
        rectRadius: 0.1,
      });
      s.addText(c.title, {
        x: c.x + 0.2,
        y: 1.55,
        w: 2.4,
        h: 0.45,
        fontSize: 14,
        bold: true,
        color: c.color,
      });
      s.addText(c.body, {
        x: c.x + 0.2,
        y: 2.15,
        w: 2.4,
        h: 2.2,
        fontSize: 12,
        color: DARK,
        valign: 'top',
      });
    });
    addFooter(s, 3);
  }

  // Slide 4: Categories & Simplified Debts
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('3. Categories, Budget Caps & Who Pays Whom', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    const catLines = catSummaries
      .map(
        (c) =>
          `• ${c.category.en}: NT$${c.verifiedTwd.toFixed(0)} / NT$${c.category.capTwd} (${c.pctOfCap}%)`
      )
      .join('\n');
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.6,
      y: 1.2,
      w: 4.5,
      h: 3.6,
      fill: { color: CARD },
      line: { color: BORDER, width: 1 },
      rectRadius: 0.1,
    });
    s.addText('6 Color-Coded Budget Caps', {
      x: 0.85,
      y: 1.4,
      w: 4.0,
      h: 0.4,
      fontSize: 14,
      bold: true,
      color: TEAL,
    });
    s.addText(catLines, {
      x: 0.85,
      y: 1.9,
      w: 4.0,
      h: 2.6,
      fontSize: 12,
      color: DARK,
    });

    const transferLines =
      debts.transfers.length > 0
        ? debts.transfers
            .map((t) => `• ${t.from} → ${t.to}: NT$${t.amountTwd.toFixed(2)}`)
            .join('\n')
        : '• All balances settled!';
    s.addShape(pptx.ShapeType.roundRect, {
      x: 5.3,
      y: 1.2,
      w: 4.1,
      h: 3.6,
      fill: { color: CARD },
      line: { color: BORDER, width: 1 },
      rectRadius: 0.1,
    });
    s.addText('Simplified Transfers (TWD)', {
      x: 5.55,
      y: 1.4,
      w: 3.6,
      h: 0.4,
      fontSize: 14,
      bold: true,
      color: TEAL,
    });
    s.addText(transferLines, {
      x: 5.55,
      y: 1.9,
      w: 3.6,
      h: 2.6,
      fontSize: 12.5,
      color: DARK,
    });
    addFooter(s, 4);
  }

  // Slide 5: Iteration 1 vs Iteration 2
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('4. Two Iterations: Loose vs Strict Contract', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    s.addText(
      'Iteration 1 (Loose Prompt)\n• Invented missing taxi/Uber fares\n• Defaulted missing payer to Maya\n• Auto-applied conditional 8折 promo\n• Auto-split unclaimed items equally',
      {
        x: 0.6,
        y: 1.3,
        w: 4.2,
        h: 3.2,
        fontSize: 13,
        color: ROSE,
        fill: { color: CARD },
      }
    );
    s.addText(
      'Iteration 2 (Hardened Contract)\n• Blank fields stay NEEDS_INPUT\n• Unclaimed items never auto-split\n• Unmet promo terms stay FLAGGED\n• Read-Back Audit catches any guess',
      {
        x: 5.2,
        y: 1.3,
        w: 4.2,
        h: 3.2,
        fontSize: 13,
        color: GREEN,
        fill: { color: CARD },
      }
    );
    addFooter(s, 5);
  }

  // Slide 6: 3 Hand-Checked Tests
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('5. Three Hand-Checked Verification Tests', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    s.addText(
      'Test 1 · Arithmetic Check (PASS)\n• Item A: 6 × NT$95 = NT$570.00 ÷ 4 = NT$142.50 each\n• Item B: JPY 4,800 × 0.215 = NT$1,032.00 + 1.5% fee (NT$15.48) = NT$1,047.48 ÷ 3 = NT$349.16 each\n\nTest 2 · Voucher, Split & Cap Conflict (PASS · FLAGGED)\n• NT$2,400 < NT$2,500 min spend (NT$1,920/NT$384 excluded) + Ben skipped drinks + Events cap NT$5,100+2,400 > NT$6,000\n\nTest 3 · Missing Information (PASS · NEEDS_INPUT)\n• Taxi (no amount) & Snacks NT$260 (no payer) stay out of settled totals until human input',
      {
        x: 0.6,
        y: 1.2,
        w: 8.8,
        h: 3.7,
        fontSize: 12.5,
        color: DARK,
        fill: { color: CARD },
      }
    );
    addFooter(s, 6);
  }

  // Slide 7: Failure -> Recovery
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('6. Failure → Recovery Walkthrough', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    s.addText(
      '1. Failure: Loose prompt filled in NT$450 for "Uber to Hsinchu Science Park" when raw note had no amount.\n\n2. Catch: Read-Back Audit replayed raw_note beside parsed amount and flagged the mismatch.\n\n3. Reject & Revert: Row restored to NEEDS_INPUT and excluded from settled totals.\n\n4. Prevent & Re-run: Strict No-Guessing rule added; re-running leaves amount blank.',
      {
        x: 0.6,
        y: 1.25,
        w: 8.8,
        h: 3.5,
        fontSize: 13.5,
        color: DARK,
        fill: { color: CARD },
      }
    );
    addFooter(s, 7);
  }

  // Slide 8: Taiwan & Int'l Student Modules
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('7. Taiwan & International Student Modules', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    s.addText(
      'All rules use VERIFY tags + official source links + check dates:\n• Rail & THSR Student Discount: requires Student ID stamp or Enrollment Cert; no promo stacking.\n• ISIC + Foreign Passport reminder & Student EasyCard 20-day registration warning.\n• Arrival & Setup bucket (SIM, EasyCard, deposits) + Bilingual EN / 繁中 toggle.\n• Informational Compliance: Group Insurance → 6-Month ARC → NHI; MOL Work Permit (20h/wk cap).\n• Home-Currency Feel: "What does this cost back home?" on every row.',
      {
        x: 0.6,
        y: 1.25,
        w: 8.8,
        h: 3.5,
        fontSize: 13,
        color: DARK,
        fill: { color: CARD },
      }
    );
    addFooter(s, 8);
  }

  // Slide 9: AI Disclosure & Reflection
  {
    const s = pptx.addSlide();
    s.background = { color: BG };
    s.addText('8. AI Disclosure, Personal Rules & Reflection', {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    s.addText(
      '• What AI drafted: UI scaffolding, parser prompt drafts, bilingual labels.\n• What I did: wrote the Task Contract, designed status rules, built 18 synthetic notes, hand-checked arithmetic, and resolved flagged rows.\n• Personal AI Rules: (1) AI output is a draft, never truth; (2) Hand-check relied-on numbers; (3) Missing info stays missing; (4) Disclose AI help.',
      {
        x: 0.6,
        y: 1.25,
        w: 8.8,
        h: 3.5,
        fontSize: 13.5,
        color: DARK,
        fill: { color: CARD },
      }
    );
    addFooter(s, 9);
  }

  await pptx.writeFile({ fileName: 'No-Guess-Student-Checkbook.pptx' });
}
