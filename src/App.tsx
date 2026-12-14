import React, { useEffect, useMemo, useState } from 'react';
import {
  BookCheck,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Presentation,
  ScanSearch,
} from 'lucide-react';
import {
  CategoryId,
  CheckbookRow,
  CurrencyCode,
  FxRateSnapshot,
  Language,
  ParserMode,
  RowStatus,
  RunwayConfig,
} from './types/checkbook';
import {
  CATEGORY_METAS,
  DEFAULT_RUNWAY_CONFIG,
  createSyntheticDataPack,
} from './data/syntheticPack';
import { SYNTHETIC_FX_SNAPSHOT, fetchLiveOnlineFxRates } from './utils/fxService';
import { parseMessyNote } from './utils/parserEngine';
import { playFlaggedTone, playVerifiedChime } from './utils/soundEngine';
import { TRANSLATIONS } from './i18n/translations';
import { TopBar } from './components/TopBar';
import { LeftFilters } from './components/LeftFilters';
import { NoteParserBar } from './components/NoteParserBar';
import { CheckbookTable } from './components/CheckbookTable';
import { RightInsights } from './components/RightInsights';
import { RowInspectorModal } from './components/RowInspectorModal';
import { ReadBackAuditPanel } from './components/ReadBackAuditPanel';
import { TestsAndIterationsLab } from './components/TestsAndIterationsLab';
import { TaiwanStudentHub } from './components/TaiwanStudentHub';
import { CourseEvidenceTab } from './components/CourseEvidenceTab';
import { DemoSpotlight } from './components/DemoSpotlight';
import { InteractivePptDeck } from './components/InteractivePptDeck';

type AppTab = 'workspace' | 'readback' | 'tests' | 'taiwan' | 'evidence' | 'ppt';

