import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  HeartPulse,
  Info,
  PlaneLanding,
  ShieldAlert,
  Train,
} from 'lucide-react';
import { CheckbookRow, Language, VerifySourceItem } from '../types/checkbook';
import { VERIFY_TAG_SOURCES } from '../data/syntheticPack';
import { computeRowBreakdown } from '../utils/mathEngine';

interface TaiwanStudentHubProps {
  lang: Language;
  rows: CheckbookRow[];
}

export const TaiwanStudentHub: React.FC<TaiwanStudentHubProps> = ({ lang, rows }) => {
  // Interactive Rail / THSR checker state
  const [isCollegeStudentFare, setIsCollegeStudentFare] = useState(true);
  const [hasValidIdStamp, setHasValidIdStamp] = useState(true);
  const [hasEnrollmentCert, setHasEnrollmentCert] = useState(false);
  const [hasPromoStacking, setHasPromoStacking] = useState(false);

  // ISIC + Passport
  const [hasIsicCard, setHasIsicCard] = useState(true);
  const [hasForeignPassport, setHasForeignPassport] = useState(false);

  // Student EasyCard reminder
  const [easyCardDaysSinceFirstTap, setEasyCardDaysSinceFirstTap] = useState(14);
  const [easyCardRegistered, setEasyCardRegistered] = useState(false);

  // Compliance: ARC & NHI & MOL Work Permit hours
  const [monthsInTaiwan, setMonthsInTaiwan] = useState(4);
  const [arcValid, setArcValid] = useState(true);
  const [hasGroupInsurance, setHasGroupInsurance] = useState(true);
  const [hasWorkPermit, setHasWorkPermit] = useState(true);
  const [isVacationBreak, setIsVacationBreak] = useState(false);
  const [weeklyWorkHours, setWeeklyWorkHours] = useState(18);

  // Section 19 Verify-Tag Sources with interactive check dates
  const [sources, setSources] = useState<VerifySourceItem[]>(VERIFY_TAG_SOURCES);

  const railEligible =
    !isCollegeStudentFare || ((hasValidIdStamp || hasEnrollmentCert) && !hasPromoStacking);

  const easyCardUrgent = !easyCardRegistered && easyCardDaysSinceFirstTap >= 15;
  const workHoursFlag =
    !hasWorkPermit || (!isVacationBreak && weeklyWorkHours >= 18);
  const workHoursOver = !isVacationBreak && weeklyWorkHours > 20;

  const arrivalRows = rows.filter((r) => r.is_arrival_setup);

  const markCheckedToday = (id: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setSources((prev) =>
      prev.map((s) => (s.id === id ? { ...s, dateChecked: today } : s))
    );
  };

  return (
    <div className="space-y-6">
      {/* Disclaimer Banner (Section 4.2 & 4.4) */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <div className="font-extrabold">
            {lang === 'zh'
              ? '僅供查核提醒（VERIFY 標籤），非法律、稅務或簽證建議'
              : 'Verify-Tag Reminders Only — Never Hard-Coded Legal, Visa, or Discount Facts'}
          </div>
          <p className="text-amber-900 mt-0.5">
            Every rule below carries a <strong>VERIFY</strong> tag with official portal links and
            check dates. Confirm current terms on the official website or your university
            international/academic affairs office before acting.
          </p>
        </div>
      </div>

      {/* Top Row: Rail Checker + ISIC & EasyCard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Rail & THSR Discount Checker */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <Train className="w-4 h-4 text-sky-600" />
              {lang === 'zh'
                ? '高鐵 / 台鐵大學生優惠檢查器'
                : 'Rail & THSR Student Discount Checker'}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
              VERIFY
            </span>
          </div>

          <label className="flex items-center gap-2 font-semibold text-stone-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isCollegeStudentFare}
              onChange={(e) => setIsCollegeStudentFare(e.target.checked)}
            />
            <span>Is this a university student discount fare (大學生優惠)?</span>
          </label>

          {isCollegeStudentFare && (
            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasValidIdStamp}
                  onChange={(e) => setHasValidIdStamp(e.target.checked)}
                />
                <span>Physical Student ID has current semester registration stamp (註冊章)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasEnrollmentCert}
                  onChange={(e) => setHasEnrollmentCert(e.target.checked)}
                />
                <span>Or carrying valid Certificate of Enrollment (在學證明)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-rose-800 font-medium">
                <input
                  type="checkbox"
                  checked={hasPromoStacking}
                  onChange={(e) => setHasPromoStacking(e.target.checked)}
                />
                <span>Trying to combine/stack with another voucher or promo?</span>
              </label>
            </div>
          )}

          <div
            className={`rounded-xl p-3 font-semibold flex items-start gap-2 ${
              railEligible
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border border-rose-200 text-rose-900'
            }`}
          >
            {railEligible ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            )}
            <span>
              {railEligible
                ? 'Checklist satisfied — still verify train eligibility & seat class on official THSR / TRA site.'
                : hasPromoStacking
                  ? 'FLAGGED: Student rail & THSR discounts generally cannot be stacked with other promotions!'
                  : 'FLAGGED: Carry a stamped Student ID or Certificate of Enrollment before boarding.'}
            </span>
          </div>
        </div>

        {/* ISIC & Student EasyCard */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-4 text-xs">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                {lang === 'zh'
                  ? 'ISIC 國際學生證 & 學生悠遊卡提醒'
                  : 'ISIC Perk Check & Student EasyCard Validity'}
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                VERIFY
              </span>
            </div>

            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3 space-y-2">
              <div className="font-bold text-stone-800">ISIC Foreign Student Check</div>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasIsicCard}
                    onChange={(e) => setHasIsicCard(e.target.checked)}
                  />
                  <span>Valid ISIC Card</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasForeignPassport}
                    onChange={(e) => setHasForeignPassport(e.target.checked)}
                  />
                  <span>Foreign Passport Present</span>
                </label>
              </div>
              <div
                className={`text-[11px] font-semibold ${
                  hasIsicCard && hasForeignPassport ? 'text-emerald-700' : 'text-amber-800'
                }`}
              >
                {hasIsicCard && hasForeignPassport
                  ? 'Both ISIC + Foreign Passport checked — verify specific merchant/TR-PASS terms.'
                  : 'Reminder: Some ISIC rail/merchant perks require BOTH a valid ISIC and foreign passport.'}
              </div>
            </div>

            <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-stone-800">Student EasyCard Fare Reminder</span>
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={easyCardRegistered}
                    onChange={(e) => setEasyCardRegistered(e.target.checked)}
                  />
                  <span>Named & School-Verified</span>
                </label>
              </div>
              <div className="flex items-center gap-3">
                <span>Days since 1st tap:</span>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={easyCardDaysSinceFirstTap}
                  onChange={(e) => setEasyCardDaysSinceFirstTap(parseInt(e.target.value, 10))}
                  className="flex-1"
                />
                <span className="font-mono-num font-bold">{easyCardDaysSinceFirstTap}d / 20d</span>
              </div>
              {easyCardUrgent && (
                <div className="text-rose-700 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    Warning: After day 20 without verification, EasyCard silently reverts to adult
                    fares!
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Compliance Checklist + Arrival Bucket */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-rose-600" />
              {lang === 'zh'
                ? '居留證(ARC)、健保(NHI)與工讀時數檢查（僅供參考）'
                : 'ARC, Health Insurance & Work-Hours Tracker (Informational)'}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
              VERIFY
            </span>
          </div>

          <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3 space-y-2">
            <div className="font-bold text-stone-800">
              1. Health Insurance (Group → 6-Month ARC → NHI)
            </div>
            <div className="flex flex-wrap gap-3 items-center">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={arcValid}
                  onChange={(e) => setArcValid(e.target.checked)}
                />
                <span>ARC Valid</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasGroupInsurance}
                  onChange={(e) => setHasGroupInsurance(e.target.checked)}
                />
                <span>Group Medical Insurance Active</span>
              </label>
              <label className="flex items-center gap-1.5">
                <span>Continuous ARC months:</span>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={monthsInTaiwan}
                  onChange={(e) => setMonthsInTaiwan(parseInt(e.target.value, 10) || 0)}
                  className="w-14 bg-white border border-stone-300 rounded px-1.5 py-0.5 font-mono-num"
                />
              </label>
            </div>
            <div
              className={`font-semibold ${
                !arcValid
                  ? 'text-rose-700'
                  : monthsInTaiwan >= 6
                    ? 'text-emerald-700'
                    : 'text-amber-800'
              }`}
            >
              {!arcValid
                ? 'FLAGGED: An expired ARC invalidates NHI eligibility — check with immigration & school international office immediately.'
                : monthsInTaiwan >= 6
                  ? '6+ continuous months reached — verify mandatory NHI enrollment via your school.'
                  : `Month ${monthsInTaiwan}/6: Keep group medical insurance active until completing 6 continuous months with ARC.`}
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3 space-y-2">
            <div className="font-bold text-stone-800">
              2. MOL Work Permit & Weekly Hours Tracker
            </div>
            <div className="flex flex-wrap gap-4 items-center">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasWorkPermit}
                  onChange={(e) => setHasWorkPermit(e.target.checked)}
                />
                <span>MOL Work Permit Approved</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVacationBreak}
                  onChange={(e) => setIsVacationBreak(e.target.checked)}
                />
                <span>Official Winter/Summer Break</span>
              </label>
            </div>
            <div className="flex items-center gap-3">
              <span>This week’s hours:</span>
              <input
                type="range"
                min={0}
                max={30}
                value={weeklyWorkHours}
                onChange={(e) => setWeeklyWorkHours(parseInt(e.target.value, 10))}
                className="flex-1"
              />
              <span className="font-mono-num font-bold">
                {weeklyWorkHours}h {isVacationBreak ? '(Break)' : '/ 20h max'}
              </span>
            </div>
            <div
              className={`font-semibold flex items-center gap-1.5 ${
                workHoursOver || !hasWorkPermit
                  ? 'text-rose-700'
                  : workHoursFlag
                    ? 'text-amber-800'
                    : 'text-emerald-700'
              }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                {!hasWorkPermit
                  ? 'FLAGGED: Do NOT start part-time work before obtaining an MOL Work Permit.'
                  : workHoursOver
                    ? 'FLAGGED: Exceeds 20 hours/week semester limit! Verify immediately.'
                    : workHoursFlag
                      ? 'Near Limit (≥18h): Leave buffer below the 20h/week semester limit.'
                      : 'Within safe weekly hours.'}
              </span>
            </div>
          </div>
        </div>

        {/* Arrival & Setup Bucket */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <PlaneLanding className="w-4 h-4 text-emerald-600" />
            {lang === 'zh'
              ? '抵台初期安頓分類 (Arrival & Setup)'
              : 'Arrival & Setup Bucket (SIM, Transit, Deposits, Insurance)'}
          </h3>
          <p className="text-stone-600">
            Tracks one-time arrival costs separately from weekly food/social burn so your Semester
            Runway stays realistic.
          </p>
          <div className="space-y-2">
            {arrivalRows.map((r) => (
              <div
                key={r.id}
                className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-stone-900">{r.item}</div>
                  <div className="text-[11px] text-stone-500">{r.raw_note}</div>
                </div>
                <span className="font-mono-num font-extrabold text-emerald-700">
                  NT${computeRowBreakdown(r).totalTwd.toFixed(0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 19: Verify-Tag Official Sources Table */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-stone-900">
            Section 19 · Verify-Tag Official Online Sources Table
          </h3>
          <p className="text-xs text-stone-600">
            Click any official online link to verify current regulations, then stamp today’s check
            date.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-bold uppercase text-stone-500">
                <th className="py-2.5 px-3">Rule to Verify</th>
                <th className="py-2.5 px-3">Official Source Online</th>
                <th className="py-2.5 px-3">Summary Note</th>
                <th className="py-2.5 px-3">Date Checked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sources.map((src) => (
                <tr key={src.id} className="hover:bg-stone-50/60">
                  <td className="py-2.5 px-3 font-bold text-stone-900 max-w-[230px]">
                    {lang === 'zh' ? src.ruleZh : src.ruleEn}
                  </td>
                  <td className="py-2.5 px-3">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-semibold underline"
                    >
                      <span>{src.officialSourceName}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                  <td className="py-2.5 px-3 text-stone-600 max-w-[340px]">
                    {lang === 'zh' ? src.summaryZh : src.summaryEn}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-semibold text-stone-800">
                        {src.dateChecked}
                      </span>
                      <button
                        type="button"
                        onClick={() => markCheckedToday(src.id)}
                        className="px-2 py-0.5 rounded bg-stone-100 hover:bg-teal-50 hover:text-teal-800 text-[10px] font-bold cursor-pointer"
                      >
                        Stamp Today
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
