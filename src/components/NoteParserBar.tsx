import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  KeyRound,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CategoryId,
  CategoryMeta,
  CheckbookRow,
  ItemizedLine,
  Language,
  ParserMode,
} from '../types/checkbook';
import { TRANSLATIONS } from '../i18n/translations';
import { KNOWN_MEMBERS, evaluateRowStatus, parseWithOnlineLLM } from '../utils/parserEngine';

interface NoteParserBarProps {
  lang: Language;
  mode: ParserMode;
  onModeChange: (m: ParserMode) => void;
  onParseNote: (rawNote: string, aiJsonSummary?: string) => void;
  onAddItemizedRow: (row: CheckbookRow) => void;
  categories: CategoryMeta[];
  allRows: CheckbookRow[];
  rateDate: string;
}

const SAMPLE_NOTES = [
  'Taxi back from the station, Amy paid, split with Leo',
  'Snacks NT$260 for the club meeting',
  'Bubble tea 4 x NT$65, Maya paid, split among Maya, Leo, Amy, Ben',
  'Ramen JPY 3,600 + 1.5% FX fee, Ben paid, split Ben + Chloe, 8折 voucher',
];

export const NoteParserBar: React.FC<NoteParserBarProps> = ({
  lang,
  mode,
  onModeChange,
  onParseNote,
  onAddItemizedRow,
  categories,
  allRows,
  rateDate,
}) => {
  const t = TRANSLATIONS[lang];
  const [noteInput, setNoteInput] = useState('');
  const [showItemized, setShowItemized] = useState(false);
  const [showOnlineAi, setShowOnlineAi] = useState(false);

  // Online LLM optional settings (session-only)
  const [llmProvider, setLlmProvider] = useState<'gemini' | 'openai'>('gemini');
  const [llmKey, setLlmKey] = useState('');
  const [llmBusy, setLlmBusy] = useState(false);
  const [llmNotice, setLlmNotice] = useState<string | null>(null);

  // Itemized receipt builder state
  const [itemTitle, setItemTitle] = useState('Night market group order');
  const [itemPayer, setItemPayer] = useState('Maya');
  const [itemCat, setItemCat] = useState<CategoryId>('food');
  const [lines, setLines] = useState<ItemizedLine[]>([
    { id: 'new-1', label: 'Scallion pancakes', amount: 180, claimedBy: ['Maya', 'Leo'] },
    { id: 'new-2', label: 'Papaya milk (unclaimed)', amount: 140, claimedBy: [] },
  ]);

  const handleParseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;

    if (showOnlineAi && llmKey.trim()) {
      setLlmBusy(true);
      setLlmNotice(null);
      try {
        const res = await parseWithOnlineLLM({
          provider: llmProvider,
          apiKey: llmKey.trim(),
          rawNote: noteInput.trim(),
          mode,
        });
        setLlmNotice(`Online ${llmProvider.toUpperCase()} response received & checked against contract.`);
        onParseNote(noteInput.trim(), res.summary);
        setNoteInput('');
      } catch (err) {
        setLlmNotice(
          `Online AI error (${err instanceof Error ? err.message : 'failed'}). Used built-in deterministic parser.`
        );
        onParseNote(noteInput.trim());
        setNoteInput('');
      } finally {
        setLlmBusy(false);
      }
    } else {
      onParseNote(noteInput.trim());
      setNoteInput('');
    }
  };

  const toggleClaim = (lineId: string, person: string) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.id !== lineId) return l;
        const exists = l.claimedBy.includes(person);
        return {
          ...l,
          claimedBy: exists
            ? l.claimedBy.filter((p) => p !== person)
            : [...l.claimedBy, person],
        };
      })
    );
  };

  const handleSaveItemized = () => {
    const total = lines.reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const allClaimers = Array.from(new Set(lines.flatMap((l) => l.claimedBy)));
    const draft: CheckbookRow = {
      id: `row-itemized-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      raw_note: `${itemTitle} NT$${total} ${itemPayer} paid: ${lines
        .map((l) => `${l.label} NT$${l.amount} (${l.claimedBy.length ? l.claimedBy.join('+') : 'unclaimed'})`)
        .join(', ')}`,
      item: `${itemTitle} (Itemized)`,
      category: itemCat,
      amount: total,
      currency: 'TWD',
      fx_rate: 1,
      fx_fee_pct: 0,
      rate_date: rateDate,
      rate_source: 'synthetic_snapshot',
      payers: [{ person: itemPayer, amount: total }],
      participants: allClaimers.length ? allClaimers : [itemPayer],
      split_rule: 'itemized',
      itemized_lines: lines,
      discount_type: 'none',
      discount_value: 0,
      discount_condition: '',
      condition_confirmed: true,
      status: 'NEEDS_INPUT',
      status_reasons: [],
      change_log: [
        {
          id: `log-ib-${Date.now()}`,
          timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          who: 'User (Itemized Builder)',
          action: 'CREATED',
          what: `Added ${lines.length} itemized lines totaling NT$${total}`,
          why: 'Unclaimed lines stay NEEDS_INPUT until claimed.',
        },
      ],
    };
    const ev = evaluateRowStatus(draft, allRows, categories);
    draft.status = ev.status;
    draft.status_reasons = ev.reasons;
    draft.cap_warning = ev.capWarning;
    onAddItemizedRow(draft);
    setShowItemized(false);
  };

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-bold text-stone-900">{t.parser.title}</h2>
        </div>

        {/* Iteration 2 Strict vs Iteration 1 Loose Mode Toggle */}
        <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-xl text-xs">
          <button
            type="button"
            onClick={() => onModeChange('iteration2_strict')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition ${
              mode === 'iteration2_strict'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.parser.strictMode}</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('iteration1_loose')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition ${
              mode === 'iteration1_loose'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{t.parser.looseMode}</span>
          </button>
        </div>
      </div>

      {/* Mode Banner */}
      <div
        className={`text-xs px-3 py-2 rounded-xl border flex items-center gap-2 ${
          mode === 'iteration2_strict'
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
            : 'bg-rose-50/80 border-rose-200 text-rose-900'
        }`}
      >
        {mode === 'iteration2_strict' ? (
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
        )}
        <span>{mode === 'iteration2_strict' ? t.parser.strictHint : t.parser.looseHint}</span>
      </div>

      {/* Input Form */}
      <form onSubmit={handleParseSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder={t.parser.placeholder}
          className="flex-1 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="submit"
            disabled={llmBusy || !noteInput.trim()}
            className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-white px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{llmBusy ? 'Parsing…' : t.parser.parseBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowItemized((v) => !v)}
            className={`inline-flex items-center gap-1.5 border px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
              showItemized
                ? 'bg-teal-50 border-teal-300 text-teal-800'
                : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>{t.parser.itemizedBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowOnlineAi((v) => !v)}
            className={`inline-flex items-center gap-1.5 border px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
              showOnlineAi
                ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
            }`}
            title="Optional: Connect Gemini or OpenAI API key for live cloud parsing"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t.parser.onlineAiBtn}</span>
          </button>
        </div>
      </form>

      {/* Preset Sample Chips */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-stone-400 font-medium">{t.parser.presetsLabel}</span>
        {SAMPLE_NOTES.map((sample, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setNoteInput(sample)}
            className="bg-stone-100 hover:bg-stone-200 text-stone-700 px-2.5 py-1 rounded-full transition cursor-pointer truncate max-w-[260px]"
          >
            {sample}
          </button>
        ))}
      </div>

      {/* Optional Online AI Key Drawer */}
      {showOnlineAi && (
        <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-indigo-950">
              Optional Live Online AI Parser (Session-Only Key)
            </span>
            <button
              type="button"
              onClick={() => setShowOnlineAi(false)}
              className="text-indigo-600 hover:text-indigo-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-indigo-800/80">
            Works 100% offline with zero key using the built-in deterministic parser. Or paste a
            Gemini / OpenAI API key here to test live cloud LLM responses against the No-Guess
            contract.
          </p>
          <div className="flex flex-wrap gap-2">
            <select
              value={llmProvider}
              onChange={(e) => setLlmProvider(e.target.value as 'gemini' | 'openai')}
              className="bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 font-semibold text-indigo-900"
            >
              <option value="gemini">Google Gemini (gemini-2.0-flash)</option>
              <option value="openai">OpenAI (gpt-4o-mini)</option>
            </select>
            <input
              type="password"
              value={llmKey}
              onChange={(e) => setLlmKey(e.target.value)}
              placeholder="Paste API key (kept in memory only)…"
              className="flex-1 min-w-[220px] bg-white border border-indigo-200 rounded-lg px-3 py-1.5 text-stone-800"
            />
          </div>
          {llmNotice && <div className="text-indigo-900 font-medium">{llmNotice}</div>}
        </div>
      )}

      {/* Interactive Itemized Receipt Builder */}
      {showItemized && (
        <div className="bg-teal-50/50 border border-teal-200 rounded-xl p-3.5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-teal-950 flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-teal-600" />
              Itemized Receipt Split Builder (Unclaimed items → NEEDS_INPUT, never auto-split!)
            </span>
            <button
              type="button"
              onClick={() => setShowItemized(false)}
              className="text-teal-700 hover:text-teal-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              placeholder="Receipt title"
              className="bg-white border border-teal-200 rounded-lg px-2.5 py-1.5 font-medium"
            />
            <select
              value={itemPayer}
              onChange={(e) => setItemPayer(e.target.value)}
              className="bg-white border border-teal-200 rounded-lg px-2.5 py-1.5 font-medium"
            >
              {KNOWN_MEMBERS.map((m) => (
                <option key={m} value={m}>
                  Paid by {m}
                </option>
              ))}
            </select>
            <select
              value={itemCat}
              onChange={(e) => setItemCat(e.target.value as CategoryId)}
              className="bg-white border border-teal-200 rounded-lg px-2.5 py-1.5 font-medium"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.en}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            {lines.map((line) => (
              <div
                key={line.id}
                className="bg-white border border-teal-100 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={line.label}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l) =>
                          l.id === line.id ? { ...l, label: e.target.value } : l
                        )
                      )
                    }
                    className="border border-stone-200 rounded-lg px-2 py-1 w-40 font-medium"
                  />
                  <input
                    type="number"
                    value={line.amount}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l) =>
                          l.id === line.id
                            ? { ...l, amount: parseFloat(e.target.value) || 0 }
                            : l
                        )
                      )
                    }
                    className="border border-stone-200 rounded-lg px-2 py-1 w-20 font-mono-num"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {KNOWN_MEMBERS.map((m) => {
                    const claimed = line.claimedBy.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleClaim(line.id, m)}
                        className={`px-2 py-0.5 rounded-full font-semibold cursor-pointer transition ${
                          claimed
                            ? 'bg-teal-600 text-white'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                  {line.claimedBy.length === 0 && (
                    <span className="text-amber-700 font-semibold ml-1">Unclaimed!</span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setLines((prev) => prev.filter((l) => l.id !== line.id))
                    }
                    className="text-stone-400 hover:text-rose-600 ml-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() =>
                setLines((prev) => [
                  ...prev,
                  {
                    id: `new-${Date.now()}`,
                    label: 'New item',
                    amount: 100,
                    claimedBy: [],
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-teal-800 font-semibold hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add line item
            </button>
            <button
              type="button"
              onClick={handleSaveItemized}
              className="bg-teal-700 hover:bg-teal-800 text-white px-4 py-1.5 rounded-lg font-bold cursor-pointer"
            >
              Add Itemized Expense
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
