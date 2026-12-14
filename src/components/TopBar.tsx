import React from 'react';
import {
  Globe,
  Moon,
  Play,
  Presentation,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CurrencyCode, FxRateSnapshot, Language } from '../types/checkbook';
import { ALL_CURRENCIES } from '../utils/fxService';
import { TRANSLATIONS } from '../i18n/translations';

interface TopBarProps {
  groupName: string;
  onGroupNameChange: (name: string) => void;
  lang: Language;
  onToggleLang: () => void;
  homeCurrency: CurrencyCode;
  onChangeHomeCurrency: (c: CurrencyCode) => void;
  displayMode: 'TWD' | 'HOME';
  onToggleDisplayMode: () => void;
  fxSnapshot: FxRateSnapshot;
  isFetchingFx: boolean;
  fxError: string | null;
  onFetchLiveFx: () => void;
  onUseSyntheticFx: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenDemo: () => void;
  onOpenPpt: () => void;
  onResetPack: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  groupName,
  onGroupNameChange,
  lang,
  onToggleLang,
  homeCurrency,
  onChangeHomeCurrency,
  displayMode,
  onToggleDisplayMode,
  fxSnapshot,
  isFetchingFx,
  fxError,
  onFetchLiveFx,
  onUseSyntheticFx,
  soundEnabled,
  onToggleSound,
  darkMode,
  onToggleDarkMode,
  onOpenDemo,
  onOpenPpt,
  onResetPack,
}) => {
  const t = TRANSLATIONS[lang];

  return (
    <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E2DC]">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand & Editable Group Name */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-stone-900">
                {t.appTitle}
              </h1>
              <span className="text-stone-300 hidden sm:inline">·</span>
              <input
                type="text"
                value={groupName}
                onChange={(e) => onGroupNameChange(e.target.value)}
                aria-label="Group name"
                className="text-xs sm:text-sm font-semibold text-teal-800 bg-teal-50/80 border border-teal-200 rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-teal-400 w-44 sm:w-52"
              />
            </div>
            <p className="text-xs text-stone-500 truncate">{t.tagline}</p>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* FX Online / Synthetic Pill */}
          <div className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs shadow-2xs">
            <span
              className={`w-2 h-2 rounded-full ${
                fxSnapshot.isLive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="font-medium text-stone-700 hidden md:inline">
              {fxSnapshot.isLive ? t.topBar.fxLive : t.topBar.fxSynthetic}
            </span>
            <span className="text-stone-400 font-mono-num">{fxSnapshot.date}</span>
            {fxSnapshot.isLive ? (
              <button
                onClick={onUseSyntheticFx}
                className="ml-1 text-amber-700 hover:text-amber-900 font-semibold underline cursor-pointer"
                title="Switch back to hand-checked synthetic snapshot (JPY=0.215)"
              >
                Snapshot
              </button>
            ) : (
              <button
                onClick={onFetchLiveFx}
                disabled={isFetchingFx}
                className="ml-1 inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-semibold cursor-pointer disabled:opacity-50"
                title="Fetch live rates from open.er-api.com"
              >
                <RefreshCw className={`w-3 h-3 ${isFetchingFx ? 'animate-spin' : ''}`} />
                <span>{t.topBar.fetchLiveFx}</span>
              </button>
            )}
            {fxError && (
              <span className="text-rose-600 ml-1" title={fxError}>
                (Offline fallback)
              </span>
            )}
          </div>

          {/* Home Currency & TWD / Home Toggle */}
          <div className="flex items-center bg-white border border-stone-200 rounded-xl p-0.5 text-xs shadow-2xs">
            <select
              value={homeCurrency}
              onChange={(e) => onChangeHomeCurrency(e.target.value as CurrencyCode)}
              aria-label="Home currency"
              className="bg-transparent px-2 py-1 font-semibold text-stone-700 focus:outline-none cursor-pointer"
            >
              {ALL_CURRENCIES.filter((c) => c !== 'TWD').map((c) => (
                <option key={c} value={c}>
                  {t.topBar.homeCurrency}: {c}
                </option>
              ))}
            </select>
            <button
              onClick={onToggleDisplayMode}
              className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                displayMode === 'TWD'
                  ? 'bg-stone-900 text-white'
                  : 'bg-indigo-600 text-white'
              }`}
              title="Toggle checkbook display between TWD and your home currency"
            >
              {displayMode === 'TWD' ? 'TWD ⇄ ' + homeCurrency : homeCurrency + ' ⇄ TWD'}
            </button>
          </div>

          {/* Language Toggle */}
          <button
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-stone-50 border border-stone-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs cursor-pointer transition"
          >
            <Globe className="w-3.5 h-3.5 text-teal-600" />
            <span>{lang === 'en' ? 'EN / 繁中' : '繁中 / EN'}</span>
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={onToggleDarkMode}
            className={`inline-flex items-center gap-1.5 border rounded-xl px-3 py-1.5 text-xs font-semibold shadow-2xs cursor-pointer transition ${
              darkMode
                ? 'bg-stone-800 text-amber-300 border-stone-700 hover:bg-stone-700'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
            title="Toggle Dark / Light theme"
          >
            {darkMode ? (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
            )}
            <span>{darkMode ? t.topBar.lightMode : t.topBar.darkMode}</span>
          </button>

          {/* Sound Toggle (Off by default!) */}
          <button
            onClick={onToggleSound}
            className={`inline-flex items-center gap-1.5 border rounded-xl px-3 py-1.5 text-xs font-semibold shadow-2xs cursor-pointer transition ${
              soundEnabled
                ? 'bg-emerald-600 text-white border-emerald-700'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
            title="Soft chime on VERIFIED, gentle low tone on FLAGGED (Off by default)"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span>{soundEnabled ? t.topBar.soundOn : t.topBar.soundOff}</span>
          </button>

          {/* Interactive PPT Button */}
          <button
            onClick={onOpenPpt}
            className="inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl px-3 py-1.5 text-xs font-bold shadow-2xs cursor-pointer transition"
            title="Launch fullscreen interactive PPT slide deck & .pptx exporter"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{t.topBar.pptDeck}</span>
          </button>

          {/* 90s Demo Mode */}
          <button
            onClick={onOpenDemo}
            className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-stone-950 rounded-xl px-3 py-1.5 text-xs font-bold shadow-2xs cursor-pointer transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{t.topBar.demo90s}</span>
          </button>

          {/* Reset Pack */}
          <button
            onClick={onResetPack}
            className="inline-flex items-center gap-1 bg-white hover:bg-stone-100 border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs font-medium text-stone-600 cursor-pointer transition"
            title={t.topBar.resetPack}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
