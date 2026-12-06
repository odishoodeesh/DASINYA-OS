/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Admin Official Report Cards Studio:
 *  - Filter by Grade, Class, or Student search
 *  - Preview exact Ministry Report Card (Grades 1-3 & Grades 4-9 templates)
 *  - Download Individual PDF OR Bulk Multi-Page Portrait A4 PDF
 *  - Optional Term 2 / Second Attempt / Added & Granted Marks / Note editor
 */

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Filter,
  Loader2,
  Printer,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import { StudentRecord } from '../data/importedStudents';
import { DailySubjectRecord, isGrade13 } from '../data/teacherPortal';
import {
  GRADE13_TEMPLATE_SUBJECTS,
  GRADE49_BASE_TEMPLATE_SUBJECTS,
  StudentReportCardOverride,
  computeGrade13ReportData,
  computeGrade49ReportData,
} from '../data/reportCards';
import { A4PaperPreviewFrame, OfficialReportCard } from './OfficialReportCard';
import {
  ReportCardPdfProgress,
  exportReportCardsPdf,
  printSingleReportCardElement,
} from '../lib/reportCardPdf';
import { Language, formatClassLabel, formatGradeLabel } from '../lib/translations';

export interface AdminReportCardsViewProps {
  students: StudentRecord[];
  dailyRecords: Record<string, DailySubjectRecord>;
  schoolStructure: Record<string, string[]>;
  gradeCurriculum: Record<string, Array<{ name: string; code: string; category: string }>>;
  reportCardOverrides: Record<string, StudentReportCardOverride>;
  onUpdateReportCardOverride: (studentId: string, next: StudentReportCardOverride | null) => void;
  schoolLogoUrl: string;
  language: Language;
}

