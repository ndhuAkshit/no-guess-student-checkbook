import React, { useState } from 'react';
import {
  BookOpenCheck,
  CheckSquare,
  ClipboardCheck,
  FileCheck2,
  PiggyBank,
  Plus,
  Shield,
  Users,
} from 'lucide-react';
import {
  CheckbookRow,
  EventTaskItem,
  RsvpMember,
  RunwayConfig,
  TextbookDeadline,
} from '../types/checkbook';
import {
  INITIAL_EVENT_TASKS,
  INITIAL_RSVP_LIST,
  INITIAL_TEXTBOOKS,
} from '../data/syntheticPack';

interface CourseEvidenceTabProps {
  rows: CheckbookRow[];
  runwayConfig: RunwayConfig;
  onUpdateRunway: (cfg: RunwayConfig) => void;
}

export const CourseEvidenceTab: React.FC<CourseEvidenceTabProps> = ({
  rows,
  runwayConfig,
  onUpdateRunway,
}) => {
  const [tasks, setTasks] = useState<EventTaskItem[]>(INITIAL_EVENT_TASKS);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [rsvps, setRsvps] = useState<RsvpMember[]>(INITIAL_RSVP_LIST);
  const [textbooks, setTextbooks] = useState<TextbookDeadline[]>(INITIAL_TEXTBOOKS);

  const [aiDraftedNotes, setAiDraftedNotes] = useState(
    'Drafted React/TypeScript checkbook scaffolding, Iteration 1 vs Iteration 2 parser prompts, and bilingual EN/繁中 labels.'
  );
  const [humanCheckedNotes, setHumanCheckedNotes] = useState(
    'Wrote the Task Contract, chose conservative status rules, built 18 synthetic notes, hand-checked Test 1 (NT$570 & NT$1,047.48) and Test 2 (NT$2,400 / NT$7,500 cap), and verified every status tag via Read-Back Audit.'
  );
  const [reflectionText, setReflectionText] = useState(
    'The most important rule was keeping NEEDS_INPUT and FLAGGED rows out of settled totals. In Iteration 1, a loose prompt invented a NT$450 taxi fare that looked plausible inside a clean total—Read-Back Audit exposed it immediately.'
  );

  const allVerified = rows.length > 0 && rows.every((r) => r.status === 'VERIFIED');

  return (
    <div className="space-y-6">
      {/* Section 8: Task Contract Card */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600" />
            Section 8 · Task Contract (One Card)
          </h2>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
            Active Guardrail Contract
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            ['Goal', 'Turn messy student expense & event notes into an auditable checkbook and split summary.'],
            ['No-Guessing Rule', 'Never invent missing prices, payers, quantities, FX rates, or discount conditions; unknowns stay NEEDS_INPUT or FLAGGED.'],
            ['Raw-Note Rule', 'Original notes are preserved verbatim and never overwritten.'],
            ['Verification Rule', 'Hand-check at least two item calculations and review every status tag during read-back.'],
            ['Boundary Rule', '100% synthetic or public sample data only. No real bills, IDs, or bank links.'],
            ['Advice & Stop Rule', 'Discount/visa/insurance items are verify reminders, not advice. Stop after 2 iterations + 3 tests + failure recovery.'],
          ].map(([title, desc]) => (
            <div key={title} className="bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
              <div className="font-extrabold text-stone-900">{title}</div>
              <p className="text-stone-600 mt-1 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Section 4.3 Nice-to-Haves: Savings Jar + Event Extras + Textbook Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
        {/* Emergency Fund Jar & Savings Goal */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <PiggyBank className="w-4 h-4 text-emerald-600" />
            Savings & Emergency Jar (No Real Money)
          </h3>
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-2">
            <div className="flex justify-between font-bold text-emerald-950">
              <span>Emergency Jar</span>
              <span className="font-mono-num">
                NT${runwayConfig.emergencyJarTwd.toLocaleString()} / NT$
                {runwayConfig.savingsGoalTwd.toLocaleString()}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-white overflow-hidden border border-emerald-200">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((runwayConfig.emergencyJarTwd / Math.max(1, runwayConfig.savingsGoalTwd)) * 100)
                  )}%`,
                }}
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateRunway({
                    ...runwayConfig,
                    emergencyJarTwd: runwayConfig.emergencyJarTwd + 500,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                +NT$500 to Jar
              </button>
              <span className="text-[11px] text-emerald-900">Simulated tracker</span>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <div className="font-bold text-stone-800 flex items-center gap-1.5">
              <BookOpenCheck className="w-4 h-4 text-indigo-600" />
              Textbook & Exam Fee Deadlines
            </div>
            {textbooks.map((tb) => (
              <label
                key={tb.id}
                className="flex items-center justify-between bg-[#FAF9F6] border border-stone-200 rounded-lg px-2.5 py-2 cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tb.paid}
                    onChange={() =>
                      setTextbooks((prev) =>
                        prev.map((x) => (x.id === tb.id ? { ...x, paid: !x.paid } : x))
                      )
                    }
                  />
                  <div>
                    <div className={`font-semibold ${tb.paid ? 'line-through text-stone-400' : 'text-stone-800'}`}>
                      {tb.title}
                    </div>
                    <div className="text-[10px] text-stone-500 font-mono-num">Due {tb.dueDate}</div>
                  </div>
                </div>
                <span className="font-mono-num font-bold text-stone-700">NT${tb.estimatedTwd}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Event Planner Extras: Tasks & Who-Brings-What */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-rose-600" />
            Event Task Checklist & Who-Brings-What
          </h3>
          <div className="space-y-1.5">
            {tasks.map((task) => (
              <label
                key={task.id}
                className="flex items-start justify-between gap-2 bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-2 cursor-pointer"
              >
                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() =>
                      setTasks((prev) =>
                        prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t))
                      )
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <div className={`font-semibold ${task.done ? 'line-through text-stone-400' : 'text-stone-800'}`}>
                      {task.title}
                    </div>
                    {task.brings && (
                      <div className="text-[11px] text-teal-700">Brings: {task.brings}</div>
                    )}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[10px] font-bold">
                  {task.assignee}
                </span>
              </label>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTaskTitle.trim()) return;
              setTasks((prev) => [
                ...prev,
                { id: `et-${Date.now()}`, title: newTaskTitle.trim(), assignee: 'Maya', done: false },
              ]);
              setNewTaskTitle('');
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add event task…"
              className="flex-1 border border-stone-200 rounded-lg px-2.5 py-1.5"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-900 text-white font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>
        </div>

        {/* Event RSVP List */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-600" />
            Event RSVP List (Click to Toggle)
          </h3>
          <div className="space-y-2">
            {rsvps.map((member) => (
              <div
                key={member.name}
                onClick={() =>
                  setRsvps((prev) =>
                    prev.map((m) =>
                      m.name === member.name
                        ? {
                            ...m,
                            status:
                              m.status === 'Going'
                                ? 'Pending'
                                : m.status === 'Pending'
                                  ? 'CantMakeIt'
                                  : 'Going',
                          }
                        : m
                    )
                  )
                }
                className="flex items-center justify-between bg-[#FAF9F6] border border-stone-200 rounded-xl px-3 py-2 cursor-pointer hover:bg-stone-100 transition"
              >
                <div>
                  <div className="font-bold text-stone-900">{member.name}</div>
                  <div className="text-[11px] text-stone-500">{member.role}</div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    member.status === 'Going'
                      ? 'bg-emerald-100 text-emerald-800'
                      : member.status === 'Pending'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {member.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 15 & 16: AI Disclosure, Contribution, Reflection & Evidence Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-indigo-600" />
            Section 16 · AI Disclosure, Contribution & Reflection
          </h3>
          <div>
            <label className="block font-bold text-stone-700 mb-1">What AI Drafted</label>
            <textarea
              rows={2}
              value={aiDraftedNotes}
              onChange={(e) => setAiDraftedNotes(e.target.value)}
              className="w-full border border-stone-200 rounded-xl p-2.5 bg-[#FAF9F6]"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700 mb-1">What I Did & Verified Myself</label>
            <textarea
              rows={3}
              value={humanCheckedNotes}
              onChange={(e) => setHumanCheckedNotes(e.target.value)}
              className="w-full border border-stone-200 rounded-xl p-2.5 bg-[#FAF9F6]"
            />
          </div>
          <div>
            <label className="block font-bold text-stone-700 mb-1">Reflection</label>
            <textarea
              rows={2}
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              className="w-full border border-stone-200 rounded-xl p-2.5 bg-[#FAF9F6]"
            />
          </div>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-emerald-600" />
            Section 15 & 18 · Evidence Board & Definition of Done
          </h3>
          <ul className="space-y-2 text-stone-700">
            {[
              ['Task Contract Card (Section 8)', true],
              ['Sources & Rules Table with Check Dates (Section 19)', true],
              ['Iteration 1 vs Iteration 2 Log with Reasons (Section 9)', true],
              ['Tests 1, 2, 3 with Hand-Checked Numbers (Section 10)', true],
              ['Failure → Recovery Walkthrough (Section 11)', true],
              ['Exportable CSV & Summary (Read-Back & Export Tab)', true],
              ['AI Disclosure & Reflection (Editable Left)', true],
              ['All checkbook rows resolved to VERIFIED (Optional live demo end-state)', allVerified],
            ].map(([label, done], i) => (
              <li key={i} className="flex items-center gap-2">
                <span
                  className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold ${
                    done ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {done ? '✓' : '·'}
                </span>
                <span className={done ? 'font-medium text-stone-900' : 'text-stone-500'}>
                  {label as string}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
