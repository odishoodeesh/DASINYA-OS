/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — Visual Academic Year Exam System Workspace
 * - Visual Year Months Grid with Course/Semester names
 * - Interactive Slide-Over Month Side Panel (Date, Day, Subject, Class Assigned, Teacher, Out-Of Grade)
 * - Strict Role Separation: Admin can edit/bulk-add/AI-convert/archive; Teachers, Parents & Students are view-only
 * - Built according to Official Report Card templates & School Class Assignments (1A–9A)
 */

import React, { useMemo, useRef, useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  ACADEMIC_EXAM_MONTHS,
  AcademicExamMonthSpec,
  EXAM_SCHOOL_CLASSES,
  ExamReportCardCycle,
  ExamReportCardSlot,
  ExamSubjectSlot,
  ExamTable,
  REPORT_CARD_EXAM_SLOTS,
  computeWeekdayLabels,
  deriveDateBounds,
  formatClassCode,
  getNextSchoolDates,
  getReportCardSubjectsForGrade,
  getSlotMeta,
  isExamTableHiddenFromPortals,
  normalizeExamSubjectName,
  resolveTeacherForExam,
  parseAiResponseToExamTables,
  RawAiParsedTable,
} from '../data/examSystem';
import {
  EXAM_SCHEDULE_META,
  ExamScheduleVisibilityMode,
} from '../data/examsSchedule';
import { TEACHER_ACCOUNTS, isGrade13 } from '../data/teacherPortal';
import { Language, formatGradeLabel, getTranslatedSubject } from '../lib/translations';
import {
  Calendar,
  CalendarDays,
  ChevronRight,
  ChevronLeft,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Filter,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Plus,
  Printer,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
  Archive,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';

interface ExamSystemWorkspaceProps {
  tables: ExamTable[];
  isAdmin: boolean;
  language: Language;
  isRtl: boolean;
  schoolLogoUrl: string;
  examVisibilityMode?: ExamScheduleVisibilityMode;
  // Portal scoping for view-only roles
  viewerRole: 'admin' | 'teacher' | 'parent' | 'student';
  studentName?: string;
  lockedGrade?: string;
  lockedSection?: string;
  teacherAllowedGrades?: string[];
  // Admin mutation callbacks
  onSaveTables?: (nextTables: ExamTable[]) => void;
}

const CANONICAL_SUBJECTS = [
  'Religion',
  'Kurdish',
  'Arabic',
  'English',
  'Math',
  'Science',
  'Social Studies',
  'Moral Values',
  'IT',
  'PE',
  'Art',
  'Music',
  'Conversation',
  'Psychology',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read uploaded file.'));
    reader.readAsDataURL(file);
  });
}

