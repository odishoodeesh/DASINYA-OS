/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — Auto Class Timetable Generator Workspace
 * Conflict-free weekly timetable generator across all 16 classes (1A–9A)
 * with Teacher Clash Verification, Weekly Period Quotas, Class & Teacher Views,
 * and 1-Click Publish to School Portals.
 */

import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  DAYS_OF_WEEK,
  DEFAULT_WEEKLY_QUOTAS,
  GENERATOR_CLASSES,
  GeneratedTimetableResult,
  TeacherLoadStats,
  WeeklySubjectQuota,
  analyzeTimetableConflicts,
  generateConflictFreeTimetable,
} from '../data/timetableGenerator';
import { CLASS_TIMETABLES, DayTimetable } from '../data/classSchedules';
import { TEACHER_ACCOUNTS } from '../data/teacherPortal';
import { Language, formatGradeLabel, getTranslatedSubject } from '../lib/translations';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  Printer,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  UserCheck,
} from 'lucide-react';

interface AutoTimetableGeneratorViewProps {
  publishedTimetables: Record<string, DayTimetable[]> | null;
  onPublishTimetables: (next: Record<string, DayTimetable[]> | null) => void;
  language: Language;
}

export const AutoTimetableGeneratorView: React.FC<AutoTimetableGeneratorViewProps> = ({
  publishedTimetables,
  onPublishTimetables,
  language,
}) => {
  const [quotas, setQuotas] = useState<
    Record<'g13' | 'g46' | 'g78' | 'g9', WeeklySubjectQuota>
  >(() => JSON.parse(JSON.stringify(DEFAULT_WEEKLY_QUOTAS)));
  const [avoidConsecutive, setAvoidConsecutive] = useState(true);
  const [prioritizeMorningCore, setPrioritizeMorningCore] = useState(true);
  const [showQuotaConfig, setShowQuotaConfig] = useState(false);

  const [draftResult, setDraftResult] = useState<GeneratedTimetableResult>(() => {
    const base = publishedTimetables || CLASS_TIMETABLES;
    const analysis = analyzeTimetableConflicts(base);
    return {
      timetables: JSON.parse(JSON.stringify(base)),
      conflicts: analysis.conflicts,
      teacherLoads: analysis.teacherLoads,
      totalClasses: Object.keys(base).length,
      totalPeriods: Object.values(base).reduce(
        (acc, days) => acc + days.reduce((dAcc, d) => dAcc + d.periods.length, 0),
        0
      ),
      generatedAt: '',
      seedUsed: 0,
    };
  });

  const [viewMode, setViewMode] = useState<'by_class' | 'by_teacher'>('by_class');
  const [selectedClassKey, setSelectedClassKey] = useState<string>('Grade 1-Class A');
  const [selectedTeacherName, setSelectedTeacherName] = useState<string>(
    TEACHER_ACCOUNTS[0]?.name || ''
  );
  const [notice, setNotice] = useState<string | null>(null);

  const handleGenerateNow = () => {
    const res = generateConflictFreeTimetable({
      avoidConsecutiveSameSubject: avoidConsecutive,
      prioritizeCoreInMorning: prioritizeMorningCore,
      maxAttempts: 16,
      quotasByCycle: quotas,
    });
    setDraftResult(res);
    setNotice(
      res.conflicts.length === 0
        ? `Generated conflict-free timetable across ${res.totalClasses} classes (${res.totalPeriods} periods) with 0 teacher clashes!`
        : `Generated timetable across ${res.totalClasses} classes (${res.conflicts.length} teacher overlap warning(s) noted).`
    );
  };

  const handlePublishDraft = () => {
    onPublishTimetables(draftResult.timetables);
    setNotice(
      'Published generated timetable to Parent, Student, and Teacher views!'
    );
  };

  const handleResetToOfficial = () => {
    onPublishTimetables(null);
    const analysis = analyzeTimetableConflicts(CLASS_TIMETABLES);
    setDraftResult({
      timetables: JSON.parse(JSON.stringify(CLASS_TIMETABLES)),
      conflicts: analysis.conflicts,
      teacherLoads: analysis.teacherLoads,
      totalClasses: Object.keys(CLASS_TIMETABLES).length,
      totalPeriods: Object.values(CLASS_TIMETABLES).reduce(
        (acc, days) => acc + days.reduce((dAcc, d) => dAcc + d.periods.length, 0),
        0
      ),
      generatedAt: '',
      seedUsed: 0,
    });
    setNotice('Restored original official school class timetable.');
  };

  const handleExportWorkbook = () => {
    const wb = XLSX.utils.book_new();
    for (const cls of GENERATOR_CLASSES) {
      const key = `${cls.grade}-${cls.section}`;
      const days = draftResult.timetables[key] || [];
      const rows = days.map((d) => {
        const row: Record<string, string> = { Day: d.dayEn };
        d.periods.forEach((p) => {
          row[`P${p.period} (${p.time})`] = `${p.subject} — ${p.teacher}`;
        });
        return row;
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, cls.classCode);
    }
    XLSX.writeFile(wb, 'Dasinya_Generated_Class_Timetables.xlsx');
  };

  const selectedDays: DayTimetable[] =
    draftResult.timetables[selectedClassKey] || CLASS_TIMETABLES['Grade 1-Class A'];

  // Compute teacher weekly schedule across all classes
  const teacherScheduleGrid = useMemo(() => {
    const targetLower = selectedTeacherName.trim().toLowerCase();
    const grid: Record<string, Record<number, { classCode: string; subject: string } | null>> = {};
    for (const d of DAYS_OF_WEEK) {
      grid[d.dayKey] = {};
      for (let p = 1; p <= 7; p++) {
        grid[d.dayKey][p] = null;
      }
    }

    for (const cls of GENERATOR_CLASSES) {
      const key = `${cls.grade}-${cls.section}`;
      const days = draftResult.timetables[key] || [];
      for (const day of days) {
        for (const per of day.periods) {
          const teacherCell = per.teacher.trim().toLowerCase();
          if (
            teacherCell === targetLower ||
            (targetLower && teacherCell.includes(targetLower.split(' ')[0]))
          ) {
            if (!grid[day.dayKey][per.period]) {
              grid[day.dayKey][per.period] = {
                classCode: cls.classCode,
                subject: per.subject,
              };
            }
          }
        }
      }
    }
    return grid;
  }, [draftResult.timetables, selectedTeacherName]);

  const activeTeacherStat: TeacherLoadStats | undefined = draftResult.teacherLoads.find(
    (l) => l.teacherName.toLowerCase() === selectedTeacherName.toLowerCase()
  );

  return (
    <div className="space-y-6">
      {/* Generator Control Header */}
      <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_22px_rgba(0,135,165,0.06)] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00A887] to-[#1A1D4E] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-[#FF7F2A]" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-black text-[#1A1D4E]">
                  Auto Class Timetable Generator
                </h3>
                {publishedTimetables ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-extrabold uppercase">
                    Custom Timetable Published
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EEF0FF] text-[#1A1D4E] border border-[#D8E1FF] text-[10px] font-extrabold uppercase">
                    Official Baseline Active
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B70A6] mt-0.5">
                Automatically distributes all weekly periods across Grades 1–9 (16 classes, 5 days × 7 periods) without double-booking any teacher.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQuotaConfig((v) => !v)}
              className="px-3 py-2 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] text-[#1A1D4E] border border-[#D8E1FF] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5 text-[#0087A5]" />
              <span>{showQuotaConfig ? 'Hide Weekly Quotas' : 'Edit Subject Quotas'}</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateNow}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B35A8] to-[#0087A5] hover:opacity-95 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Sparkles className="w-4 h-4 text-[#FF7F2A]" />
              <span>Auto-Generate Timetables</span>
            </button>

            <button
              type="button"
              onClick={handlePublishDraft}
              className="px-4 py-2 rounded-xl bg-[#00A887] hover:bg-[#008F72] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>Publish to Portals</span>
            </button>

            <button
              type="button"
              onClick={handleResetToOfficial}
              className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#D8E1FF] text-[#454A87] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Official</span>
            </button>
          </div>
        </div>

        {/* Metrics & Constraint Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#E1E9FF]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF0FF] text-[#1A1D4E] text-xs font-extrabold">
              <Layers className="w-3.5 h-3.5 text-[#0087A5]" />
              {draftResult.totalClasses} Classes ({draftResult.totalPeriods} Periods/Wk)
            </span>
            {draftResult.conflicts.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                0 Teacher Clashes Detected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {draftResult.conflicts.length} Shared Slot Note(s)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#454A87]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={avoidConsecutive}
                onChange={(e) => setAvoidConsecutive(e.target.checked)}
                className="accent-[#0087A5]"
              />
              <span>Spread Same Subject Across Days</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={prioritizeMorningCore}
                onChange={(e) => setPrioritizeMorningCore(e.target.checked)}
                className="accent-[#0087A5]"
              />
              <span>Core Subjects in Morning</span>
            </label>
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Collapsible Weekly Quota Editor */}
        {showQuotaConfig && (
          <div className="bg-[#F8FAFF] border border-[#E1E9FF] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#1A1D4E]">
                Weekly Subject Period Quotas (Target: 35 Periods / Class / Week)
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuotas(JSON.parse(JSON.stringify(DEFAULT_WEEKLY_QUOTAS)))
                }
                className="text-[11px] font-bold text-[#0087A5] hover:underline cursor-pointer"
              >
                Restore Default Quotas
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  { key: 'g13', label: 'Grades 1–3' },
                  { key: 'g46', label: 'Grades 4–6' },
                  { key: 'g78', label: 'Grades 7–8' },
                  { key: 'g9', label: 'Grade 9' },
                ] as const
              ).map((cyc) => {
                const cycleMap = quotas[cyc.key];
                const sum = Object.values(cycleMap).reduce((a, b) => a + b, 0);
                return (
                  <div
                    key={cyc.key}
                    className="bg-white border border-[#E1E9FF] rounded-2xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between border-b border-[#E1E9FF] pb-1.5">
                      <span className="text-xs font-black text-[#1A1D4E]">{cyc.label}</span>
                      <span
                        className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full ${
                          sum === 35
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {sum} / 35
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                      {Object.entries(cycleMap).map(([sub, cnt]) => (
                        <div
                          key={sub}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="font-semibold text-[#454A87] truncate">{sub}</span>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={cnt}
                            onChange={(e) => {
                              const val = Math.max(0, Math.min(10, Number(e.target.value) || 0));
                              setQuotas((prev) => ({
                                ...prev,
                                [cyc.key]: { ...prev[cyc.key], [sub]: val },
                              }));
                            }}
                            className="w-14 px-2 py-0.5 border border-[#D8E1FF] rounded-lg text-center font-mono font-bold"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Inspection Bar: Class View vs Teacher View + Export */}
      <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E1E9FF]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('by_class')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'by_class'
                  ? 'bg-[#1A1D4E] text-white'
                  : 'bg-[#F5F6FF] text-[#454A87]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Inspect by Class (1A–9A)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('by_teacher')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'by_teacher'
                  ? 'bg-[#1A1D4E] text-white'
                  : 'bg-[#F5F6FF] text-[#454A87]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Inspect by Teacher Schedule</span>
            </button>

            {viewMode === 'by_class' ? (
              <select
                value={selectedClassKey}
                onChange={(e) => setSelectedClassKey(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-extrabold text-[#1A1D4E]"
              >
                {GENERATOR_CLASSES.map((c) => (
                  <option key={c.classCode} value={`${c.grade}-${c.section}`}>
                    {c.classCode} — {formatGradeLabel(c.grade, language)} ({c.section})
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={selectedTeacherName}
                onChange={(e) => setSelectedTeacherName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-extrabold text-[#1A1D4E]"
              >
                {TEACHER_ACCOUNTS.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.subjectLabel})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleExportWorkbook}
              className="px-3.5 py-2 rounded-xl bg-[#0087A5] hover:bg-[#00738D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export All 16 Classes (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-[#EEF0FF] text-[#1A1D4E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Grid View */}
        {viewMode === 'by_class' ? (
          <div className="overflow-x-auto border border-[#C8E5EC] rounded-2xl">
            <table className="w-full min-w-[820px] text-xs border-collapse">
              <thead className="bg-[#F0F8FA] border-b border-[#C8E5EC] text-[#0D2D35] font-extrabold">
                <tr>
                  <th className="py-3 px-3 text-left">Day</th>
                  {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                    <th key={p} className="py-3 px-2.5 text-center">
                      <div>Period {p}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E9FF]">
                {selectedDays.map((day) => (
                  <tr key={day.dayKey} className="hover:bg-[#F8FAFF]">
                    <td className="py-3 px-3 font-black text-[#1A1D4E] bg-[#F5F6FF]/50 whitespace-nowrap">
                      {day.dayEn}
                    </td>
                    {day.periods.map((slot) => (
                      <td key={slot.period} className="py-2.5 px-2 text-center align-top">
                        <div className="p-2 rounded-xl bg-[#F8FAFF] border border-[#E1E9FF] space-y-0.5">
                          <div className="font-black text-[#1A1D4E]">
                            {getTranslatedSubject(slot.subject, language)}
                          </div>
                          <div className="text-[10px] text-[#0087A5] font-semibold truncate">
                            {slot.teacher}
                          </div>
                          <div className="text-[9px] font-mono text-[#8C90C2]">{slot.time}</div>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-3">
            {activeTeacherStat && (
              <div className="text-xs font-bold text-[#0087A5]">
                Weekly Teaching Load for {selectedTeacherName}:{' '}
                <span className="text-[#1A1D4E] font-black">
                  {activeTeacherStat.totalPeriods} Periods / Week
                </span>
              </div>
            )}
            <div className="overflow-x-auto border border-[#C8E5EC] rounded-2xl">
              <table className="w-full min-w-[780px] text-xs border-collapse">
                <thead className="bg-[#F0F8FA] border-b border-[#C8E5EC] text-[#0D2D35] font-extrabold">
                  <tr>
                    <th className="py-3 px-3 text-left">Day</th>
                    {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                      <th key={p} className="py-3 px-2.5 text-center">
                        Period {p}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E9FF]">
                  {DAYS_OF_WEEK.map((d) => (
                    <tr key={d.dayKey}>
                      <td className="py-3 px-3 font-black text-[#1A1D4E] bg-[#F5F6FF]/50">
                        {d.dayEn}
                      </td>
                      {[1, 2, 3, 4, 5, 6, 7].map((p) => {
                        const cell = teacherScheduleGrid[d.dayKey]?.[p];
                        return (
                          <td key={p} className="py-2.5 px-2 text-center">
                            {cell ? (
                              <div className="p-2 rounded-xl bg-[#E6FAF6] border border-[#B6EADF]">
                                <div className="font-mono font-black text-[#00876A]">
                                  {cell.classCode}
                                </div>
                                <div className="text-[11px] font-bold text-[#1A1D4E]">
                                  {cell.subject}
                                </div>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-300 font-mono">Free</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