export function App() {
  const [groupName, setGroupName] = useState('NTU Fall Trip & Dorm Group');
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<AppTab>('workspace');

  // Currency & FX
  const [homeCurrency, setHomeCurrency] = useState<CurrencyCode>('USD');
  const [displayMode, setDisplayMode] = useState<'TWD' | 'HOME'>('TWD');
  const [fxSnapshot, setFxSnapshot] = useState<FxRateSnapshot>(SYNTHETIC_FX_SNAPSHOT);
  const [isFetchingFx, setIsFetchingFx] = useState(false);
  const [fxError, setFxError] = useState<string | null>(null);

  // Sound (OFF by default per Section 5 & 17)
  const [soundEnabled, setSoundEnabled] = useState(false);

  // Dark Mode (persisted in localStorage, respects OS preference on first visit)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('no-guess-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('no-guess-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Data state
  const [rows, setRows] = useState<CheckbookRow[]>(() => createSyntheticDataPack());
  const [runwayConfig, setRunwayConfig] = useState<RunwayConfig>(DEFAULT_RUNWAY_CONFIG);
  const [parserMode, setParserMode] = useState<ParserMode>('iteration2_strict');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<RowStatus | 'ALL'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'ALL'>('ALL');
  const [personFilter, setPersonFilter] = useState<string | 'ALL'>('ALL');
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyCode | 'ALL'>('ALL');

  // Inspector & Demo
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState(false);
  const [showPptModal, setShowPptModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const t = TRANSLATIONS[lang];
  const displayCurrency: CurrencyCode = displayMode === 'TWD' ? 'TWD' : homeCurrency;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3600);
  };

  const handleFetchLiveFx = async () => {
    setIsFetchingFx(true);
    setFxError(null);
    try {
      const live = await fetchLiveOnlineFxRates();
      setFxSnapshot(live);
      showToast(`Synced live online FX rates (${live.date}) from open.er-api.com`);
    } catch (err) {
      setFxError(err instanceof Error ? err.message : 'Network error');
      showToast('Could not reach live FX API; keeping dated snapshot rates.');
    } finally {
      setIsFetchingFx(false);
    }
  };

  const handleUseSyntheticFx = () => {
    setFxSnapshot(SYNTHETIC_FX_SNAPSHOT);
    setFxError(null);
    showToast('Switched to dated synthetic snapshot (JPY=0.215, USD=32.15).');
  };

  const handleParseNote = (rawNote: string, aiJsonSummary?: string) => {
    const newRow = parseMessyNote(
      rawNote,
      parserMode,
      fxSnapshot.ratesToTwd,
      fxSnapshot.date,
      rows,
      CATEGORY_METAS
    );
    if (aiJsonSummary) {
      newRow.change_log.push({
        id: `log-llm-${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        who: 'Online LLM Draft',
        action: 'CREATED',
        what: 'Cloud LLM JSON inspected',
        why: aiJsonSummary.slice(0, 120),
      });
    }
    setRows((prev) => [newRow, ...prev]);

    if (newRow.status === 'FLAGGED' || newRow.cap_warning) {
      playFlaggedTone(soundEnabled);
      showToast(`Added "${newRow.item}" as FLAGGED — check Read-Back or Inspector.`);
    } else if (newRow.status === 'NEEDS_INPUT') {
      playFlaggedTone(soundEnabled);
      showToast(`Added "${newRow.item}" as NEEDS_INPUT (excluded from totals).`);
    } else {
      playVerifiedChime(soundEnabled);
      showToast(`Added "${newRow.item}" as VERIFIED!`);
    }
  };

  const handleAddItemizedRow = (row: CheckbookRow) => {
    setRows((prev) => [row, ...prev]);
    if (row.status === 'VERIFIED') {
      playVerifiedChime(soundEnabled);
    } else {
      playFlaggedTone(soundEnabled);
    }
    showToast(`Itemized receipt "${row.item}" added with status ${row.status}.`);
  };

  const handleSaveRow = (
    updated: CheckbookRow,
    becameVerified: boolean,
    becameFlagged: boolean
  ) => {
    setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setSelectedRowId(null);
    if (becameVerified) {
      playVerifiedChime(soundEnabled);
      showToast(`"${updated.item}" is now VERIFIED and counted in settled totals.`);
    } else if (becameFlagged || updated.cap_warning) {
      playFlaggedTone(soundEnabled);
      showToast(`"${updated.item}" updated (${updated.status}).`);
    } else {
      showToast(`Saved changes to "${updated.item}".`);
    }
  };

  const handleDeleteRow = (rowId: string) => {
    setRows((prev) => prev.filter((r) => r.id !== rowId));
    setSelectedRowId(null);
    showToast('Row removed from checkbook.');
  };

  const handleRevertGuess = (rowId: string) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        return {
          ...r,
          amount: r.ai_guess_detected?.field === 'amount' ? null : r.amount,
          payers: r.ai_guess_detected?.field === 'payer' ? [] : r.payers,
          condition_confirmed:
            r.ai_guess_detected?.field === 'discount_condition'
              ? false
              : r.condition_confirmed,
          ai_guess_detected: undefined,
          status: 'NEEDS_INPUT',
          status_reasons: [
            'Reverted to NEEDS_INPUT after Read-Back Audit rejected unconfirmed AI guess.',
          ],
          change_log: [
            ...r.change_log,
            {
              id: `log-rb-${Date.now()}`,
              timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
              who: 'Read-Back Audit',
              action: 'REVERTED',
              what: 'Rejected AI guess & restored NEEDS_INPUT',
              why: 'No-Guessing Contract: ungrounded fields cannot stay in settled totals.',
            },
          ],
        };
      })
    );
    playFlaggedTone(soundEnabled);
    showToast('AI guess rejected and reverted to NEEDS_INPUT.');
  };

  const handleResetPack = () => {
    setRows(createSyntheticDataPack());
    setRunwayConfig(DEFAULT_RUNWAY_CONFIG);
    setFxSnapshot(SYNTHETIC_FX_SNAPSHOT);
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
    setPersonFilter('ALL');
    setCurrencyFilter('ALL');
    setSearchQuery('');
    showToast('Reset to clean 18-note synthetic sample pack.');
  };

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
      if (currencyFilter !== 'ALL' && r.currency !== currencyFilter) return false;
      if (
        personFilter !== 'ALL' &&
        !r.payers.some((p) => p.person === personFilter) &&
        !r.participants.includes(personFilter)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.item} ${r.raw_note} ${r.payers.map((p) => p.person).join(' ')} ${r.participants.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, statusFilter, categoryFilter, currencyFilter, personFilter, searchQuery]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.id === selectedRowId) || null,
    [rows, selectedRowId]
  );

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode; badge?: number }> = [
    {
      id: 'workspace',
      label: t.tabs.workspace,
      icon: <LayoutDashboard className="w-4 h-4" />,
      badge: rows.length,
    },
    {
      id: 'readback',
      label: t.tabs.readback,
      icon: <ScanSearch className="w-4 h-4" />,
      badge: rows.filter((r) => r.ai_guess_detected).length || undefined,
    },
    {
      id: 'tests',
      label: t.tabs.tests,
      icon: <FlaskConical className="w-4 h-4" />,
    },
    {
      id: 'taiwan',
      label: t.tabs.taiwan,
      icon: <Compass className="w-4 h-4" />,
    },
    {
      id: 'evidence',
      label: t.tabs.evidence,
      icon: <BookCheck className="w-4 h-4" />,
    },
    {
      id: 'ppt',
      label: t.tabs.ppt,
      icon: <Presentation className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-900">
      <TopBar
        groupName={groupName}
        onGroupNameChange={setGroupName}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))}
        homeCurrency={homeCurrency}
        onChangeHomeCurrency={setHomeCurrency}
        displayMode={displayMode}
        onToggleDisplayMode={() => setDisplayMode((m) => (m === 'TWD' ? 'HOME' : 'TWD'))}
        fxSnapshot={fxSnapshot}
        isFetchingFx={isFetchingFx}
        fxError={fxError}
        onFetchLiveFx={handleFetchLiveFx}
        onUseSyntheticFx={handleUseSyntheticFx}
        soundEnabled={soundEnabled}
        onToggleSound={() => {
          const next = !soundEnabled;
          setSoundEnabled(next);
          if (next) playVerifiedChime(true);
        }}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onOpenDemo={() => setShowDemo(true)}
        onOpenPpt={() => setShowPptModal(true)}
        onResetPack={handleResetPack}
      />

      {/* Primary Navigation Tabs */}
      <nav className="border-b border-[#E5E2DC] bg-white/70">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                  active
                    ? 'bg-stone-900 text-white shadow-2xs'
                    : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono-num ${
                      active
                        ? 'bg-white/20 text-white'
                        : item.id === 'readback'
                          ? 'bg-rose-600 text-white'
                          : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-[1480px] w-full mx-auto px-4 sm:px-6 py-5">
        {activeTab === 'workspace' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Filters (2 cols) */}
            <div className="lg:col-span-3 xl:col-span-2">
              <LeftFilters
                lang={lang}
                rows={rows}
                categories={CATEGORY_METAS}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                categoryFilter={categoryFilter}
                onCategoryFilterChange={setCategoryFilter}
                personFilter={personFilter}
                onPersonFilterChange={setPersonFilter}
                currencyFilter={currencyFilter}
                onCurrencyFilterChange={setCurrencyFilter}
              />
            </div>

            {/* Center Checkbook & Parser (7 cols) */}
            <div className="lg:col-span-6 xl:col-span-7 space-y-4">
              <NoteParserBar
                lang={lang}
                mode={parserMode}
                onModeChange={setParserMode}
                onParseNote={handleParseNote}
                onAddItemizedRow={handleAddItemizedRow}
                categories={CATEGORY_METAS}
                allRows={rows}
                rateDate={fxSnapshot.date}
              />
              <CheckbookTable
                lang={lang}
                rows={filteredRows}
                categories={CATEGORY_METAS}
                displayCurrency={displayCurrency}
                ratesToTwd={fxSnapshot.ratesToTwd}
                homeCurrency={homeCurrency}
                onSelectRow={(row) => setSelectedRowId(row.id)}
              />
            </div>

            {/* Right Insights Rail (3 cols) */}
            <div className="lg:col-span-3">
              <RightInsights
                lang={lang}
                rows={rows}
                categories={CATEGORY_METAS}
                displayCurrency={displayCurrency}
                ratesToTwd={fxSnapshot.ratesToTwd}
                runwayConfig={runwayConfig}
                onUpdateRunway={setRunwayConfig}
              />
            </div>
          </div>
        )}

        {activeTab === 'readback' && (
          <ReadBackAuditPanel
            rows={rows}
            groupName={groupName}
            onInspectRow={(row) => setSelectedRowId(row.id)}
            onRevertGuess={handleRevertGuess}
          />
        )}

        {activeTab === 'tests' && (
          <TestsAndIterationsLab
            rows={rows}
            categories={CATEGORY_METAS}
            onPlayVerified={() => playVerifiedChime(soundEnabled)}
            onPlayFlagged={() => playFlaggedTone(soundEnabled)}
            onInjectFailureDemo={(row) => {
              setRows((prev) => [row, ...prev]);
              setActiveTab('readback');
              showToast('Injected simulated failure row into Read-Back Audit.');
            }}
          />
        )}

        {activeTab === 'taiwan' && <TaiwanStudentHub lang={lang} rows={rows} />}

        {activeTab === 'evidence' && (
          <CourseEvidenceTab
            rows={rows}
            runwayConfig={runwayConfig}
            onUpdateRunway={setRunwayConfig}
          />
        )}

        {activeTab === 'ppt' && (
          <InteractivePptDeck
            groupName={groupName}
            lang={lang}
            rows={rows}
            categories={CATEGORY_METAS}
            ratesToTwd={fxSnapshot.ratesToTwd}
            rateDate={fxSnapshot.date}
            onJumpToLiveApp={(tab) => setActiveTab(tab ?? 'workspace')}
            onPlayVerified={() => playVerifiedChime(soundEnabled)}
            onPlayFlagged={() => playFlaggedTone(soundEnabled)}
          />
        )}
      </main>

      {/* Fullscreen Interactive PPT Theater Modal */}
      {showPptModal && (
        <InteractivePptDeck
          groupName={groupName}
          lang={lang}
          rows={rows}
          categories={CATEGORY_METAS}
          ratesToTwd={fxSnapshot.ratesToTwd}
          rateDate={fxSnapshot.date}
          isFullscreenModal
          onCloseModal={() => setShowPptModal(false)}
          onJumpToLiveApp={(tab) => {
            setShowPptModal(false);
            setActiveTab(tab ?? 'workspace');
          }}
          onPlayVerified={() => playVerifiedChime(soundEnabled)}
          onPlayFlagged={() => playFlaggedTone(soundEnabled)}
        />
      )}

      {/* Row Inspector Modal */}
      {selectedRow && (
        <RowInspectorModal
          row={selectedRow}
          allRows={rows}
          categories={CATEGORY_METAS}
          homeCurrency={homeCurrency}
          ratesToTwd={fxSnapshot.ratesToTwd}
          onClose={() => setSelectedRowId(null)}
          onSaveRow={handleSaveRow}
          onDeleteRow={handleDeleteRow}
        />
      )}

      {/* 90-Second Demo Teleprompter */}
      {showDemo && (
        <DemoSpotlight
          onClose={() => setShowDemo(false)}
          onNavigateTab={(tab) => setActiveTab(tab)}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg border border-stone-700">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
