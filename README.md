# No-Guess Student Checkbook · 不亂猜學生帳本

Expense, split-bill, and event planner with verification guardrails.

> **Core Rule:** AI drafts messy group notes, humans confirm unknowns, and nothing enters settled totals by guessing.

## Highlights
- **No-Guessing Parser & Status Guardrails:** `VERIFIED` (green), `NEEDS_INPUT` (amber), `FLAGGED` (red/coral).
- **Split Modes & Itemized Receipts:** Equal, exact, percentage, shares, multi-payer, and line-by-line claims (unclaimed items stay `NEEDS_INPUT`).
- **Discount & Multi-Currency Math:** `8折` / `85折`, `% off`, flat vouchers, dated FX snapshot + optional live online FX (`open.er-api.com`), and single-currency simplified debts (`Who Pays Whom`).
- **Taiwan & International Student Hub:** Verify-tagged checklists for TRA/THSR student fares, ISIC + passport, EasyCard 20-day validity, ARC/NHI timeline, and MOL 20h/week work-hours tracker.
- **Read-Back Audit & Interactive PPT:** Side-by-side raw-note audit, CSV/Markdown export, 90-second demo teleprompter, and an interactive 9-slide PPT deck with `.pptx` export.

## Local Development
```bash
npm install
npm run dev
npm run build
npm test
```

## GitHub Pages Deployment
Pushing to `main` triggers [.github/workflows/deploy.yml](.github/workflows/deploy.yml) to build `dist/` and publish the live site via GitHub Pages.