export const ExamSystemWorkspace: React.FC<ExamSystemWorkspaceProps> = ({
  tables,
  isAdmin,
  language,
  isRtl,
  schoolLogoUrl,
  examVisibilityMode = 'auto',
  viewerRole,
  studentName,
  lockedGrade,
  lockedSection,
  teacherAllowedGrades,
  onSaveTables,
}) => {
  const lockedClassCode =
    lockedGrade && lockedSection ? formatClassCode(lockedGrade, lockedSection) : '';

  const [classFilter, setClassFilter] = useState<string>(
    lockedClassCode || 'ALL'
  );
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [drawerSearch, setDrawerSearch] = useState<string>('');
  const [drawerClassFilter, setDrawerClassFilter] = useState<string>(
    lockedClassCode || 'ALL'
  );
  const [showArchivedInAdmin, setShowArchivedInAdmin] = useState<boolean>(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);

  // Inline entry editing state (Admin only)
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<ExamSubjectSlot>>({});

  // Bulk Builder Modal state (Admin only)
  const [showBulkModal, setShowBulkModal] = useState<boolean>(false);
  const [bulkTargetTableId, setBulkTargetTableId] = useState<string | null>(null);
  const [bulkMonthKey, setBulkMonthKey] = useState<string>('2027-01');
  const [bulkSlot, setBulkSlot] = useState<ExamReportCardSlot>('g49_s2_eval1');
  const [bulkTitle, setBulkTitle] = useState<string>('');
  const [bulkOutOf, setBulkOutOf] = useState<number>(10);
  const [bulkStartDate, setBulkStartDate] = useState<string>('2027-01-17');
  const [bulkSelectedClasses, setBulkSelectedClasses] = useState<string[]>([
    '4A', '4B', '5A', '5B', '6A', '7A', '8A', '9A',
  ]);
  const [bulkRows, setBulkRows] = useState<
    Array<{
      id: string;
      date: string;
      timeSlot: string;
      grade: string;
      section: string;
      subject: string;
      outOf: number;
      teacherId: string;
      teacherName: string;
      notes: string;
    }>
  >([]);

  // AI Import Modal state (Admin only)
  const [showAiModal, setShowAiModal] = useState<boolean>(false);
  const [aiFile, setAiFile] = useState<File | null>(null);
  const [aiRawText, setAiRawText] = useState<string>('');
  const [aiMonthHint, setAiMonthHint] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreviewTables, setAiPreviewTables] = useState<ExamTable[] | null>(null);
  const aiFileInputRef = useRef<HTMLInputElement>(null);

  // Determine which tables are visible for current user role
  const visibleTables = useMemo(() => {
    return tables.filter((tbl) => {
      if (!isAdmin) {
        if (isExamTableHiddenFromPortals(tbl, examVisibilityMode)) return false;
        if (lockedGrade && lockedSection) {
          const code = formatClassCode(lockedGrade, lockedSection);
          const hasMatch =
            tbl.entries.some(
              (e) =>
                e.grade === lockedGrade &&
                (e.section === lockedSection || e.section === 'ALL')
            ) ||
            tbl.targetClasses.includes('ALL') ||
            tbl.targetClasses.includes(code);
          if (!hasMatch) return false;
        }
        return true;
      }
      if (!showArchivedInAdmin && isExamTableHiddenFromPortals(tbl, examVisibilityMode)) {
        return false;
      }
      return true;
    });
  }, [tables, isAdmin, examVisibilityMode, lockedGrade, lockedSection, showArchivedInAdmin]);

  // Filter tables by top Class Assigned selector
  const matchesClassFilter = (entry: ExamSubjectSlot, filterCode: string): boolean => {
    if (!filterCode || filterCode === 'ALL') return true;
    if (entry.section === 'ALL') {
      const target = EXAM_SCHOOL_CLASSES.find((c) => c.classCode === filterCode);
      return target ? entry.grade === target.grade : true;
    }
    return formatClassCode(entry.grade, entry.section) === filterCode;
  };

  const tablesMatchingTopFilter = useMemo(() => {
    if (classFilter === 'ALL') return visibleTables;
    return visibleTables.filter((tbl) =>
      tbl.entries.some((e) => matchesClassFilter(e, classFilter))
    );
  }, [visibleTables, classFilter]);

  const monthSpecsBySemester = useMemo(() => {
    return [
      {
        key: 'first' as const,
        titleEn: 'First Course / First Semester (Sep – Dec 2026)',
        titleKu: 'کۆرسێ ئێکێ / وەرزێ ئێکێ (ئەیلوول – کانوونا ئێکێ ٢٠٢٦)',
        titleAr: 'الكورس الأول / الفصل الأول (أيلول – كانون الأول ٢٠٢٦)',
        accent: 'from-[#0087A5] to-[#1A1D4E]',
        months: ACADEMIC_EXAM_MONTHS.filter((m) => m.semester === 'first'),
      },
      {
        key: 'second' as const,
        titleEn: 'Second Course / Second Semester (Jan – May 2027)',
        titleKu: 'کۆرسێ دووێ / وەرزێ دووێ (کانوونا دووێ – گولان ٢٠٢٧)',
        titleAr: 'الكورس الثاني / الفصل الثاني (كانون الثاني – أيار ٢٠٢٧)',
        accent: 'from-[#00A887] to-[#0087A5]',
        months: ACADEMIC_EXAM_MONTHS.filter((m) => m.semester === 'second'),
      },
      {
        key: 'second_attempt' as const,
        titleEn: 'Second Attempt Examinations (Jun – Jul 2027)',
        titleKu: 'تاقیکردنەوێن خولا دووێ (حزەیران – تیرمەهـ ٢٠٢٧)',
        titleAr: 'امتحانات الدور الثاني (حزيران – تموز ٢٠٢٧)',
        accent: 'from-[#5B35A8] to-[#1A1D4E]',
        months: ACADEMIC_EXAM_MONTHS.filter((m) => m.semester === 'second_attempt'),
      },
    ];
  }, []);

  const activeMonthSpec: AcademicExamMonthSpec | null = useMemo(
    () => ACADEMIC_EXAM_MONTHS.find((m) => m.monthKey === selectedMonthKey) || null,
    [selectedMonthKey]
  );

  const monthTables = useMemo(() => {
    if (!selectedMonthKey) return [];
    return visibleTables.filter((t) => t.monthKey === selectedMonthKey);
  }, [visibleTables, selectedMonthKey]);

  const activeSideTable: ExamTable | null = useMemo(() => {
    if (monthTables.length === 0) return null;
    if (selectedTableId) {
      const found = monthTables.find((t) => t.id === selectedTableId);
      if (found) return found;
    }
    return monthTables[0];
  }, [monthTables, selectedTableId]);

  const sidePanelEntries = useMemo(() => {
    if (!activeSideTable) return [];
    const q = drawerSearch.trim().toLowerCase();
    return activeSideTable.entries
      .filter((e) => {
        if (!matchesClassFilter(e, drawerClassFilter)) return false;
        if (!q) return true;
        const code = formatClassCode(e.grade, e.section).toLowerCase();
        return (
          e.subject.toLowerCase().includes(q) ||
          e.teacherName.toLowerCase().includes(q) ||
          e.grade.toLowerCase().includes(q) ||
          code.includes(q) ||
          e.date.includes(q)
        );
      })
      .sort((a, b) => {
        const dCmp = a.date.localeCompare(b.date);
        if (dCmp !== 0) return dCmp;
        const gCmp = a.grade.localeCompare(b.grade);
        if (gCmp !== 0) return gCmp;
        return a.section.localeCompare(b.section);
      });
  }, [activeSideTable, drawerClassFilter, drawerSearch]);

  const openMonthPanel = (monthKey: string) => {
    setSelectedMonthKey(monthKey);
    const first = visibleTables.find((t) => t.monthKey === monthKey);
    setSelectedTableId(first ? first.id : null);
    setDrawerClassFilter(lockedClassCode || classFilter || 'ALL');
    setDrawerSearch('');
    setEditingEntryId(null);
  };

  const commitTables = (nextTables: ExamTable[]) => {
    if (!isAdmin || !onSaveTables) return;
    onSaveTables(nextTables);
  };

  // ============================================================================
  // ADMIN INLINE MUTATIONS IN SIDE PANEL
  // ============================================================================

  const handleToggleTableStatus = (tbl: ExamTable) => {
    if (!isAdmin) return;
    const isHidden = isExamTableHiddenFromPortals(tbl, examVisibilityMode);
    const nextStatus = isHidden ? 'active' : 'archived';
    commitTables(
      tables.map((t) => (t.id === tbl.id ? { ...t, status: nextStatus } : t))
    );
  };

  const handleDeleteTable = (tableId: string) => {
    if (!isAdmin) return;
    const remaining = tables.filter((t) => t.id !== tableId);
    commitTables(remaining);
    if (selectedTableId === tableId) {
      const nextInMonth = remaining.find((t) => t.monthKey === selectedMonthKey);
      setSelectedTableId(nextInMonth ? nextInMonth.id : null);
    }
  };

  const handleDeleteEntry = (tableId: string, entryId: string) => {
    if (!isAdmin) return;
    commitTables(
      tables.map((t) => {
        if (t.id !== tableId) return t;
        const nextEntries = t.entries.filter((e) => e.id !== entryId);
        const bounds = deriveDateBounds(nextEntries);
        return {
          ...t,
          entries: nextEntries,
          startDate: bounds.startDate || t.startDate,
          endDate: bounds.endDate || t.endDate,
        };
      })
    );
  };

  const handleStartEditEntry = (entry: ExamSubjectSlot) => {
    if (!isAdmin) return;
    setEditingEntryId(entry.id);
    setEditDraft({ ...entry });
  };

  const handleSaveEditEntry = (tableId: string, entryId: string) => {
    if (!isAdmin) return;
    commitTables(
      tables.map((t) => {
        if (t.id !== tableId) return t;
        const nextEntries = t.entries.map((e) => {
          if (e.id !== entryId) return e;
          const date = editDraft.date || e.date;
          const wd = computeWeekdayLabels(date);
          const grade = editDraft.grade || e.grade;
          const section = editDraft.section || e.section;
          const subject = normalizeExamSubjectName(editDraft.subject || e.subject);
          const autoTeacher = resolveTeacherForExam(grade, section, subject);
          return {
            ...e,
            date,
            dayEn: wd.dayEn,
            dayKu: wd.dayKu,
            dayAr: wd.dayAr,
            timeSlot: editDraft.timeSlot ?? e.timeSlot,
            grade,
            section,
            subject,
            outOf: Number(editDraft.outOf) > 0 ? Number(editDraft.outOf) : e.outOf,
            teacherName: editDraft.teacherName?.trim() || autoTeacher.teacherName,
            teacherId: autoTeacher.teacherId,
            notes: editDraft.notes,
          };
        });
        const bounds = deriveDateBounds(nextEntries);
        return {
          ...t,
          entries: nextEntries,
          startDate: bounds.startDate || t.startDate,
          endDate: bounds.endDate || t.endDate,
        };
      })
    );
    setEditingEntryId(null);
    setEditDraft({});
  };

  // ============================================================================
  // ADMIN BULK EXAM TABLE & SUBJECTS BUILDER
  // ============================================================================

  const openBulkCreator = (monthKeyOverride?: string, existingTable?: ExamTable) => {
    if (!isAdmin) return;
    if (existingTable) {
      setBulkTargetTableId(existingTable.id);
      setBulkMonthKey(existingTable.monthKey);
      setBulkSlot(existingTable.reportCardSlot);
      setBulkTitle(existingTable.title);
      setBulkOutOf(existingTable.defaultOutOf);
      setBulkStartDate(existingTable.startDate || `${existingTable.monthKey}-15`);
      setBulkSelectedClasses(
        existingTable.targetClasses.includes('ALL')
          ? EXAM_SCHOOL_CLASSES.map((c) => c.classCode)
          : existingTable.targetClasses
      );
      setBulkRows([]);
    } else {
      const mKey = monthKeyOverride || selectedMonthKey || '2027-01';
      const mSpec =
        ACADEMIC_EXAM_MONTHS.find((m) => m.monthKey === mKey) || ACADEMIC_EXAM_MONTHS[4];
      const defaultSlot: ExamReportCardSlot =
        mSpec.semester === 'first'
          ? 'g49_s1_final'
          : mSpec.semester === 'second_attempt'
          ? 'g49_sa_sem1'
          : 'g49_s2_midterm';
      const meta = getSlotMeta(defaultSlot);
      setBulkTargetTableId(null);
      setBulkMonthKey(mKey);
      setBulkSlot(defaultSlot);
      setBulkTitle(`${mSpec.labelEn} — ${meta.labelEn}`);
      setBulkOutOf(meta.defaultOutOf);
      setBulkStartDate(`${mKey}-14`);
      setBulkSelectedClasses(
        meta.cycle === 'g13'
          ? EXAM_SCHOOL_CLASSES.filter((c) => c.cycle === 'g13').map((c) => c.classCode)
          : EXAM_SCHOOL_CLASSES.filter((c) => c.cycle === 'g49').map((c) => c.classCode)
      );
      setBulkRows([]);
    }
    setShowBulkModal(true);
  };

  const handleBulkSlotChange = (nextSlot: ExamReportCardSlot) => {
    setBulkSlot(nextSlot);
    const meta = getSlotMeta(nextSlot);
    setBulkOutOf(meta.defaultOutOf);
    if (!bulkTargetTableId) {
      const mSpec = ACADEMIC_EXAM_MONTHS.find((m) => m.monthKey === bulkMonthKey);
      setBulkTitle(`${mSpec ? mSpec.labelEn + ' — ' : ''}${meta.labelEn}`);
      if (meta.cycle === 'g13') {
        setBulkSelectedClasses(
          EXAM_SCHOOL_CLASSES.filter((c) => c.cycle === 'g13').map((c) => c.classCode)
        );
      } else if (meta.cycle === 'g49') {
        setBulkSelectedClasses(
          EXAM_SCHOOL_CLASSES.filter((c) => c.cycle === 'g49').map((c) => c.classCode)
        );
      }
    }
  };

  const handlePopulateReportCardSubjectsInBulk = () => {
    const selectedSpecs = EXAM_SCHOOL_CLASSES.filter((c) =>
      bulkSelectedClasses.includes(c.classCode)
    );
    if (selectedSpecs.length === 0) return;

    const schoolDates = getNextSchoolDates(bulkStartDate, 14);
    const generated: typeof bulkRows = [];

    for (const cls of selectedSpecs) {
      const subjects = getReportCardSubjectsForGrade(cls.grade);
      subjects.forEach((subject, idx) => {
        const assignedDate = schoolDates[idx % Math.max(1, schoolDates.length)] || bulkStartDate;
        const teacher = resolveTeacherForExam(cls.grade, cls.section, subject);
        generated.push({
          id: `bulk-${Date.now()}-${cls.classCode}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          date: assignedDate,
          timeSlot: '08:30 AM',
          grade: cls.grade,
          section: cls.section,
          subject,
          outOf: bulkOutOf,
          teacherId: teacher.teacherId,
          teacherName: teacher.teacherName,
          notes: '',
        });
      });
    }
    setBulkRows(generated);
  };

  const handleAddBlankBulkRows = (count: number) => {
    const firstClass =
      EXAM_SCHOOL_CLASSES.find((c) => bulkSelectedClasses.includes(c.classCode)) ||
      EXAM_SCHOOL_CLASSES[0];
    const teacher = resolveTeacherForExam(firstClass.grade, firstClass.section, 'Math');
    const added = Array.from({ length: count }).map((_, i) => ({
      id: `blank-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      date: bulkStartDate || `${bulkMonthKey}-15`,
      timeSlot: '08:30 AM',
      grade: firstClass.grade,
      section: firstClass.section,
      subject: 'Math',
      outOf: bulkOutOf,
      teacherId: teacher.teacherId,
      teacherName: teacher.teacherName,
      notes: '',
    }));
    setBulkRows((prev) => [...prev, ...added]);
  };

  const handleSaveBulkModal = () => {
    if (!isAdmin || bulkRows.length === 0) return;
    const mSpec =
      ACADEMIC_EXAM_MONTHS.find((m) => m.monthKey === bulkMonthKey) || ACADEMIC_EXAM_MONTHS[0];
    const slotMeta = getSlotMeta(bulkSlot);

    const newEntries: ExamSubjectSlot[] = bulkRows.map((r) => {
      const wd = computeWeekdayLabels(r.date);
      const canonicalSub = normalizeExamSubjectName(r.subject);
      const resolved = resolveTeacherForExam(r.grade, r.section, canonicalSub);
      return {
        id: r.id,
        date: r.date,
        dayEn: wd.dayEn,
        dayKu: wd.dayKu,
        dayAr: wd.dayAr,
        timeSlot: r.timeSlot || '08:30 AM',
        grade: r.grade,
        section: r.section,
        subject: canonicalSub,
        outOf: Number(r.outOf) > 0 ? Number(r.outOf) : bulkOutOf,
        teacherId: resolved.teacherId,
        teacherName: r.teacherName?.trim() || resolved.teacherName,
        notes: r.notes?.trim() || undefined,
      };
    });

    if (bulkTargetTableId) {
      const updated = tables.map((t) => {
        if (t.id !== bulkTargetTableId) return t;
        const merged = [...t.entries, ...newEntries];
        const bounds = deriveDateBounds(merged);
        const classSet = Array.from(
          new Set(merged.map((e) => formatClassCode(e.grade, e.section)))
        ).sort();
        return {
          ...t,
          entries: merged,
          targetClasses: classSet,
          startDate: bounds.startDate || t.startDate,
          endDate: bounds.endDate || t.endDate,
        };
      });
      commitTables(updated);
      setShowBulkModal(false);
      return;
    }

    const bounds = deriveDateBounds(newEntries);
    const cycle: ExamReportCardCycle =
      slotMeta.cycle !== 'all'
        ? slotMeta.cycle
        : newEntries.every((e) => isGrade13(e.grade))
        ? 'g13'
        : newEntries.every((e) => !isGrade13(e.grade))
        ? 'g49'
        : 'all';

    const newTable: ExamTable = {
      id: `exam-tbl-${Date.now()}`,
      monthKey: bulkMonthKey,
      semester: mSpec.semester,
      semesterCourseLabel: mSpec.courseNameEn,
      title: bulkTitle.trim() || `${mSpec.labelEn} Exam Timetable`,
      reportCardCycle: cycle,
      reportCardSlot: bulkSlot,
      defaultOutOf: bulkOutOf,
      targetClasses:
        bulkSelectedClasses.length > 0
          ? [...bulkSelectedClasses]
          : Array.from(new Set(newEntries.map((e) => formatClassCode(e.grade, e.section)))),
      status: 'auto',
      startDate: bounds.startDate || bulkStartDate,
      endDate: bounds.endDate || bulkStartDate,
      entries: newEntries,
      createdAt: new Date().toISOString(),
      source: 'manual',
    };

    commitTables([...tables, newTable]);
    setShowBulkModal(false);
    setSelectedMonthKey(bulkMonthKey);
    setSelectedTableId(newTable.id);
  };

  // ============================================================================
  // ADMIN AI FILE / TEXT CONVERTER
  // ============================================================================

  const handleRunAiConvert = async () => {
    if (!isAdmin) return;
    if (!aiFile && !aiRawText.trim()) {
      setAiError('Please upload an Image, PDF, Excel/CSV, Text file, or paste your exam timetable text.');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiPreviewTables(null);

    try {
      let base64Data: string | undefined;
      if (aiFile) {
        base64Data = await fileToBase64(aiFile);
      }

      const resp = await fetch('/api/exams/ai-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: aiFile?.name || '',
          mimeType: aiFile?.type || '',
          base64Data,
          rawText: aiRawText.trim(),
          targetMonthHint: aiMonthHint || selectedMonthKey || '',
          academicYear: '2026-2027',
        }),
      });

      const data = (await resp.json()) as {
        ok?: boolean;
        tables?: RawAiParsedTable[];
        error?: string;
      };

      if (!resp.ok || !data.ok || !Array.isArray(data.tables)) {
        throw new Error(data.error || 'AI conversion failed. Please verify the file and try again.');
      }

      if (data.tables.length === 0) {
        throw new Error('No exam schedules could be extracted from the uploaded content.');
      }

      const converted = parseAiResponseToExamTables(
        data.tables,
        aiMonthHint || selectedMonthKey || undefined
      );
      setAiPreviewTables(converted);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unexpected error while converting timetable with AI.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleConfirmAiImport = () => {
    if (!isAdmin || !aiPreviewTables || aiPreviewTables.length === 0) return;
    const merged = [...tables, ...aiPreviewTables];
    commitTables(merged);
    const firstImported = aiPreviewTables[0];
    setShowAiModal(false);
    setAiFile(null);
    setAiRawText('');
    setAiPreviewTables(null);
    setSelectedMonthKey(firstImported.monthKey);
    setSelectedTableId(firstImported.id);
    setDrawerClassFilter('ALL');
  };

  // ============================================================================
  // PDF DOWNLOAD FOR ACTIVE MONTH SIDE PANEL
  // ============================================================================

  const handleDownloadDrawerPdf = async () => {
    const el = document.getElementById('printable-exam-sidepanel');
    if (!el || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const ratio = imgProps.width / imgProps.height;
      let renderW = pdfW - 12;
      let renderH = renderW / ratio;
      if (renderH > pdfH - 12) {
        renderH = pdfH - 12;
        renderW = renderH * ratio;
      }
      pdf.addImage(imgData, 'PNG', (pdfW - renderW) / 2, 6, renderW, renderH);
      const safeSlug = (activeSideTable?.title || selectedMonthKey || 'Exam_Schedule')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .slice(0, 48);
      pdf.save(`Dasinya_${safeSlug}.pdf`);
    } catch (err) {
      console.warn('Could not export exam PDF:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const formatMonthLabel = (m: AcademicExamMonthSpec) =>
    language === 'ku' ? m.labelKu : language === 'ar' ? m.labelAr : m.labelEn;

  const formatCourseLabel = (m: AcademicExamMonthSpec) =>
    language === 'ku' ? m.courseNameKu : language === 'ar' ? m.courseNameAr : m.courseNameEn;

  const formatDay = (entry: ExamSubjectSlot) =>
    language === 'ku' ? entry.dayKu : language === 'ar' ? entry.dayAr : entry.dayEn;

  return (
    <div className="space-y-6">
      {/* ======================================================== */}
      {/* TOP BAR: EXAM SYSTEM OVERVIEW & ROLE CONTROLS            */}
      {/* ======================================================== */}
      <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_22px_rgba(0,135,165,0.06)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0087A5] to-[#1A1D4E] text-white flex items-center justify-center shrink-0 shadow-xs">
              <CalendarDays className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-[#1A1D4E]">
                  {language === 'ku'
                    ? 'سیستەمێ ئەزموونێن سالا خوێندنێ (٢٠٢٦–٢٠٢٧)'
                    : language === 'ar'
                    ? 'نظام الامتحانات للعام الدراسي (٢٠٢٦–٢٠٢٧)'
                    : 'Academic Year Exam System (2026–2027)'}
                </h3>
                {isAdmin ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Admin Editor Enabled
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#EEF0FF] text-[#1A1D4E] border border-[#D8E1FF]">
                    <Lock className="w-3 h-3" />
                    {language === 'ku'
                      ? 'دیتن بتنێ'
                      : language === 'ar'
                      ? 'للعرض فقط'
                      : 'View Only'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B70A6] mt-1">
                {language === 'ku'
                  ? 'کارتا هەر هەیڤەکێ کلیک بکە دا خشتەیێ ئەزموونان (بەروار، رۆژ، بابەت، پۆل، مامۆستا، نمرە) ل لایێ تەنشت ببینی.'
                  : language === 'ar'
                  ? 'اضغط على أي شهر لعرض تفاصيل الامتحانات (التاريخ، اليوم، المادة، الصف، المدرس، الدرجة القصوى) في اللوحة الجانبية.'
                  : 'Click any academic month card to open the detail side panel with exam dates, days, subjects, assigned classes, subject teachers, and Report Card out-of grades.'}
              </p>
            </div>
          </div>

          {/* Right Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Class Filter */}
            <div className="flex items-center gap-1.5 bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-2">
              <Filter className="w-3.5 h-3.5 text-[#0087A5]" />
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                disabled={Boolean(lockedClassCode)}
                className="bg-transparent text-xs font-bold text-[#1A1D4E] focus:outline-none cursor-pointer disabled:opacity-80"
              >
                <option value="ALL">
                  {language === 'ku'
                    ? 'هەمی پۆل (1A – 9A)'
                    : language === 'ar'
                    ? 'جميع الصفوف (1A – 9A)'
                    : 'All Classes (1A – 9A)'}
                </option>
                {EXAM_SCHOOL_CLASSES.filter(
                  (c) => !teacherAllowedGrades || teacherAllowedGrades.includes(c.grade)
                ).map((cls) => (
                  <option key={cls.classCode} value={cls.classCode}>
                    {cls.classCode} — {formatGradeLabel(cls.grade, language)} ({cls.section})
                  </option>
                ))}
              </select>
            </div>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setShowArchivedInAdmin((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                    showArchivedInAdmin
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-[#F5F6FF] text-[#454A87] border-[#E1E9FF]'
                  }`}
                >
                  {showArchivedInAdmin ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                  <span>{showArchivedInAdmin ? 'Archived Shown' : 'Archived Hidden'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => openBulkCreator()}
                  className="px-3.5 py-2 rounded-xl bg-[#0087A5] hover:bg-[#00738D] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Table &amp; Bulk Subjects</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAiError(null);
                    setAiPreviewTables(null);
                    setShowAiModal(true);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5B35A8] to-[#1A1D4E] hover:opacity-95 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Sparkles className="w-4 h-4 text-[#FF7F2A]" />
                  <span>AI Import Timetable</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Viewer Scope Pill for Parent / Student / Teacher */}
        {!isAdmin && (studentName || lockedClassCode) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E1E9FF]">
            {studentName && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E1F3F7] text-[#006F89] text-xs font-extrabold border border-[#C8E5EC]">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>{studentName}</span>
              </span>
            )}
            {lockedClassCode && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF0FF] text-[#1A1D4E] text-xs font-extrabold border border-[#D8E1FF]">
                <Layers className="w-3.5 h-3.5" />
                <span>Assigned Class: {lockedClassCode}</span>
              </span>
            )}
            <span className="text-[11px] text-[#6B70A6] font-medium">
              {language === 'ku'
                ? 'ئەزموونێن تەمامبوو ب شێوەیێ ئۆتۆماتیکی دهێنە ڤەشارتن.'
                : language === 'ar'
                ? 'يتم إخفاء جداول الامتحانات المنتهية تلقائياً وأرشفتها لدى الإدارة.'
                : 'Completed exam periods are automatically hidden from student, parent, and teacher portals and archived in Admin.'}
            </span>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* VISUAL ACADEMIC YEAR MONTHS BY SEMESTER / COURSE         */}
      {/* ======================================================== */}
      <div className="space-y-7">
        {monthSpecsBySemester.map((group) => (
          <div key={group.key} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5">
                <div className={`w-3 h-7 rounded-full bg-gradient-to-b ${group.accent}`} />
                <h4 className="text-sm sm:text-base font-black text-[#1A1D4E]">
                  {language === 'ku'
                    ? group.titleKu
                    : language === 'ar'
                    ? group.titleAr
                    : group.titleEn}
                </h4>
              </div>
              <span className="text-[11px] font-mono font-bold text-[#6B70A6] bg-white border border-[#E1E9FF] px-2.5 py-1 rounded-full">
                {group.months.length} Months
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {group.months.map((mSpec) => {
                const mTables = tablesMatchingTopFilter.filter(
                  (t) => t.monthKey === mSpec.monthKey
                );
                const totalEntries = mTables.reduce((acc, t) => {
                  const matched =
                    classFilter === 'ALL'
                      ? t.entries.length
                      : t.entries.filter((e) => matchesClassFilter(e, classFilter)).length;
                  return acc + matched;
                }, 0);

                const allArchivedInMonth =
                  mTables.length > 0 &&
                  mTables.every((t) => isExamTableHiddenFromPortals(t, examVisibilityMode));
                const hasActiveInMonth = mTables.some(
                  (t) => !isExamTableHiddenFromPortals(t, examVisibilityMode)
                );
                const isSelected = selectedMonthKey === mSpec.monthKey;

                return (
                  <button
                    key={mSpec.monthKey}
                    type="button"
                    onClick={() => openMonthPanel(mSpec.monthKey)}
                    className={`group text-left rounded-3xl p-4 sm:p-5 border-2 transition-all duration-200 flex flex-col justify-between min-h-[185px] cursor-pointer ${
                      isSelected
                        ? 'border-[#0087A5] bg-[#F0F9FB] shadow-[0_12px_28px_rgba(0,135,165,0.16)] -translate-y-0.5'
                        : mTables.length > 0
                        ? 'border-[#E1E9FF] hover:border-[#0087A5] bg-white shadow-[0_6px_18px_rgba(0,135,165,0.05)] hover:-translate-y-0.5'
                        : 'border-dashed border-[#D8E1FF] bg-white/75 hover:bg-white hover:border-[#0087A5]/60'
                    }`}
                  >
                    <div className="space-y-3 w-full">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-mono font-extrabold px-2.5 py-0.5 rounded-full bg-[#EEF0FF] text-[#1A1D4E]">
                          {mSpec.monthKey}
                        </span>

                        {hasActiveInMonth ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        ) : allArchivedInMonth ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold">
                            <Archive className="w-3 h-3" />
                            <span>Completed / Archived</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                            Open
                          </span>
                        )}
                      </div>

                      <div>
                        <h5 className="text-base font-black text-[#1A1D4E] group-hover:text-[#0087A5] transition-colors">
                          {formatMonthLabel(mSpec)}
                        </h5>
                        <p className="text-[11px] font-semibold text-[#0087A5] mt-0.5">
                          {formatCourseLabel(mSpec)}
                        </p>
                      </div>

                      {/* Exam Tables Pills Inside Card */}
                      {mTables.length > 0 ? (
                        <div className="space-y-1.5">
                          {mTables.slice(0, 2).map((tbl) => {
                            const hidden = isExamTableHiddenFromPortals(tbl, examVisibilityMode);
                            return (
                              <div
                                key={tbl.id}
                                className={`px-2.5 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                                  hidden
                                    ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                                    : 'bg-[#F8FAFF] border-[#E1E9FF] text-[#1A1D4E]'
                                }`}
                              >
                                <span className="font-bold truncate">{tbl.title}</span>
                                <span className="shrink-0 font-mono font-black text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#D8E1FF] text-[#0087A5]">
                                  /{tbl.defaultOutOf}
                                </span>
                              </div>
                            );
                          })}
                          {mTables.length > 2 && (
                            <div className="text-[10px] font-bold text-[#6B70A6] px-1">
                              +{mTables.length - 2} more exam table(s)
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-[#F8FAFF] border border-[#E1E9FF]/70 text-[11px] text-[#6B70A6]">
                          {isAdmin
                            ? 'Click to add exam table or import with AI'
                            : 'No active exams scheduled for this month'}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#E1E9FF]/70 w-full text-[11px] font-bold text-[#454A87]">
                      <span>
                        {mTables.length > 0
                          ? `${mTables.length} Table${mTables.length > 1 ? 's' : ''} • ${totalEntries} Exam Slot${totalEntries === 1 ? '' : 's'}`
                          : '0 Exam Tables'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0087A5] font-extrabold group-hover:translate-x-0.5 transition-transform">
                        <span>{language === 'ku' ? 'وردەکاری' : language === 'ar' ? 'التفاصيل' : 'Details'}</span>
                        {isRtl ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* ======================================================== */}
      {/* SLIDE-OVER MONTH DETAIL SIDE PANEL                       */}
      {/* ======================================================== */}
      {selectedMonthKey && activeMonthSpec && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1D4E]/45 backdrop-blur-xs flex justify-end print:static print:bg-transparent print:backdrop-blur-none"
          onClick={() => setSelectedMonthKey(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-full bg-[#F5F7FF] shadow-2xl border-l border-[#E1E9FF] flex flex-col overflow-hidden animate-in slide-in-from-right duration-200 print:max-w-none print:h-auto print:border-none"
          >
            {/* Side Panel Top Bar */}
            <div className="bg-gradient-to-r from-[#1A1D4E] via-[#1E2B6B] to-[#0087A5] text-white p-5 sm:p-6 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-mono font-bold">
                    {activeMonthSpec.monthKey}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FF7F2A] text-white text-[10px] font-extrabold">
                    {formatCourseLabel(activeMonthSpec)}
                  </span>
                  {!isAdmin && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      View Only
                    </span>
                  )}
                </div>
                <h3 className="text-xl sm:text-2xl font-black mt-1.5">
                  {formatMonthLabel(activeMonthSpec)} — Exam Schedule
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => openBulkCreator(activeMonthSpec.monthKey)}
                      className="px-3 py-2 rounded-xl bg-white text-[#1A1D4E] hover:bg-[#EEF0FF] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#0087A5]" />
                      <span>New Exam Table</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAiMonthHint(activeMonthSpec.monthKey);
                        setAiError(null);
                        setAiPreviewTables(null);
                        setShowAiModal(true);
                      }}
                      className="px-3 py-2 rounded-xl bg-[#5B35A8] hover:bg-[#49288C] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FF7F2A]" />
                      <span>AI Import</span>
                    </button>
                  </>
                )}

                {activeSideTable && (
                  <>
                    <button
                      type="button"
                      onClick={handleDownloadDrawerPdf}
                      disabled={isGeneratingPdf}
                      className="px-3 py-2 rounded-xl bg-[#00A887] hover:bg-[#008F72] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isGeneratingPdf ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedMonthKey(null)}
                  className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Side Panel Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {monthTables.length === 0 ? (
                <div className="bg-white border border-[#E1E9FF] rounded-3xl p-8 text-center space-y-4">
                  <Calendar className="w-12 h-12 text-[#0087A5] mx-auto opacity-70" />
                  <div className="space-y-1">
                    <h4 className="text-base font-black text-[#1A1D4E]">
                      No Exam Tables Scheduled in {formatMonthLabel(activeMonthSpec)}
                    </h4>
                    <p className="text-xs text-[#6B70A6] max-w-md mx-auto">
                      {isAdmin
                        ? 'Create a new exam table with bulk Report Card subjects & assigned teachers, or upload a school image / PDF / Excel / text timetable to convert with AI.'
                        : 'There are currently no active published exam schedules for this month.'}
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => openBulkCreator(activeMonthSpec.monthKey)}
                        className="px-4 py-2.5 rounded-xl bg-[#0087A5] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Bulk Exam Table</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAiMonthHint(activeMonthSpec.monthKey);
                          setShowAiModal(true);
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#5B35A8] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-[#FF7F2A]" />
                        <span>Upload &amp; Convert via AI</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* Table Switcher Tabs for this Month */}
                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    {monthTables.map((tbl) => {
                      const isSel = activeSideTable?.id === tbl.id;
                      const hidden = isExamTableHiddenFromPortals(tbl, examVisibilityMode);
                      return (
                        <button
                          key={tbl.id}
                          type="button"
                          onClick={() => setSelectedTableId(tbl.id)}
                          className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-2 ${
                            isSel
                              ? 'bg-[#1A1D4E] text-white border-[#1A1D4E] shadow-xs'
                              : 'bg-white text-[#1A1D4E] border-[#E1E9FF] hover:border-[#0087A5]'
                          }`}
                        >
                          <span>{tbl.title}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                              isSel ? 'bg-white/20 text-white' : 'bg-[#F0F8FA] text-[#0087A5]'
                            }`}
                          >
                            /{tbl.defaultOutOf}
                          </span>
                          {hidden && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#1A1D4E] text-[9px] font-black uppercase">
                              Archived
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {activeSideTable && (
                    <div
                      id="printable-exam-sidepanel"
                      className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-xs space-y-5"
                    >
                      {/* Official School & Report Card Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E1E9FF]">
                        <div className="flex items-center gap-3">
                          <img
                            src={schoolLogoUrl}
                            alt="Dasinya School"
                            className="w-11 h-11 object-contain shrink-0"
                          />
                          <div>
                            <h4 className="text-sm sm:text-base font-black text-[#1A1D4E]">
                              {activeSideTable.title}
                            </h4>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6B70A6] mt-0.5">
                              <span className="font-semibold text-[#0087A5]">
                                {activeSideTable.semesterCourseLabel}
                              </span>
                              <span>•</span>
                              <span className="font-mono">
                                {activeSideTable.startDate} → {activeSideTable.endDate}
                              </span>
                              <span>•</span>
                              <span className="font-bold text-[#1A1D4E]">
                                Report Card: {getSlotMeta(activeSideTable.reportCardSlot).labelEn}
                              </span>
                            </div>
                          </div>
                        </div>

                        {isAdmin && (
                          <div className="flex flex-wrap items-center gap-2 print:hidden">
                            <button
                              type="button"
                              onClick={() =>
                                openBulkCreator(activeSideTable.monthKey, activeSideTable)
                              }
                              className="px-3 py-1.5 rounded-xl bg-[#EEF0FF] hover:bg-[#D8E1FF] text-[#1A1D4E] text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Bulk Add Rows</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleTableStatus(activeSideTable)}
                              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span>
                                {isExamTableHiddenFromPortals(
                                  activeSideTable,
                                  examVisibilityMode
                                )
                                  ? 'Publish to Portals'
                                  : 'Archive / Hide'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTable(activeSideTable.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              title="Delete this exam table"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Side Panel Filters */}
                      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="flex items-center gap-1.5 bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-2.5 py-1.5">
                            <Filter className="w-3.5 h-3.5 text-[#0087A5]" />
                            <select
                              value={drawerClassFilter}
                              onChange={(e) => setDrawerClassFilter(e.target.value)}
                              disabled={Boolean(lockedClassCode)}
                              className="bg-transparent text-xs font-bold text-[#1A1D4E] focus:outline-none cursor-pointer disabled:opacity-80"
                            >
                              <option value="ALL">All Assigned Classes</option>
                              {EXAM_SCHOOL_CLASSES.filter(
                                (c) =>
                                  !teacherAllowedGrades ||
                                  teacherAllowedGrades.includes(c.grade)
                              ).map((cls) => (
                                <option key={cls.classCode} value={cls.classCode}>
                                  {cls.classCode} ({cls.grade} • {cls.section})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-[#6B70A6] absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={drawerSearch}
                              onChange={(e) => setDrawerSearch(e.target.value)}
                              placeholder="Search subject, teacher, class..."
                              className="pl-8 pr-3 py-1.5 rounded-xl border border-[#E1E9FF] bg-[#F5F6FF] text-xs font-semibold text-[#1A1D4E] focus:outline-none focus:border-[#0087A5]"
                            />
                          </div>
                        </div>

                        <span className="text-[11px] font-mono font-bold text-[#0087A5] bg-[#F0F8FA] px-3 py-1 rounded-full border border-[#C8E5EC]">
                          {sidePanelEntries.length} Exam Slot{sidePanelEntries.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      {/* Detailed Exam Schedule Table */}
                      <div className="border border-[#C8E5EC] rounded-2xl overflow-x-auto">
                        <table className="w-full min-w-[720px] text-left text-xs border-collapse">
                          <thead className="bg-[#F0F8FA] border-b border-[#C8E5EC] text-[#0D2D35] font-extrabold">
                            <tr>
                              <th className="py-3 px-3 whitespace-nowrap">Date</th>
                              <th className="py-3 px-3 whitespace-nowrap">Day</th>
                              <th className="py-3 px-3 whitespace-nowrap">Time</th>
                              <th className="py-3 px-3 whitespace-nowrap">Class Assigned</th>
                              <th className="py-3 px-3 whitespace-nowrap">Exam Subject</th>
                              <th className="py-3 px-3 whitespace-nowrap">Teacher of Subject</th>
                              <th className="py-3 px-3 text-center whitespace-nowrap">Out Of</th>
                              {isAdmin && (
                                <th className="py-3 px-3 text-right whitespace-nowrap print:hidden">
                                  Actions
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E1E9FF]">
                            {sidePanelEntries.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={isAdmin ? 8 : 7}
                                  className="py-8 text-center text-xs text-[#6B70A6]"
                                >
                                  No exam entries match your selected class or search filter.
                                </td>
                              </tr>
                            ) : (
                              sidePanelEntries.map((entry) => {
                                const isEditing = isAdmin && editingEntryId === entry.id;
                                const classBadge = formatClassCode(entry.grade, entry.section);

                                if (isEditing) {
                                  return (
                                    <tr key={entry.id} className="bg-amber-50/70">
                                      <td className="py-2 px-2">
                                        <input
                                          type="date"
                                          value={editDraft.date ?? entry.date}
                                          onChange={(e) =>
                                            setEditDraft((d) => ({ ...d, date: e.target.value }))
                                          }
                                          className="px-2 py-1 text-xs font-mono border border-[#0087A5] rounded-lg bg-white"
                                        />
                                      </td>
                                      <td className="py-2 px-2 text-[11px] font-bold text-[#6B70A6]">
                                        {computeWeekdayLabels(editDraft.date ?? entry.date).dayEn}
                                      </td>
                                      <td className="py-2 px-2">
                                        <input
                                          type="text"
                                          value={editDraft.timeSlot ?? entry.timeSlot}
                                          onChange={(e) =>
                                            setEditDraft((d) => ({
                                              ...d,
                                              timeSlot: e.target.value,
                                            }))
                                          }
                                          className="w-20 px-2 py-1 text-xs border border-[#0087A5] rounded-lg bg-white"
                                        />
                                      </td>
                                      <td className="py-2 px-2">
                                        <select
                                          value={formatClassCode(
                                            editDraft.grade ?? entry.grade,
                                            editDraft.section ?? entry.section
                                          )}
                                          onChange={(e) => {
                                            const cls = EXAM_SCHOOL_CLASSES.find(
                                              (c) => c.classCode === e.target.value
                                            );
                                            if (cls) {
                                              const resolved = resolveTeacherForExam(
                                                cls.grade,
                                                cls.section,
                                                editDraft.subject ?? entry.subject
                                              );
                                              setEditDraft((d) => ({
                                                ...d,
                                                grade: cls.grade,
                                                section: cls.section,
                                                teacherName: resolved.teacherName,
                                              }));
                                            }
                                          }}
                                          className="px-2 py-1 text-xs font-bold border border-[#0087A5] rounded-lg bg-white"
                                        >
                                          {EXAM_SCHOOL_CLASSES.map((c) => (
                                            <option key={c.classCode} value={c.classCode}>
                                              {c.classCode}
                                            </option>
                                          ))}
                                        </select>
                                      </td>
                                      <td className="py-2 px-2">
                                        <select
                                          value={editDraft.subject ?? entry.subject}
                                          onChange={(e) => {
                                            const sub = e.target.value;
                                            const resolved = resolveTeacherForExam(
                                              editDraft.grade ?? entry.grade,
                                              editDraft.section ?? entry.section,
                                              sub
                                            );
                                            setEditDraft((d) => ({
                                              ...d,
                                              subject: sub,
                                              teacherName: resolved.teacherName,
                                            }));
                                          }}
                                          className="px-2 py-1 text-xs font-bold border border-[#0087A5] rounded-lg bg-white"
                                        >
                                          {CANONICAL_SUBJECTS.map((s) => (
                                            <option key={s} value={s}>
                                              {s}
                                            </option>
                                          ))}
                                        </select>
                                      </td>
                                      <td className="py-2 px-2">
                                        <input
                                          type="text"
                                          value={editDraft.teacherName ?? entry.teacherName}
                                          onChange={(e) =>
                                            setEditDraft((d) => ({
                                              ...d,
                                              teacherName: e.target.value,
                                            }))
                                          }
                                          className="w-full min-w-[140px] px-2 py-1 text-xs border border-[#0087A5] rounded-lg bg-white"
                                        />
                                      </td>
                                      <td className="py-2 px-2 text-center">
                                        <input
                                          type="number"
                                          min={1}
                                          max={100}
                                          value={editDraft.outOf ?? entry.outOf}
                                          onChange={(e) =>
                                            setEditDraft((d) => ({
                                              ...d,
                                              outOf: Number(e.target.value),
                                            }))
                                          }
                                          className="w-16 px-2 py-1 text-xs text-center font-mono font-bold border border-[#0087A5] rounded-lg bg-white"
                                        />
                                      </td>
                                      <td className="py-2 px-2 text-right whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSaveEditEntry(activeSideTable.id, entry.id)
                                          }
                                          className="px-2.5 py-1 rounded-lg bg-[#00A887] text-white text-[11px] font-bold mr-1 cursor-pointer"
                                        >
                                          Save
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingEntryId(null)}
                                          className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                                        >
                                          Cancel
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                }

                                return (
                                  <tr
                                    key={entry.id}
                                    className="hover:bg-[#F5F7FF] transition-colors"
                                  >
                                    <td className="py-3 px-3 font-mono font-bold text-[#1A1D4E] whitespace-nowrap">
                                      {entry.date}
                                    </td>
                                    <td className="py-3 px-3 font-bold text-[#0087A5] whitespace-nowrap">
                                      {formatDay(entry)}
                                    </td>
                                    <td className="py-3 px-3 font-mono text-[#6B70A6] whitespace-nowrap">
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="w-3 h-3 opacity-70" />
                                        {entry.timeSlot || '08:30 AM'}
                                      </span>
                                    </td>
                                    <td className="py-3 px-3 whitespace-nowrap">
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF0FF] text-[#1A1D4E] font-mono font-extrabold text-[11px] border border-[#D8E1FF]">
                                        {classBadge}
                                      </span>
                                    </td>
                                    <td className="py-3 px-3 font-black text-[#1A1D4E]">
                                      {getTranslatedSubject(entry.subject, language)}
                                    </td>
                                    <td className="py-3 px-3 text-[#3A3F73] font-semibold">
                                      <span className="inline-flex items-center gap-1.5">
                                        <UserCheck className="w-3.5 h-3.5 text-[#00A887] shrink-0" />
                                        <span>{entry.teacherName}</span>
                                      </span>
                                    </td>
                                    <td className="py-3 px-3 text-center whitespace-nowrap">
                                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E6FAF6] text-[#00876A] border border-[#B6EADF] font-mono font-black text-[11px]">
                                        /{entry.outOf}
                                      </span>
                                    </td>
                                    {isAdmin && (
                                      <td className="py-3 px-3 text-right whitespace-nowrap print:hidden">
                                        <button
                                          type="button"
                                          onClick={() => handleStartEditEntry(entry)}
                                          className="p-1.5 rounded-lg text-[#0087A5] hover:bg-[#E1F3F7] cursor-pointer mr-1"
                                          title="Edit exam slot"
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleDeleteEntry(activeSideTable.id, entry.id)
                                          }
                                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                                          title="Remove exam slot"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    )}
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Footer Notes */}
                      <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-amber-950">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                          <span>
                            {language === 'ku'
                              ? EXAM_SCHEDULE_META.notesKu[0]
                              : language === 'ar'
                              ? EXAM_SCHEDULE_META.notesAr[0]
                              : EXAM_SCHEDULE_META.notesEn[0]}
                          </span>
                        </div>
                        <span className="font-black text-[#1A1D4E] shrink-0">
                          {EXAM_SCHEDULE_META.principalName}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ADMIN MODAL 1: VISUAL BULK TABLE & SUBJECTS BUILDER      */}
      {/* ======================================================== */}
      {isAdmin && showBulkModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1D4E]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white border border-[#E1E9FF] rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#0087A5] to-[#1A1D4E] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Layers className="w-6 h-6 text-[#FF7F2A]" />
                <div>
                  <h3 className="text-base sm:text-lg font-black">
                    {bulkTargetTableId
                      ? 'Bulk Add Subjects to Existing Exam Table'
                      : 'Create Exam Table & Bulk Add Subjects'}
                  </h3>
                  <p className="text-[11px] text-white/85">
                    Aligned with Official Report Card slots, out-of grades, and class teacher assignments.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Configuration Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 bg-[#F8FAFF] border border-[#E1E9FF] p-4 rounded-2xl">
                <div>
                  <label className="block text-[11px] font-extrabold text-[#454A87] mb-1">
                    Academic Month &amp; Course
                  </label>
                  <select
                    value={bulkMonthKey}
                    disabled={Boolean(bulkTargetTableId)}
                    onChange={(e) => {
                      setBulkMonthKey(e.target.value);
                      setBulkStartDate(`${e.target.value}-14`);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
                  >
                    {ACADEMIC_EXAM_MONTHS.map((m) => (
                      <option key={m.monthKey} value={m.monthKey}>
                        {m.labelEn} ({m.courseNameEn})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-[#454A87] mb-1">
                    Report Card Slot
                  </label>
                  <select
                    value={bulkSlot}
                    disabled={Boolean(bulkTargetTableId)}
                    onChange={(e) => handleBulkSlotChange(e.target.value as ExamReportCardSlot)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
                  >
                    {REPORT_CARD_EXAM_SLOTS.map((s) => (
                      <option key={s.slot} value={s.slot}>
                        {s.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-[#454A87] mb-1">
                    Default Out-Of Grade
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={bulkOutOf}
                    onChange={(e) => setBulkOutOf(Number(e.target.value) || 20)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-mono font-bold text-[#1A1D4E]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-[#454A87] mb-1">
                    First Exam Date
                  </label>
                  <input
                    type="date"
                    value={bulkStartDate}
                    onChange={(e) => setBulkStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-mono font-bold text-[#1A1D4E]"
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="block text-[11px] font-extrabold text-[#454A87] mb-1">
                    Exam Table Title
                  </label>
                  <input
                    type="text"
                    value={bulkTitle}
                    disabled={Boolean(bulkTargetTableId)}
                    onChange={(e) => setBulkTitle(e.target.value)}
                    placeholder="e.g., Second Semester Midterm Examinations (20%)"
                    className="w-full px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
                  />
                </div>
              </div>

              {/* Class Assigned Multi-Select */}
              <div className="bg-white border border-[#E1E9FF] p-4 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#1A1D4E]">
                    Assign School Classes ({bulkSelectedClasses.length} selected)
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setBulkSelectedClasses(EXAM_SCHOOL_CLASSES.map((c) => c.classCode))
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#EEF0FF] text-[#1A1D4E] text-[11px] font-bold cursor-pointer"
                    >
                      All 16 Classes
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkSelectedClasses(
                          EXAM_SCHOOL_CLASSES.filter((c) => c.cycle === 'g13').map(
                            (c) => c.classCode
                          )
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#F0F8FA] text-[#0087A5] text-[11px] font-bold cursor-pointer"
                    >
                      Grades 1–3 (1A–3B)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkSelectedClasses(
                          EXAM_SCHOOL_CLASSES.filter((c) => c.cycle === 'g49').map(
                            (c) => c.classCode
                          )
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#E6FAF6] text-[#00876A] text-[11px] font-bold cursor-pointer"
                    >
                      Grades 4–9 (4A–9A)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBulkSelectedClasses([])}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {EXAM_SCHOOL_CLASSES.map((cls) => {
                    const active = bulkSelectedClasses.includes(cls.classCode);
                    return (
                      <button
                        key={cls.classCode}
                        type="button"
                        onClick={() =>
                          setBulkSelectedClasses((prev) =>
                            prev.includes(cls.classCode)
                              ? prev.filter((x) => x !== cls.classCode)
                              : [...prev, cls.classCode]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono font-extrabold border cursor-pointer transition-all ${
                          active
                            ? 'bg-[#1A1D4E] text-white border-[#1A1D4E]'
                            : 'bg-[#F8FAFF] text-[#454A87] border-[#E1E9FF] hover:border-[#0087A5]'
                        }`}
                      >
                        {cls.classCode}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E1E9FF]">
                  <button
                    type="button"
                    onClick={handlePopulateReportCardSubjectsInBulk}
                    disabled={bulkSelectedClasses.length === 0}
                    className="px-4 py-2 rounded-xl bg-[#0087A5] hover:bg-[#00738D] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Load Report Card Subjects + Auto Teachers</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddBlankBulkRows(5)}
                    className="px-3.5 py-2 rounded-xl bg-[#EEF0FF] hover:bg-[#D8E1FF] text-[#1A1D4E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+5 Custom Rows</span>
                  </button>
                  <span className="text-[11px] text-[#6B70A6]">
                    {bulkRows.length} rows staged
                  </span>
                </div>
              </div>

              {/* Bulk Editable Grid */}
              {bulkRows.length > 0 && (
                <div className="border border-[#C8E5EC] rounded-2xl overflow-x-auto max-h-[320px]">
                  <table className="w-full min-w-[760px] text-xs border-collapse">
                    <thead className="bg-[#F0F8FA] sticky top-0 z-10 border-b border-[#C8E5EC] text-[#0D2D35] font-extrabold">
                      <tr>
                        <th className="py-2.5 px-2 text-left">Date</th>
                        <th className="py-2.5 px-2 text-left">Time</th>
                        <th className="py-2.5 px-2 text-left">Class</th>
                        <th className="py-2.5 px-2 text-left">Subject</th>
                        <th className="py-2.5 px-2 text-left">Teacher</th>
                        <th className="py-2.5 px-2 text-center">Out Of</th>
                        <th className="py-2.5 px-2 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E1E9FF]">
                      {bulkRows.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F8FAFF]">
                          <td className="py-1.5 px-2">
                            <input
                              type="date"
                              value={row.date}
                              onChange={(e) =>
                                setBulkRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id ? { ...r, date: e.target.value } : r
                                  )
                                )
                              }
                              className="px-2 py-1 border border-[#D8E1FF] rounded-lg text-xs font-mono"
                            />
                          </td>
                          <td className="py-1.5 px-2">
                            <input
                              type="text"
                              value={row.timeSlot}
                              onChange={(e) =>
                                setBulkRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id ? { ...r, timeSlot: e.target.value } : r
                                  )
                                )
                              }
                              className="w-20 px-2 py-1 border border-[#D8E1FF] rounded-lg text-xs"
                            />
                          </td>
                          <td className="py-1.5 px-2">
                            <select
                              value={formatClassCode(row.grade, row.section)}
                              onChange={(e) => {
                                const cls = EXAM_SCHOOL_CLASSES.find(
                                  (c) => c.classCode === e.target.value
                                );
                                if (!cls) return;
                                const res = resolveTeacherForExam(
                                  cls.grade,
                                  cls.section,
                                  row.subject
                                );
                                setBulkRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id
                                      ? {
                                          ...r,
                                          grade: cls.grade,
                                          section: cls.section,
                                          teacherId: res.teacherId,
                                          teacherName: res.teacherName,
                                        }
                                      : r
                                  )
                                );
                              }}
                              className="px-2 py-1 border border-[#D8E1FF] rounded-lg text-xs font-mono font-bold"
                            >
                              {EXAM_SCHOOL_CLASSES.map((c) => (
                                <option key={c.classCode} value={c.classCode}>
                                  {c.classCode}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-1.5 px-2">
                            <select
                              value={row.subject}
                              onChange={(e) => {
                                const sub = e.target.value;
                                const res = resolveTeacherForExam(row.grade, row.section, sub);
                                setBulkRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id
                                      ? {
                                          ...r,
                                          subject: sub,
                                          teacherId: res.teacherId,
                                          teacherName: res.teacherName,
                                        }
                                      : r
                                  )
                                );
                              }}
                              className="px-2 py-1 border border-[#D8E1FF] rounded-lg text-xs font-bold"
                            >
                              {CANONICAL_SUBJECTS.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-1.5 px-2">
                            <input
                              type="text"
                              value={row.teacherName}
                              onChange={(e) =>
                                setBulkRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id ? { ...r, teacherName: e.target.value } : r
                                  )
                                )
                              }
                              className="w-full min-w-[160px] px-2 py-1 border border-[#D8E1FF] rounded-lg text-xs"
                            />
                          </td>
                          <td className="py-1.5 px-2 text-center">
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={row.outOf}
                              onChange={(e) =>
                                setBulkRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id
                                      ? { ...r, outOf: Number(e.target.value) || bulkOutOf }
                                      : r
                                  )
                                )
                              }
                              className="w-16 px-2 py-1 border border-[#D8E1FF] rounded-lg text-xs font-mono font-bold text-center"
                            />
                          </td>
                          <td className="py-1.5 px-2 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setBulkRows((prev) => prev.filter((r) => r.id !== row.id))
                              }
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#E1E9FF] bg-[#F8FAFF] flex items-center justify-between">
              <span className="text-xs text-[#6B70A6]">
                Teachers &amp; Report Card out-of grades sync automatically per class ({TEACHER_ACCOUNTS.length} teachers mapped).
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 rounded-xl bg-white border border-[#D8E1FF] text-xs font-bold text-[#454A87] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveBulkModal}
                  disabled={bulkRows.length === 0}
                  className="px-5 py-2 rounded-xl bg-[#00A887] hover:bg-[#008F72] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Exam Table ({bulkRows.length} Slots)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ADMIN MODAL 2: AI TIMETABLE UPLOAD & CONVERTER           */}
      {/* ======================================================== */}
      {isAdmin && showAiModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1D4E]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white border border-[#E1E9FF] rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#5B35A8] via-[#312E81] to-[#1A1D4E] text-white p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Sparkles className="w-6 h-6 text-[#FF7F2A]" />
                <div>
                  <h3 className="text-base sm:text-lg font-black">
                    AI Exam Timetable Converter
                  </h3>
                  <p className="text-[11px] text-white/85">
                    Upload school Image, PDF, Excel/CSV sheet, or Text — converts directly into Report Card-aligned Exam Tables.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Supported Formats Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { icon: ImageIcon, label: 'Image (PNG / JPG)', sub: 'Photo or scan' },
                  { icon: FileText, label: 'PDF Timetable', sub: 'Official PDF sheet' },
                  { icon: FileSpreadsheet, label: 'Excel / CSV', sub: '.xlsx / .xls / .csv' },
                  { icon: ClipboardList, label: 'Text / Paste', sub: '.txt or typed rows' },
                ].map((fmt) => {
                  const Icon = fmt.icon;
                  return (
                    <div
                      key={fmt.label}
                      className="p-3 rounded-2xl bg-[#F8FAFF] border border-[#E1E9FF] flex items-center gap-2.5"
                    >
                      <Icon className="w-5 h-5 text-[#5B35A8] shrink-0" />
                      <div>
                        <div className="text-xs font-extrabold text-[#1A1D4E]">{fmt.label}</div>
                        <div className="text-[10px] text-[#6B70A6]">{fmt.sub}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Upload Dropzone & Text Input */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-[#1A1D4E]">
                    1. Upload Timetable File
                  </label>
                  <input
                    ref={aiFileInputRef}
                    type="file"
                    accept="image/*,.pdf,.xlsx,.xls,.csv,.txt"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setAiFile(f);
                      setAiError(null);
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => aiFileInputRef.current?.click()}
                    className="w-full min-h-[130px] border-2 border-dashed border-[#B9C5F5] hover:border-[#5B35A8] rounded-2xl bg-[#F8FAFF] hover:bg-[#F3EEFF]/50 transition-all p-4 flex flex-col items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-7 h-7 text-[#5B35A8]" />
                    <span className="text-xs font-extrabold text-[#1A1D4E]">
                      {aiFile ? aiFile.name : 'Click to select Image, PDF, Excel, or Text file'}
                    </span>
                    <span className="text-[11px] text-[#6B70A6]">
                      {aiFile
                        ? `${Math.max(1, Math.round(aiFile.size / 1024))} KB ready for AI conversion`
                        : 'Supports English, Kurdish, and Arabic school timetables'}
                    </span>
                  </button>
                  {aiFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setAiFile(null);
                        if (aiFileInputRef.current) aiFileInputRef.current.value = '';
                      }}
                      className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove selected file
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-extrabold text-[#1A1D4E]">
                    2. Or Paste Exam Text / Extra Instructions
                  </label>
                  <textarea
                    value={aiRawText}
                    onChange={(e) => setAiRawText(e.target.value)}
                    rows={5}
                    placeholder="Example:&#10;Jan 17 Grade 4A Math (20 marks), Grade 5A Science (20 marks)&#10;Jan 18 Grade 1-3 English (25 marks)..."
                    className="w-full p-3 rounded-2xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-medium text-[#1A1D4E] focus:outline-none focus:border-[#5B35A8]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFF] border border-[#E1E9FF] p-3.5 rounded-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#454A87]">Target Month Hint:</span>
                  <select
                    value={aiMonthHint}
                    onChange={(e) => setAiMonthHint(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
                  >
                    <option value="">Auto-detect from exam dates</option>
                    {ACADEMIC_EXAM_MONTHS.map((m) => (
                      <option key={m.monthKey} value={m.monthKey}>
                        {m.labelEn} ({m.courseNameEn})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleRunAiConvert}
                  disabled={aiLoading || (!aiFile && !aiRawText.trim())}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5B35A8] to-[#0087A5] text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  {aiLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#FF7F2A]" />
                  )}
                  <span>{aiLoading ? 'Converting Timetable with AI...' : 'Convert with AI'}</span>
                </button>
              </div>

              {aiError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {/* AI Preview Results */}
              {aiPreviewTables && aiPreviewTables.length > 0 && (
                <div className="space-y-4 pt-2 border-t border-[#E1E9FF]">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-[#1A1D4E] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        AI Extracted {aiPreviewTables.length} Exam Table(s) — Review Before Saving
                      </span>
                    </h4>
                  </div>

                  {aiPreviewTables.map((tbl) => (
                    <div
                      key={tbl.id}
                      className="border border-[#C8E5EC] rounded-2xl overflow-hidden bg-white"
                    >
                      <div className="p-3.5 bg-[#F0F8FA] border-b border-[#C8E5EC] flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-black text-[#1A1D4E]">{tbl.title}</div>
                          <div className="text-[11px] text-[#0087A5] font-semibold">
                            Month: {tbl.monthKey} • {tbl.semesterCourseLabel} • Report Card Slot:{' '}
                            {getSlotMeta(tbl.reportCardSlot).labelEn} • Default /{tbl.defaultOutOf}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white border border-[#C8E5EC] text-[11px] font-mono font-bold text-[#1A1D4E]">
                          {tbl.entries.length} Class Exam Entries
                        </span>
                      </div>
                      <div className="max-h-[240px] overflow-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead className="bg-[#F8FAFF] border-b border-[#E1E9FF] text-[#454A87] font-bold">
                            <tr>
                              <th className="py-2 px-3 text-left">Date</th>
                              <th className="py-2 px-3 text-left">Day</th>
                              <th className="py-2 px-3 text-left">Class</th>
                              <th className="py-2 px-3 text-left">Subject</th>
                              <th className="py-2 px-3 text-left">Assigned Teacher</th>
                              <th className="py-2 px-3 text-center">Out Of</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E1E9FF]">
                            {tbl.entries.slice(0, 60).map((e) => (
                              <tr key={e.id}>
                                <td className="py-1.5 px-3 font-mono font-bold">{e.date}</td>
                                <td className="py-1.5 px-3">{e.dayEn}</td>
                                <td className="py-1.5 px-3 font-mono font-bold text-[#0087A5]">
                                  {formatClassCode(e.grade, e.section)}
                                </td>
                                <td className="py-1.5 px-3 font-bold text-[#1A1D4E]">
                                  {e.subject}
                                </td>
                                <td className="py-1.5 px-3 text-[#454A87]">{e.teacherName}</td>
                                <td className="py-1.5 px-3 text-center font-mono font-bold">
                                  /{e.outOf}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#E1E9FF] bg-[#F8FAFF] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#D8E1FF] text-xs font-bold text-[#454A87] cursor-pointer"
              >
                Close
              </button>
              {aiPreviewTables && aiPreviewTables.length > 0 && (
                <button
                  type="button"
                  onClick={handleConfirmAiImport}
                  className="px-5 py-2 rounded-xl bg-[#00A887] hover:bg-[#008F72] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>Confirm &amp; Import into Exam System</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