export const AdminReportCardsView: React.FC<AdminReportCardsViewProps> = ({
  students,
  dailyRecords,
  schoolStructure,
  gradeCurriculum,
  reportCardOverrides,
  onUpdateReportCardOverride,
  schoolLogoUrl,
  language,
}) => {
  const gradeKeys = useMemo(() => Object.keys(schoolStructure), [schoolStructure]);
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => students[0]?.id || '');
  const [showEditor, setShowEditor] = useState<boolean>(false);

  const [busyMode, setBusyMode] = useState<'single' | 'bulk' | null>(null);
  const [pdfProgress, setPdfProgress] = useState<ReportCardPdfProgress | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const availableSections = useMemo(() => {
    if (gradeFilter === 'ALL') return [];
    return schoolStructure[gradeFilter] || ['Class A'];
  }, [gradeFilter, schoolStructure]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (gradeFilter !== 'ALL' && s.grade !== gradeFilter) return false;
      if (sectionFilter !== 'ALL' && s.section !== sectionFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        `${s.grade} ${s.section}`.toLowerCase().includes(q)
      );
    });
  }, [students, gradeFilter, sectionFilter, searchQuery]);

  const activeStudent = useMemo(() => {
    return (
      filteredStudents.find((s) => s.id === selectedStudentId) ||
      filteredStudents[0] ||
      students[0] ||
      null
    );
  }, [filteredStudents, selectedStudentId, students]);

  const handleDownloadSingle = async (student: StudentRecord) => {
    if (busyMode) return;
    setBusyMode('single');
    setNotice(null);
    setPdfProgress(null);
    try {
      await exportReportCardsPdf({
        students: [student],
        dailyRecords,
        gradeCurriculum,
        overridesByStudent: reportCardOverrides,
        schoolLogoUrl,
        onProgress: (p) => setPdfProgress(p),
      });
      setNotice({
        ok: true,
        text:
          language === 'ku'
            ? `کارناما قوتابی (${student.name}) ب PDF هاتە داگرتن`
            : language === 'ar'
            ? `تم تنزيل شهادة الطالب (${student.name}) بصيغة PDF`
            : `Downloaded Report Card PDF for ${student.name}.`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Report Card PDF export failed.',
      });
    } finally {
      setBusyMode(null);
      setPdfProgress(null);
    }
  };

  const handleBulkDownload = async () => {
    if (busyMode || filteredStudents.length === 0) return;
    setBusyMode('bulk');
    setNotice(null);
    setPdfProgress(null);
    try {
      const scopeTag =
        gradeFilter === 'ALL'
          ? 'All_Grades'
          : sectionFilter === 'ALL'
          ? gradeFilter.replace(/\s+/g, '_')
          : `${gradeFilter}_${sectionFilter}`.replace(/\s+/g, '_');

      await exportReportCardsPdf({
        students: filteredStudents,
        dailyRecords,
        gradeCurriculum,
        overridesByStudent: reportCardOverrides,
        schoolLogoUrl,
        filename: `Dasinya_Report_Cards_${scopeTag}_${filteredStudents.length}_Students.pdf`,
        onProgress: (p) => setPdfProgress(p),
      });

      setNotice({
        ok: true,
        text:
          language === 'ku'
            ? `${filteredStudents.length} کارنامە د ئێک فایلێ PDF دا هاتنە داگرتن`
            : language === 'ar'
            ? `تم تنزيل ${filteredStudents.length} شهادة مدرسية في ملف PDF واحد بنجاح`
            : `Successfully exported ${filteredStudents.length} Report Cards into a single Portrait A4 PDF.`,
      });
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : 'Bulk Report Card PDF export failed.',
      });
    } finally {
      setBusyMode(null);
      setPdfProgress(null);
    }
  };

  const updateActiveOverride = (updater: (prev: StudentReportCardOverride) => StudentReportCardOverride) => {
    if (!activeStudent) return;
    const prev = reportCardOverrides[activeStudent.id] || {};
    onUpdateReportCardOverride(activeStudent.id, updater(prev));
  };

  const parseNumInput = (raw: string): number | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  };

  const activeIsG13 = activeStudent ? isGrade13(activeStudent.grade) : true;
  const activeOverride = activeStudent ? reportCardOverrides[activeStudent.id] || {} : {};

  const activeG49SubjectSpecs = useMemo(() => {
    if (!activeStudent || activeIsG13) return [];
    const baseSet = new Set(
      GRADE49_BASE_TEMPLATE_SUBJECTS.map((s) => s.subjectKey.toLowerCase())
    );
    const extras = (gradeCurriculum[activeStudent.grade] || [])
      .filter((c) => !baseSet.has(c.name.toLowerCase()))
      .map((c) => ({ displayLabel: c.name.toUpperCase(), subjectKey: c.name }));
    return [...GRADE49_BASE_TEMPLATE_SUBJECTS, ...extras];
  }, [activeStudent, activeIsG13, gradeCurriculum]);

  return (
    <div className="space-y-5">
      {/* Top Bulk Controls Banner */}
      <div className="bg-gradient-to-br from-[#1A1D4E] via-[#0B5373] to-[#0E7B9C] text-white rounded-3xl p-5 sm:p-6 shadow-[0_10px_28px_rgba(14,123,156,0.24)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[10px] font-mono font-bold uppercase tracking-wider">
              <Award className="w-3.5 h-3.5 text-[#00D4AA]" />
              <span>
                {language === 'ku'
                  ? 'کارنامێن فەرمی یێن قوتابیان (A4)'
                  : language === 'ar'
                  ? 'الشهادات المدرسية الرسمية (A4)'
                  : 'Official Ministry Report Cards (Portrait A4)'}
              </span>
            </span>
            <h3 className="text-xl sm:text-2xl font-black">
              {language === 'ku'
                ? 'پێشاندان و داگرتنا کارنامێن فەرمی (تاکی و کۆم)'
                : language === 'ar'
                ? 'معاينة وتنزيل الشهادات الرسمية (فردي وجماعي)'
                : 'Official Report Cards — Individual & Bulk PDF'}
            </h3>
            <p className="text-xs text-white/85 max-w-2xl">
              {language === 'ku'
                ? 'دیزاینا فەرمی یا بازنێ ئێکێ (پۆلێن ١–٣) و بازنێ دووێ (پۆلێن ٤–٩) دگەل نمرێن تۆمارکری یێن مامۆستایان.'
                : language === 'ar'
                ? 'القالب الرسمي الدقيق للصفوف (١-٣) والصفوف (٤-٩) مع سحب الدرجات التلقائي وإمكانية التنزيل الفردي أو الجماعي.'
                : 'Exact Grades 1–3 and Grades 4–9 official templates auto-populated from live student records & marks. Export one student or an entire class/school into one multi-page Portrait A4 PDF.'}
            </p>
          </div>

          <button
            type="button"
            disabled={Boolean(busyMode) || filteredStudents.length === 0}
            onClick={handleBulkDownload}
            className="px-5 py-3 rounded-2xl bg-[#00A887] hover:bg-[#008E72] disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all shrink-0"
          >
            {busyMode === 'bulk' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>
              {busyMode === 'bulk' && pdfProgress
                ? `PDF ${pdfProgress.current} / ${pdfProgress.total}...`
                : language === 'ku'
                ? `داگرتنا هەمی ب کۆم (${filteredStudents.length} کارنامە)`
                : language === 'ar'
                ? `تنزيل جماعي PDF (${filteredStudents.length} شهادة)`
                : `Bulk Download PDF (${filteredStudents.length} Cards)`}
            </span>
          </button>
        </div>

        {/* Scope Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/15">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-[#2AD4FF]" />
              <select
                value={gradeFilter}
                onChange={(e) => {
                  setGradeFilter(e.target.value);
                  setSectionFilter('ALL');
                }}
                className="bg-white/15 border border-white/30 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
              >
                <option value="ALL" className="text-[#1A1D4E]">
                  All Grades (1 – 9)
                </option>
                {gradeKeys.map((g) => (
                  <option key={g} value={g} className="text-[#1A1D4E]">
                    {formatGradeLabel(g, language)}
                  </option>
                ))}
              </select>
            </div>

            {gradeFilter !== 'ALL' && (
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="bg-white/15 border border-white/30 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
              >
                <option value="ALL" className="text-[#1A1D4E]">
                  All Classes
                </option>
                {availableSections.map((sec) => (
                  <option key={sec} value={sec} className="text-[#1A1D4E]">
                    {formatClassLabel(sec, language)}
                  </option>
                ))}
              </select>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/70 absolute left-3 top-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student name, ID, roll..."
                className="pl-8 pr-3 py-1.5 bg-white/15 border border-white/30 rounded-xl text-xs w-56 text-white placeholder:text-white/65 focus:outline-none"
              />
            </div>
          </div>

          {pdfProgress && (
            <div className="flex items-center gap-2 text-[11px] font-mono bg-white/15 px-3 py-1 rounded-xl">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00D4AA]" />
              <span>
                Page {pdfProgress.current} / {pdfProgress.total} — {pdfProgress.studentName}
              </span>
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[265px_1fr] gap-4 items-start">
        {/* Left Student Roster Picker */}
        <div className="bg-white border border-[#E1E9FF] rounded-3xl p-4 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#E1E9FF]">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0E7B9C]" />
              <h4 className="text-xs font-black text-[#1A1D4E]">
                Students ({filteredStudents.length})
              </h4>
            </div>
            <span className="text-[10px] font-mono text-[#6B70A6]">Click to preview</span>
          </div>

          <div className="max-h-[680px] overflow-y-auto space-y-1.5 pr-1">
            {filteredStudents.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#8C90C2]">
                No students match your current filter.
              </div>
            ) : (
              filteredStudents.map((s) => {
                const isSelected = activeStudent?.id === s.id;
                const gradedCount = isGrade13(s.grade)
                  ? computeGrade13ReportData(s, dailyRecords, reportCardOverrides[s.id])
                      .gradedEntriesCount
                  : computeGrade49ReportData(
                      s,
                      dailyRecords,
                      gradeCurriculum[s.grade] || [],
                      reportCardOverrides[s.id]
                    ).gradedEntriesCount;

                return (
                  <div
                    key={s.id}
                    className={`rounded-2xl border p-2.5 transition-all flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#E9F5F8] border-[#0E7B9C] shadow-xs'
                        : 'bg-[#F8FAFF] border-[#E1E9FF] hover:border-[#0E7B9C]/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(s.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div dir="auto" className="text-xs font-bold text-[#1A1D4E] truncate">
                        {s.name}
                      </div>
                      <div className="text-[10px] text-[#6B70A6] font-mono flex items-center gap-2 mt-0.5">
                        <span>{s.id}</span>
                        <span>•</span>
                        <span>
                          {s.grade} {s.section.replace('Class ', '')}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        title="Auto-fetched subjects with marks"
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                          gradedCount > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {gradedCount}m
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(busyMode)}
                        onClick={() => handleDownloadSingle(s)}
                        title={`Download PDF for ${s.name}`}
                        className="p-1.5 rounded-lg bg-white border border-[#D8E1FF] hover:border-[#0E7B9C] text-[#0E7B9C] cursor-pointer disabled:opacity-50"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Live Template Preview & Actions */}
        {activeStudent && (
          <div className="space-y-4 min-w-0">
            <div className="bg-white border border-[#E1E9FF] rounded-3xl p-4 shadow-[0_6px_20px_rgba(0,135,165,0.05)] flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 dir="auto" className="text-sm sm:text-base font-black text-[#1A1D4E]">
                    {activeStudent.name}
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#E9F5F8] text-[#0E7B9C] text-[10px] font-bold font-mono">
                    {activeIsG13 ? 'Grades 1–3 Official Template' : 'Grades 4–9 Official Template'}
                  </span>
                </div>
                <p className="text-[11px] text-[#6B70A6] font-mono mt-0.5">
                  Serial: {activeStudent.id} • Reg: {activeStudent.rollNumber} •{' '}
                  {activeStudent.grade} - {activeStudent.section}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEditor((prev) => !prev)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-all ${
                    showEditor
                      ? 'bg-[#1A1D4E] text-white border-[#1A1D4E]'
                      : 'bg-[#F5F6FF] text-[#1A1D4E] border-[#D8E1FF] hover:bg-[#E1E9FF]'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Term 2 / Note Entry</span>
                </button>

                <button
                  type="button"
                  onClick={() => printSingleReportCardElement('admin-preview-report-card')}
                  className="px-3 py-2 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] border border-[#D8E1FF] text-[#1A1D4E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(busyMode)}
                  onClick={() => handleDownloadSingle(activeStudent)}
                  className="px-4 py-2 rounded-xl bg-[#0E7B9C] hover:bg-[#0B6580] disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  {busyMode === 'single' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>Download Individual PDF</span>
                </button>
              </div>
            </div>

            {/* Optional Term 2 / Second Attempt / Added & Granted Marks Editor */}
            {showEditor && (
              <div className="bg-white border border-[#C8E5EC] rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E1E9FF]">
                  <div>
                    <h5 className="text-xs font-black text-[#1A1D4E]">
                      Optional Second Course / Semester, Second Attempt &amp; Summary Overrides
                    </h5>
                    <p className="text-[11px] text-[#6B70A6]">
                      First Course / First Semester marks are automatically synced from Teacher Daily Records &amp; Official Uploads.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateReportCardOverride(activeStudent.id, null)}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear Overrides</span>
                  </button>
                </div>

                {activeIsG13 ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <label className="block">
                        <span className="font-bold text-[#454A87] block mb-1">
                          First Attempt Result Box Override
                        </span>
                        <input
                          type="text"
                          value={activeOverride.firstAttemptResult || ''}
                          onChange={(e) =>
                            updateActiveOverride((prev) => ({
                              ...prev,
                              firstAttemptResult: e.target.value,
                            }))
                          }
                          placeholder="Auto-calculated when both courses filled (or type custom e.g. Pass)"
                          className="w-full px-3 py-1.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs"
                        />
                      </label>
                      <label className="block">
                        <span className="font-bold text-[#454A87] block mb-1">
                          Academic Year Label
                        </span>
                        <input
                          type="text"
                          value={activeOverride.academicYearLabel ?? '(2027-2026)'}
                          onChange={(e) =>
                            updateActiveOverride((prev) => ({
                              ...prev,
                              academicYearLabel: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-1.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-mono"
                        />
                      </label>
                    </div>

                    <div className="overflow-x-auto border border-[#E1E9FF] rounded-2xl">
                      <table className="w-full text-[11px] text-left">
                        <thead className="bg-[#F5F6FF] text-[#1A1D4E] font-bold">
                          <tr>
                            <th className="py-2 px-2.5">Subject</th>
                            <th className="py-2 px-1.5 text-center">2nd C. E1 (/25)</th>
                            <th className="py-2 px-1.5 text-center">2nd C. E2 (/25)</th>
                            <th className="py-2 px-1.5 text-center">2nd C. E3 (/25)</th>
                            <th className="py-2 px-1.5 text-center">2nd C. E4 (/25)</th>
                            <th className="py-2 px-1.5 text-center">2nd Attempt (/100)</th>
                            <th className="py-2 px-2">Note</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E1E9FF]">
                          {GRADE13_TEMPLATE_SUBJECTS.map((spec) => {
                            const subOv = activeOverride.g13Subjects?.[spec.subjectKey] || {};
                            const setSubField = (
                              field: 'c2e1' | 'c2e2' | 'c2e3' | 'c2e4' | 'secondAttemptExam',
                              val: string
                            ) => {
                              updateActiveOverride((prev) => ({
                                ...prev,
                                g13Subjects: {
                                  ...(prev.g13Subjects || {}),
                                  [spec.subjectKey]: {
                                    ...(prev.g13Subjects?.[spec.subjectKey] || {}),
                                    [field]: parseNumInput(val),
                                  },
                                },
                              }));
                            };

                            return (
                              <tr key={spec.subjectKey}>
                                <td className="py-1.5 px-2.5 font-bold text-[#1A1D4E]">
                                  {spec.displayLabel}
                                </td>
                                {(['c2e1', 'c2e2', 'c2e3', 'c2e4', 'secondAttemptExam'] as const).map(
                                  (f) => (
                                    <td key={f} className="py-1 px-1 text-center">
                                      <input
                                        type="number"
                                        min={0}
                                        max={f === 'secondAttemptExam' ? 100 : 25}
                                        value={subOv[f] ?? ''}
                                        onChange={(e) => setSubField(f, e.target.value)}
                                        className="w-14 px-1.5 py-1 text-center rounded-lg border border-[#D8E1FF] bg-white font-mono"
                                      />
                                    </td>
                                  )
                                )}
                                <td className="py-1 px-1.5">
                                  <input
                                    type="text"
                                    value={subOv.note || ''}
                                    onChange={(e) =>
                                      updateActiveOverride((prev) => ({
                                        ...prev,
                                        g13Subjects: {
                                          ...(prev.g13Subjects || {}),
                                          [spec.subjectKey]: {
                                            ...(prev.g13Subjects?.[spec.subjectKey] || {}),
                                            note: e.target.value,
                                          },
                                        },
                                      }))
                                    }
                                    placeholder="Note..."
                                    className="w-28 px-2 py-1 rounded-lg border border-[#D8E1FF] bg-white"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                      {[
                        { key: 'firstAttemptResult', label: '1st Sem Result' },
                        { key: 'addedMarksSem1', label: 'Added Marks S1' },
                        { key: 'grantedMarks', label: 'Granted Marks' },
                        { key: 'addedMarksSem2', label: 'Added Marks S2' },
                        { key: 'secondSemesterResult', label: '2nd Sem Result' },
                        { key: 'academicYearLabel', label: 'Year Label' },
                      ].map((fld) => (
                        <label key={fld.key} className="block">
                          <span className="font-bold text-[#454A87] text-[10px] block mb-1">
                            {fld.label}
                          </span>
                          <input
                            type="text"
                            value={
                              (activeOverride as Record<string, string | undefined>)[fld.key] ??
                              (fld.key === 'academicYearLabel' ? '(2027-2026)' : '')
                            }
                            onChange={(e) =>
                              updateActiveOverride((prev) => ({
                                ...prev,
                                [fld.key]: e.target.value,
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="overflow-x-auto border border-[#E1E9FF] rounded-2xl">
                      <table className="w-full text-[11px] text-left">
                        <thead className="bg-[#F5F6FF] text-[#1A1D4E] font-bold">
                          <tr>
                            <th className="py-2 px-2.5">Subject</th>
                            <th className="py-2 px-1 text-center">S2 E1 (/10)</th>
                            <th className="py-2 px-1 text-center">S2 Mid (/20)</th>
                            <th className="py-2 px-1 text-center">S2 E2 (/10)</th>
                            <th className="py-2 px-1 text-center">S2 Exam (/60)</th>
                            <th className="py-2 px-1 text-center">2nd Att S1 (/80)</th>
                            <th className="py-2 px-1 text-center">2nd Att S2 (/80)</th>
                            <th className="py-2 px-2">Note</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E1E9FF]">
                          {activeG49SubjectSpecs.map((spec) => {
                            const subOv = activeOverride.g49Subjects?.[spec.subjectKey] || {};
                            const setSubNum = (
                              field:
                                | 's2Eval1'
                                | 's2Midterm'
                                | 's2Eval2'
                                | 's2Exam60'
                                | 'saSem1Exam'
                                | 'saSem2Exam',
                              val: string
                            ) => {
                              updateActiveOverride((prev) => ({
                                ...prev,
                                g49Subjects: {
                                  ...(prev.g49Subjects || {}),
                                  [spec.subjectKey]: {
                                    ...(prev.g49Subjects?.[spec.subjectKey] || {}),
                                    [field]: parseNumInput(val),
                                  },
                                },
                              }));
                            };

                            return (
                              <tr key={spec.subjectKey}>
                                <td className="py-1.5 px-2.5 font-bold text-[#1A1D4E]">
                                  {spec.displayLabel}
                                </td>
                                {(
                                  [
                                    ['s2Eval1', 10],
                                    ['s2Midterm', 20],
                                    ['s2Eval2', 10],
                                    ['s2Exam60', 60],
                                    ['saSem1Exam', 80],
                                    ['saSem2Exam', 80],
                                  ] as const
                                ).map(([field, max]) => (
                                  <td key={field} className="py-1 px-1 text-center">
                                    <input
                                      type="number"
                                      min={0}
                                      max={max}
                                      value={subOv[field] ?? ''}
                                      onChange={(e) => setSubNum(field, e.target.value)}
                                      className="w-14 px-1.5 py-1 text-center rounded-lg border border-[#D8E1FF] bg-white font-mono"
                                    />
                                  </td>
                                ))}
                                <td className="py-1 px-1.5">
                                  <input
                                    type="text"
                                    value={subOv.note || ''}
                                    onChange={(e) =>
                                      updateActiveOverride((prev) => ({
                                        ...prev,
                                        g49Subjects: {
                                          ...(prev.g49Subjects || {}),
                                          [spec.subjectKey]: {
                                            ...(prev.g49Subjects?.[spec.subjectKey] || {}),
                                            note: e.target.value,
                                          },
                                        },
                                      }))
                                    }
                                    placeholder="Note..."
                                    className="w-24 px-2 py-1 rounded-lg border border-[#D8E1FF] bg-white"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Official Report Card Paper Preview (Exact A4 794x1123px scaled responsively to fit) */}
            <div className="bg-[#EEF4F7] border border-[#D8E1FF] rounded-3xl p-2 sm:p-4">
              <A4PaperPreviewFrame>
                <OfficialReportCard
                  elementId="admin-preview-report-card"
                  student={activeStudent}
                  dailyRecords={dailyRecords}
                  gradeCurriculum={gradeCurriculum}
                  override={reportCardOverrides[activeStudent.id]}
                  schoolLogoUrl={schoolLogoUrl}
                />
              </A4PaperPreviewFrame>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
