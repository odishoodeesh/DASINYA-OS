/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Download,
  LogOut,
  Search,
  BarChart3,
  Users,
  GraduationCap,
  CheckCircle2,
  BookOpen,
  FileSpreadsheet,
  Filter,
  Bus,
  Radio,
  MapPin,
  KeyRound,
  Copy,
  Check,
  Layers,
  ClipboardList,
  Heart,
  Printer,
  Loader2,
  AlertCircle,
  FileText,
  CalendarCheck2,
  Archive,
  Eye,
  EyeOff,
  Trash2,
  RotateCcw,
  Award,
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { StudentRecord } from '../data/importedStudents';
import {
  ALL_BUS_STOPS,
  BUS_DRIVER_ROUTES,
  BusAssignmentOverrides,
  BusDriverRoute,
  DEFAULT_SUPABASE_BUS_ID,
  NO_BUS_ASSIGNMENT,
  buildEffectiveBusDriverRoutes,
} from '../data/busRoutes';
import {
  ArchivedExamScheduleEntry,
  ExamGradeKey,
  ExamScheduleRow,
  ExamScheduleVisibilityMode,
  getExamDateBounds,
} from '../data/examsSchedule';
import { LiveBusState } from '../hooks/useBusTracking';
import { LiveBusMap } from './LiveBusMap';
import { BusControlPanel } from './BusControlPanel';
import { ExamsScheduleView } from './ExamsScheduleView';
import { ExamSystemWorkspace } from './ExamSystemWorkspace';
import { ExamTable, isExamTableHiddenFromPortals } from '../data/examSystem';
import { BehaviourReportCard } from './BehaviourReportCard';
import { AttendanceReportView } from './AttendanceReportView';
import { AdminReportCardsView } from './AdminReportCardsView';
import { HrAdminDashboardView } from './HrPortalSection';
import { AutoTimetableGeneratorView } from './AutoTimetableGeneratorView';
import { CommitteesWorkspace } from './CommitteesWorkspace';
import { HrApplication } from '../data/hrRecruitment';
import { CLASS_TIMETABLES, DayTimetable } from '../data/classSchedules';
import { SchoolCommittee } from '../data/committees';
import { StudentReportCardOverride } from '../data/reportCards';
import { exportReportCardsPdf } from '../lib/reportCardPdf';
import {
  ATTENDANCE_MONTHS,
  AttendanceCode,
  AttendanceMonthRecord,
  calcAllClassesAttendanceSummary,
} from '../data/attendanceReport';
import { exportBehaviourReportPdf, printBehaviourReport } from '../lib/behaviourPdf';
import {
  AdminExportDatasetKey,
  AdminExportSourceData,
  ExportPdfProgress,
  exportAllToExcelWorkbook,
  exportAllToPdf,
  exportDatasetToExcel,
  exportDatasetToPdf,
} from '../lib/adminExport';
import {
  BEHAVIOUR_MONTHS,
  MonthlyBehaviourReport,
  createEmptyBehaviourReport,
  getDefaultBehaviourMonthKey,
  makeBehaviourReportKey,
} from '../data/behaviourReport';
import {
  TEACHER_ACCOUNTS,
  CLASS_MENTORS,
  getMentorAssignmentForTeacher,
  getMentorForClass,
  DailySubjectRecord,
  getEffectiveDailyRecord,
  isGrade13,
  calcGrade13EvalTotal,
  calcGrade49ExamsTotal,
  calcGrade49GrandTotal100,
} from '../data/teacherPortal';
import {
  Language,
  formatGradeLabel,
  formatClassLabel,
  getTranslatedSubject,
} from '../lib/translations';

interface SubjectDescriptor {
  name: string;
  code: string;
  category: string;
}

interface AdminSummaryPanelProps {
  students: StudentRecord[];
  dailyRecords: Record<string, DailySubjectRecord>;
  schoolStructure: Record<string, string[]>;
  gradeCurriculum: Record<string, SubjectDescriptor[]>;
  officialSubjects: SubjectDescriptor[];
  liveBuses: Record<string, LiveBusState>;
  wsConnected: boolean;
  language: Language;
  isRtl: boolean;
  onSelectModalStudent: (student: StudentRecord) => void;
  onUpdateStudentClass: (studentId: string, newGrade: string, newSection: string) => void;
  examRows: ExamScheduleRow[];
  examTables: ExamTable[];
  onSaveExamTables: (tables: ExamTable[]) => void;
  onResetExamSystem: () => void;
  onUpdateExamCell: (rowId: string, grade: ExamGradeKey, value: string) => void;
  onUpdateExamDate: (rowId: string, newDate: string) => void;
  onResetExamSchedule: () => void;
  examVisibilityMode: ExamScheduleVisibilityMode;
  onChangeExamVisibilityMode: (mode: ExamScheduleVisibilityMode) => void;
  archivedExams: ArchivedExamScheduleEntry[];
  onArchiveCurrentExams: () => void;
  onRestoreArchivedExam: (archiveId: string) => void;
  onDeleteArchivedExam: (archiveId: string) => void;
  examsHiddenFromPortals: boolean;
  schoolLogoUrl: string;
  behaviourReports: Record<string, MonthlyBehaviourReport>;
  attendanceRecords: Record<string, AttendanceMonthRecord>;
  attendanceHolidays: Record<string, boolean>;
  attendanceEnglishNames: Record<string, string>;
  onUpdateAttendanceDay: (
    studentId: string,
    monthKey: string,
    day: number,
    code: AttendanceCode | ''
  ) => void;
  onBulkFillAttendanceDayPresent: (
    classStudents: StudentRecord[],
    monthKey: string,
    day: number
  ) => void;
  onToggleAttendanceHoliday: (dateIso: string) => void;
  onUpdateAttendanceEnglishName: (studentId: string, nameEn: string) => void;
  busAssignments: BusAssignmentOverrides;
  onChangeStudentBus: (studentId: string, driverId: string) => void;
  onBulkChangeStudentBus: (updates: Array<{ studentId: string; driverId: string }>) => void;
  onResetBusAssignments: () => void;
  reportCardOverrides: Record<string, StudentReportCardOverride>;
  onUpdateReportCardOverride: (studentId: string, next: StudentReportCardOverride | null) => void;
  hrApplications: HrApplication[];
  onRefreshHrApplications: () => void;
  onUpdateHrApplication: (id: string, patch: Partial<HrApplication>) => Promise<void>;
  onDeleteHrApplication: (id: string) => Promise<void>;
  publishedTimetables: Record<string, DayTimetable[]> | null;
  onPublishTimetables: (next: Record<string, DayTimetable[]> | null) => void;
  committees: SchoolCommittee[];
  onSaveCommittees: (next: SchoolCommittee[]) => void;
  onExportStudentsCsv: () => void;
  onSignOut: () => void;
}

interface SubjectClassStats {
  subjectName: string;
  inCurriculum: boolean;
  gradedCount: number;
  entryPct: number;
  avg: number | null;
  passRate: number | null;
}

interface ClassSummaryRow {
  grade: string;
  section: string;
  label: string;
  studentCount: number;
  outOf: number;
  passMark: number;
  classAvg: number | null;
  overallPassRate: number | null;
  totalGradedEntries: number;
  subjects: Record<string, SubjectClassStats>;
}

function getStudentSubjectTermScore(
  student: StudentRecord,
  subjectName: string,
  dailyRecords: Record<string, DailySubjectRecord>
): number | null {
  const rec = getEffectiveDailyRecord(student, subjectName, dailyRecords);
  if (rec.kind === 'g13') {
    const e1 = calcGrade13EvalTotal(rec.eval1);
    if (typeof e1 === 'number') return e1;
    const other = [rec.eval2, rec.eval3, rec.eval4]
      .map((b) => calcGrade13EvalTotal(b))
      .filter((v): v is number => typeof v === 'number');
    if (other.length > 0) {
      return Number((other.reduce((a, b) => a + b, 0) / other.length).toFixed(1));
    }
    return null;
  }

  const ex = calcGrade49ExamsTotal(rec);
  if (typeof ex === 'number') return ex;

  const grand100 = calcGrade49GrandTotal100(rec);
  if (typeof grand100 === 'number') {
    return Number((grand100 * 0.2).toFixed(1));
  }
  return null;
}

export const AdminSummaryPanel: React.FC<AdminSummaryPanelProps> = ({
  students,
  dailyRecords,
  schoolStructure,
  gradeCurriculum,
  officialSubjects,
  liveBuses,
  wsConnected,
  language,
  isRtl,
  onSelectModalStudent,
  onUpdateStudentClass,
  examRows,
  examTables,
  onSaveExamTables,
  onResetExamSystem,
  onUpdateExamCell,
  onUpdateExamDate,
  onResetExamSchedule,
  examVisibilityMode,
  onChangeExamVisibilityMode,
  archivedExams,
  onArchiveCurrentExams,
  onRestoreArchivedExam,
  onDeleteArchivedExam,
  examsHiddenFromPortals,
  schoolLogoUrl,
  behaviourReports,
  attendanceRecords,
  attendanceHolidays,
  attendanceEnglishNames,
  onUpdateAttendanceDay,
  onBulkFillAttendanceDayPresent,
  onToggleAttendanceHoliday,
  onUpdateAttendanceEnglishName,
  busAssignments,
  onChangeStudentBus,
  onBulkChangeStudentBus,
  onResetBusAssignments,
  reportCardOverrides,
  onUpdateReportCardOverride,
  hrApplications,
  onRefreshHrApplications,
  onUpdateHrApplication,
  onDeleteHrApplication,
  publishedTimetables,
  onPublishTimetables,
  committees,
  onSaveCommittees,
  onExportStudentsCsv,
  onSignOut,
}) => {
  const [adminTab, setAdminTab] = useState<'summary' | 'students' | 'report_cards' | 'teachers' | 'buses' | 'bus_control' | 'class_control' | 'exams' | 'behaviour' | 'attendance' | 'hr' | 'timetable_gen' | 'committees' | 'export'>('summary');
  const [sectionCategoryFilter, setSectionCategoryFilter] = useState<'all' | 'academics' | 'operations' | 'people'>('all');
  const [selectedDriverId, setSelectedDriverId] = useState<string>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [teacherSearch, setTeacherSearch] = useState<string>('');
  const [copiedPwdKey, setCopiedPwdKey] = useState<string | null>(null);

  // Export Center state
  const [exportGradeScope, setExportGradeScope] = useState<string>('ALL');
  const [exportClassScope, setExportClassScope] = useState<string>('ALL');
  const [exportBusyKey, setExportBusyKey] = useState<string | null>(null);
  const [exportPdfProgress, setExportPdfProgress] = useState<ExportPdfProgress | null>(null);
  const [exportNotice, setExportNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Monthly Behaviour Report viewer state (read-only in Admin; Mentor-only edit in Teacher Portal)
  const [behGrade, setBehGrade] = useState<string>('Grade 1');
  const [behSection, setBehSection] = useState<string>('Class A');
  const [behMonthKey, setBehMonthKey] = useState<string>(() => getDefaultBehaviourMonthKey());
  const [behStudentId, setBehStudentId] = useState<string>(() => students[0]?.id || '');
  const [behDownloadingPdf, setBehDownloadingPdf] = useState<boolean>(false);
  const [behSaveMessage, setBehSaveMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [expandedArchiveId, setExpandedArchiveId] = useState<string | null>(() =>
    archivedExams[0]?.id || null
  );


  const handleCopyPassword = (pwd: string, key: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(pwd).catch(() => {});
    }
    setCopiedPwdKey(key);
    window.setTimeout(() => {
      setCopiedPwdKey((curr) => (curr === key ? null : curr));
    }, 1500);
  };

  const gradeKeys = useMemo(() => Object.keys(schoolStructure), [schoolStructure]);

  const effectiveBusRoutes = useMemo(
    () => buildEffectiveBusDriverRoutes(students, busAssignments),
    [students, busAssignments]
  );

  const effectiveAllBusStops = useMemo(
    () => effectiveBusRoutes.flatMap((d) => d.stops),
    [effectiveBusRoutes]
  );

  // Compute live class summaries across all 16 sections & all official subjects
  const classSummaries = useMemo<ClassSummaryRow[]>(() => {
    const rows: ClassSummaryRow[] = [];

    for (const grade of gradeKeys) {
      const sections = schoolStructure[grade] || [];
      const currSubjects = new Set(
        (gradeCurriculum[grade] || officialSubjects).map((s) => s.name)
      );
      const primary13 = isGrade13(grade);
      const outOf = primary13 ? 25 : 20;
      const passMark = primary13 ? 12.5 : 10.0;

      for (const section of sections) {
        const classStudents = students.filter(
          (s) => s.grade === grade && s.section === section
        );
        const studentCount = classStudents.length;

        const subjectMap: Record<string, SubjectClassStats> = {};
        let totalScoreSum = 0;
        let totalGradedCount = 0;
        let totalPassedCount = 0;

        for (const sub of officialSubjects) {
          const inCurriculum = currSubjects.has(sub.name);
          const scores: number[] = [];

          for (const st of classStudents) {
            const sc = getStudentSubjectTermScore(st, sub.name, dailyRecords);
            if (typeof sc === 'number') {
              scores.push(sc);
            }
          }

          const gradedCount = scores.length;
          const entryPct =
            studentCount > 0 ? Math.round((gradedCount / studentCount) * 100) : 0;
          const avg =
            gradedCount > 0
              ? Number((scores.reduce((a, b) => a + b, 0) / gradedCount).toFixed(1))
              : null;
          const passed = scores.filter((v) => v >= passMark).length;
          const passRate =
            gradedCount > 0 ? Math.round((passed / gradedCount) * 100) : null;

          if (gradedCount > 0) {
            totalScoreSum += scores.reduce((a, b) => a + b, 0);
            totalGradedCount += gradedCount;
            totalPassedCount += passed;
          }

          subjectMap[sub.name] = {
            subjectName: sub.name,
            inCurriculum,
            gradedCount,
            entryPct,
            avg,
            passRate,
          };
        }

        const shortGrade = grade.replace(/\D/g, '');
        const shortSection = section.replace('Class ', '');

        rows.push({
          grade,
          section,
          label: `Grade ${shortGrade}${shortSection}`,
          studentCount,
          outOf,
          passMark,
          classAvg:
            totalGradedCount > 0
              ? Number((totalScoreSum / totalGradedCount).toFixed(1))
              : null,
          overallPassRate:
            totalGradedCount > 0
              ? Math.round((totalPassedCount / totalGradedCount) * 100)
              : null,
          totalGradedEntries: totalGradedCount,
          subjects: subjectMap,
        });
      }
    }

    return rows;
  }, [gradeKeys, schoolStructure, gradeCurriculum, officialSubjects, students, dailyRecords]);

  // Global KPI stats
  const globalStats = useMemo(() => {
    const totalSections = classSummaries.length;
    const totalMarksEntered = classSummaries.reduce(
      (sum, r) => sum + r.totalGradedEntries,
      0
    );
    const totalPossibleCurriculumSlots = classSummaries.reduce((sum, r) => {
      const currCount = Object.values(r.subjects).filter((s) => s.inCurriculum).length;
      return sum + r.studentCount * currCount;
    }, 0);
    const entryCompletionPct =
      totalPossibleCurriculumSlots > 0
        ? Math.round((totalMarksEntered / totalPossibleCurriculumSlots) * 100)
        : 0;

    let passedAll = 0;
    for (const r of classSummaries) {
      for (const st of students.filter(
        (x) => x.grade === r.grade && x.section === r.section
      )) {
        for (const sub of officialSubjects) {
          const sc = getStudentSubjectTermScore(st, sub.name, dailyRecords);
          if (typeof sc === 'number' && sc >= r.passMark) {
            passedAll++;
          }
        }
      }
    }
    const overallPassRate =
      totalMarksEntered > 0 ? Math.round((passedAll / totalMarksEntered) * 100) : 0;

    return {
      totalSections,
      totalMarksEntered,
      entryCompletionPct,
      overallPassRate,
    };
  }, [classSummaries, students, officialSubjects, dailyRecords]);

  const filteredSummaries = useMemo(() => {
    if (gradeFilter === 'ALL') return classSummaries;
    return classSummaries.filter((r) => r.grade === gradeFilter);
  }, [classSummaries, gradeFilter]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (gradeFilter !== 'ALL' && s.grade !== gradeFilter) return false;
      if (sectionFilter !== 'ALL' && s.section !== sectionFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.rollNumber.toLowerCase().includes(q) ||
          (s.guardianPassword || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, gradeFilter, sectionFilter, searchQuery]);

  const filteredTeachers = useMemo(() => {
    if (!teacherSearch.trim()) return TEACHER_ACCOUNTS;
    const q = teacherSearch.toLowerCase().trim();
    return TEACHER_ACCOUNTS.filter((t) => {
      const m = getMentorAssignmentForTeacher(t.id);
      return (
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.subjectLabel.toLowerCase().includes(q) ||
        t.phone.replace(/\s+/g, '').includes(q.replace(/\s+/g, '')) ||
        (m
          ? m.classCode.toLowerCase().includes(q) ||
            m.mentorShortName.toLowerCase().includes(q) ||
            'mentor'.includes(q)
          : false)
      );
    });
  }, [teacherSearch]);

  const attendanceSummaryData = useMemo(() => {
    const classRows = calcAllClassesAttendanceSummary(
      students,
      schoolStructure,
      attendanceRecords,
      attendanceHolidays
    );
    let totalP = 0;
    let totalA = 0;
    let totalL = 0;
    for (const row of classRows) {
      totalP += row.totalP;
      totalA += row.totalA;
      totalL += row.totalL;
    }
    const recorded = totalP + totalA + totalL;
    const ratePct =
      recorded > 0 && totalP > 0 ? Math.round(((totalP + totalL) / recorded) * 100) : null;
    const holidayCount = Object.values(attendanceHolidays).filter(Boolean).length;
    return { classRows, totalP, totalA, totalL, recorded, ratePct, holidayCount };
  }, [students, schoolStructure, attendanceRecords, attendanceHolidays]);

  const assignedBusStudentIdSet = useMemo(() => {
    const ids = new Set<string>();
    for (const drv of effectiveBusRoutes) {
      for (const stp of drv.stops) {
        for (const rdr of stp.riders) {
          for (const sid of rdr.matchedStudentIds) {
            ids.add(sid);
          }
        }
      }
    }
    return ids;
  }, [effectiveBusRoutes]);

  const schoolSectionSummaries = useMemo(() => {
    const g13Count = students.filter((s) => isGrade13(s.grade)).length;
    const g49Count = students.length - g13Count;
    const pwdCount = students.filter((s) => Boolean(s.guardianPassword)).length;
    const overrideCount = Object.keys(reportCardOverrides).length;
    const avgClassSize =
      globalStats.totalSections > 0 ? Math.round(students.length / globalStats.totalSections) : 0;

    const behList = Object.values(behaviourReports);
    const publishedBehCount = behList.filter((b) => b.published).length;
    const draftBehCount = behList.length - publishedBehCount;
    const uniqueBehStudents = new Set(behList.map((b) => b.studentId)).size;

    const activeExamTables = examTables.filter(
      (t) => !isExamTableHiddenFromPortals(t, examVisibilityMode)
    ).length;
    const hiddenExamTables = examTables.length - activeExamTables;
    const totalExamSlots = examTables.reduce((sum, t) => sum + t.entries.length, 0);

    const bus1Live = liveBuses[DEFAULT_SUPABASE_BUS_ID];
    const activeBusCount =
      effectiveBusRoutes.filter((d) => liveBuses[d.id]?.active).length +
      (bus1Live?.active ? 1 : 0);

    const assignedBusCount = students.filter(
      (s) => assignedBusStudentIdSet.has(s.id) && busAssignments[s.id] !== NO_BUS_ASSIGNMENT
    ).length;
    const unassignedBusCount = Math.max(0, students.length - assignedBusCount);
    const busOverrideCount = Object.keys(busAssignments).length;
    const busCoveragePct =
      students.length > 0 ? Math.round((assignedBusCount / students.length) * 100) : 0;

    const activeScheduleMap = publishedTimetables || CLASS_TIMETABLES;
    const scheduledClassCount = Object.keys(activeScheduleMap).length;
    const weeklyPeriodsCount = Object.values(activeScheduleMap).reduce(
      (sum, days) => sum + days.reduce((ds, d) => ds + d.periods.length, 0),
      0
    );

    const activeCommittees = committees.filter((c) => c.status === 'active').length;
    const visibleCommittees = committees.filter((c) => c.visibleToTeachers).length;
    const committeeMembers = committees.reduce((sum, c) => sum + c.members.length, 0);
    const committeeTasksTotal = committees.reduce((sum, c) => sum + c.tasks.length, 0);
    const committeeTasksDone = committees.reduce(
      (sum, c) => sum + c.tasks.filter((t) => t.completed).length,
      0
    );

    const hrTeachers = hrApplications.filter((a) => a.positionType === 'Teacher').length;
    const hrStaff = hrApplications.length - hrTeachers;
    const hrPipeline = hrApplications.filter(
      (a) => a.status === 'shortlisted' || a.status === 'interview'
    ).length;
    const hrHired = hrApplications.filter((a) => a.status === 'hired').length;
    const hrNew = hrApplications.filter((a) => a.status === 'new').length;
    const hrWithCv = hrApplications.filter((a) => a.hasCvFile).length;

    const t = (en: string, ku: string, ar: string) =>
      language === 'ku' ? ku : language === 'ar' ? ar : en;

    return [
      {
        id: 'academics_marks',
        tab: 'summary' as const,
        scrollToMarks: true,
        category: 'academics' as const,
        icon: <BarChart3 className="w-4 h-4 text-[#0087A5]" />,
        title: t('Academic Marks & Grades', 'نمرێن قوتابخانێ و هەلسەنگاندن', 'الدرجات والتقييم الأكاديمي'),
        subtitle: t('Grades 1–9 subject scores & pass rates', 'پۆلێن ١–٩ · ڕێژەیا سەرکەفتنێ', 'الصفوف ١–٩ · نسب النجاح'),
        primaryValue: `${globalStats.overallPassRate}%`,
        primaryLabel: t('Pass Rate', 'ڕێژەیا سەرکەفتنێ', 'نسبة النجاح'),
        statusText: t(
          `${globalStats.entryCompletionPct}% entry complete`,
          `${globalStats.entryCompletionPct}% تۆمارکرن تەمامە`,
          `${globalStats.entryCompletionPct}% من الإدخال مكتمل`
        ),
        statusTone: globalStats.entryCompletionPct >= 80 ? ('emerald' as const) : ('amber' as const),
        metrics: [
          { label: t('Recorded', 'نمرێن تۆمارکری', 'المرصودة'), value: `${globalStats.totalMarksEntered}` },
          { label: t('Entry', 'پێشکەفتن', 'الإدخال'), value: `${globalStats.entryCompletionPct}%` },
          { label: t('Sections', 'بەش', 'الشعب'), value: `${globalStats.totalSections}` },
        ],
      },
      {
        id: 'students_registry',
        tab: 'students' as const,
        category: 'academics' as const,
        icon: <Users className="w-4 h-4 text-[#0087A5]" />,
        title: t('Students & Passwords', 'قوتابی و پاسوۆرد', 'الطلاب وكلمات المرور'),
        subtitle: t('Master student directory & credentials', 'تۆمارا فەرمی و هەژمارێن سەمیانان', 'السجل الرسمي وحسابات أولياء الأمور'),
        primaryValue: `${students.length}`,
        primaryLabel: t('Total Students', 'سەرجەمێ قوتابیان', 'إجمالي الطلاب'),
        statusText: t(
          `${pwdCount}/${students.length} active passwords`,
          `${pwdCount}/${students.length} پاسوۆرد چالاکە`,
          `${pwdCount}/${students.length} كلمة مرور نشطة`
        ),
        statusTone: 'emerald' as const,
        metrics: [
          { label: t('Grades 1–3', 'پۆل ١–٣', 'صفوف ١–٣'), value: `${g13Count}` },
          { label: t('Grades 4–9', 'پۆل ٤–٩', 'صفوف ٤–٩'), value: `${g49Count}` },
          { label: t('Passwords', 'پاسوۆرد', 'كلمات المرور'), value: `${pwdCount}` },
        ],
      },
      {
        id: 'report_cards',
        tab: 'report_cards' as const,
        category: 'academics' as const,
        icon: <Award className="w-4 h-4 text-[#0E7B9C]" />,
        title: t('Official Report Cards (A4)', 'کارنامەیێن فەرمی (A4)', 'الشهادات المدرسية (A4)'),
        subtitle: t('Cycle 1 & 2 official PDF print templates', 'قالبێ فەرمی بۆ بازنێ ١ و ٢', 'القالب الرسمي للحلقتين ١ و ٢'),
        primaryValue: `${students.length}`,
        primaryLabel: t('Ready Cards', 'کارنامێن ئامادە', 'شهادة جاهزة'),
        statusText: t(
          overrideCount > 0 ? `${overrideCount} custom overrides` : 'Auto-synced with live marks',
          overrideCount > 0 ? `${overrideCount} دەستکاریێن تایبەت` : 'هەڤگرتی دگەل نمران',
          overrideCount > 0 ? `${overrideCount} تعديل خاص` : 'متزامن تلقائياً مع الدرجات'
        ),
        statusTone: 'sky' as const,
        metrics: [
          { label: t('Cycle 1 (G1–3)', 'بازنێ ١', 'الحلقة ١'), value: `${g13Count}` },
          { label: t('Cycle 2 (G4–9)', 'بازنێ ٢', 'الحلقة ٢'), value: `${g49Count}` },
          { label: t('Overrides', 'دەستکاری', 'التعديلات'), value: `${overrideCount}` },
        ],
      },
      {
        id: 'attendance',
        tab: 'attendance' as const,
        category: 'operations' as const,
        icon: <CalendarCheck2 className="w-4 h-4 text-[#00A887]" />,
        title: t('Attendance Report 2026–2027', 'ئامادەبوون ٢٠٢٦-٢٠٢٧', 'الحضور والغياب ٢٠٢٦-٢٠٢٧'),
        subtitle: t('Daily presence, absences & school holidays', 'تۆمارا رۆژانە و پشوویێن فەرمی', 'السجل اليومي والعطل الرسمية'),
        primaryValue: attendanceSummaryData.ratePct !== null ? `${attendanceSummaryData.ratePct}%` : '—',
        primaryLabel: t('Attendance Rate', 'ڕێژەیا ئامادەبوونێ', 'نسبة الحضور'),
        statusText: t(
          `${ATTENDANCE_MONTHS.length} months · ${attendanceSummaryData.holidayCount} holidays`,
          `${ATTENDANCE_MONTHS.length} هەیڤ · ${attendanceSummaryData.holidayCount} پشوو`,
          `${ATTENDANCE_MONTHS.length} أشهر · ${attendanceSummaryData.holidayCount} عطلة`
        ),
        statusTone:
          attendanceSummaryData.ratePct === null
            ? ('indigo' as const)
            : attendanceSummaryData.ratePct >= 90
            ? ('emerald' as const)
            : ('amber' as const),
        metrics: [
          { label: t('Present', 'ئامادە', 'حاضر'), value: `${attendanceSummaryData.totalP}` },
          { label: t('Absent', 'غیاب', 'غائب'), value: `${attendanceSummaryData.totalA}` },
          { label: t('Leave', 'رێپێدان', 'إجازة'), value: `${attendanceSummaryData.totalL}` },
        ],
      },
      {
        id: 'behaviour',
        tab: 'behaviour' as const,
        category: 'academics' as const,
        icon: <Heart className="w-4 h-4 text-[#FF7F2A]" />,
        title: t('Monthly Behaviour Reports', 'راپۆرتێن سلوکی یێن هەیڤانە', 'تقارير السلوك الشهرية'),
        subtitle: t('Mentor behavioural evaluations & PDFs', 'هەلسەنگاندنا ڕابەرێن پۆلان', 'تقييمات مرشدي الصفوف'),
        primaryValue: `${behList.length}`,
        primaryLabel: t('Saved Reports', 'راپۆرتێن پاراستی', 'تقرير محفوظ'),
        statusText: t(
          `${publishedBehCount} published · ${BEHAVIOUR_MONTHS.length} months`,
          `${publishedBehCount} بەڵاڤکری · ${BEHAVIOUR_MONTHS.length} هەیڤ`,
          `${publishedBehCount} منشور · ${BEHAVIOUR_MONTHS.length} أشهر`
        ),
        statusTone: publishedBehCount > 0 ? ('emerald' as const) : ('indigo' as const),
        metrics: [
          { label: t('Published', 'بەڵاڤکری', 'منشور'), value: `${publishedBehCount}` },
          { label: t('Drafts', 'رەشنڤیس', 'مسودة'), value: `${draftBehCount}` },
          { label: t('Students', 'قوتابی', 'الطلاب'), value: `${uniqueBehStudents}` },
        ],
      },
      {
        id: 'exams',
        tab: 'exams' as const,
        category: 'academics' as const,
        icon: examsHiddenFromPortals ? (
          <Archive className="w-4 h-4 text-amber-600" />
        ) : (
          <ClipboardList className="w-4 h-4 text-[#0087A5]" />
        ),
        title: t('Exams & Archive', 'ئەزموون و ئەرشیف', 'الامتحانات والأرشيف'),
        subtitle: t('Monthly exam tables, AI parser & archive', 'خشتەیێن ئەزموونان و ئەرشیفکرن', 'جداول الامتحانات والأرشفة'),
        primaryValue: `${activeExamTables}`,
        primaryLabel: t('Active Tables', 'خشتێن چالاک', 'جداول نشطة'),
        statusText: examsHiddenFromPortals
          ? t('Hidden from parent & teacher portals', 'د ناڤ ئەدمیندا ئەرشیفکریە', 'مخفي ومؤرشف عن البوابات')
          : t('Visible to teachers & parents', 'دیارە بۆ مامۆستا و سەمیانان', 'ظاهر للمعلمين وأولياء الأمور'),
        statusTone: examsHiddenFromPortals ? ('amber' as const) : ('emerald' as const),
        metrics: [
          { label: t('Exam Slots', 'ئەزموون', 'مواعيد'), value: `${totalExamSlots}` },
          { label: t('Hidden Tables', 'ڤەشارتی', 'مخفية'), value: `${hiddenExamTables}` },
          { label: t('Snapshots', 'ئەرشیف', 'لقطات'), value: `${archivedExams.length}` },
        ],
      },
      {
        id: 'teachers',
        tab: 'teachers' as const,
        category: 'people' as const,
        icon: <GraduationCap className="w-4 h-4 text-[#0087A5]" />,
        title: t('Teachers & Class Mentors', 'مامۆستا و ڕابەرێن پۆلان', 'المعلمون ومرشدو الصفوف'),
        subtitle: t('Faculty accounts, mentors & mark progress', 'هەژمارێن مامۆستایان و ڕابەران', 'حسابات الكادر التدريسي'),
        primaryValue: `${TEACHER_ACCOUNTS.length}`,
        primaryLabel: t('Teachers', 'مامۆستا', 'معلم'),
        statusText: t(
          `${CLASS_MENTORS.length} designated class mentors`,
          `${CLASS_MENTORS.length} ڕابەرێن پۆلان`,
          `${CLASS_MENTORS.length} مرشد صف معين`
        ),
        statusTone: 'sky' as const,
        metrics: [
          { label: t('Mentors', 'ڕابەر', 'المرشدون'), value: `${CLASS_MENTORS.length}` },
          { label: t('Subjects', 'بابەت', 'المواد'), value: `${officialSubjects.length}` },
          { label: t('Entry %', 'تۆمارکرن', 'الإدخال'), value: `${globalStats.entryCompletionPct}%` },
        ],
      },
      {
        id: 'class_control',
        tab: 'class_control' as const,
        category: 'academics' as const,
        icon: <Layers className="w-4 h-4 text-[#00A887]" />,
        title: t('Class Control & Sections', 'کۆنترۆلا پۆل و بەشان', 'إدارة وترتيب الصفوف'),
        subtitle: t('Section allocation across Grades 1–9', 'دابەشکرنا قوتابیان لسەر پۆلان', 'توزيع الطلاب على الشعب'),
        primaryValue: `${globalStats.totalSections}`,
        primaryLabel: t('Active Classes', 'بەشێن چالاک', 'شعبة نشطة'),
        statusText: t(
          `Avg ${avgClassSize} students per section`,
          `تێکڕا ${avgClassSize} قوتابی د هەر بەشەکێدا`,
          `متوسط ${avgClassSize} طالب في الشعبة`
        ),
        statusTone: 'emerald' as const,
        metrics: [
          { label: t('Grades', 'پۆل', 'الصفوف'), value: `${gradeKeys.length}` },
          { label: t('Sections', 'بەش', 'الشعب'), value: `${globalStats.totalSections}` },
          { label: t('Avg Size', 'تێکڕا', 'المتوسط'), value: `${avgClassSize}` },
        ],
      },
      {
        id: 'buses_live',
        tab: 'buses' as const,
        category: 'operations' as const,
        icon: <Radio className="w-4 h-4 text-[#0087A5]" />,
        title: t('Live School Buses', 'پاسێن قوتابخانێ (GPS)', 'تتبع حافلات المدرسة'),
        subtitle: t('Real-time GPS fleet map & driver pins', 'چاڤدێریا زیندوو یا نەخشەیێ پاسان', 'خريطة التتبع المباشر للحافلات'),
        primaryValue: `${effectiveBusRoutes.length}`,
        primaryLabel: t('Fleet Buses', 'پاسێن قوتابخانێ', 'إجمالي الحافلات'),
        statusText:
          activeBusCount > 0
            ? t(
                `${activeBusCount} broadcasting live GPS`,
                `${activeBusCount} پاس د کاردانە (GPS)`,
                `${activeBusCount} حافلات تبث الموقع الآن`
              )
            : t(
                wsConnected ? 'Live link connected · standby' : 'Fleet routes & pins ready',
                wsConnected ? 'پەیوەندیا زیندوو بەرهەڤە' : 'ڕێک و خالێن پاسان بەرهەڤن',
                wsConnected ? 'الاتصال المباشر جاهز' : 'المسارات والنقاط جاهزة'
              ),
        statusTone: activeBusCount > 0 ? ('emerald' as const) : ('sky' as const),
        metrics: [
          { label: t('Live Active', 'چالاک نوکە', 'نشط الآن'), value: `${activeBusCount}` },
          { label: t('Stops', 'خاڵ', 'المحطات'), value: `${effectiveAllBusStops.length}` },
          { label: t('GPS Stream', 'زیندوو', 'البث'), value: wsConnected ? t('Online', 'گرێدایە', 'متصل') : t('Standby', 'ئامادە', 'جاهز') },
        ],
      },
      {
        id: 'bus_control',
        tab: 'bus_control' as const,
        category: 'operations' as const,
        icon: <Bus className="w-4 h-4 text-[#FF7F2A]" />,
        title: t('Bus Control & Routing', 'کۆنترۆلا باسان و ڕێکخستن', 'إدارة وتوزيع الحافلات'),
        subtitle: t('Student-to-bus roster & reassignment', 'دابەشکرنا قوتابیان لسەر پاسان', 'توزيع الطلاب على مسارات الحافلات'),
        primaryValue: `${assignedBusCount}`,
        primaryLabel: t('Assigned Riders', 'سواربوویێن تۆمارکری', 'طالب مسجل بالحافلات'),
        statusText: t(
          `${busCoveragePct}% of students assigned to routes`,
          `${busCoveragePct}% ژ قوتابیان لسەر پاسان هاتینە دابەشکرن`,
          `${busCoveragePct}% من الطلاب موزعين على الحافلات`
        ),
        statusTone: 'sky' as const,
        metrics: [
          { label: t('Assigned', 'دابەشکری', 'موزع'), value: `${assignedBusCount}` },
          { label: t('Unassigned', 'بێ پاس', 'غير موزع'), value: `${unassignedBusCount}` },
          { label: t('Custom Moves', 'گۆهۆڕین', 'تعديلات'), value: `${busOverrideCount}` },
        ],
      },
      {
        id: 'timetable_gen',
        tab: 'timetable_gen' as const,
        category: 'operations' as const,
        icon: <CalendarDays className="w-4 h-4 text-[#00A887]" />,
        title: t('Auto Class Timetable', 'خشتەیێ وانان یێ ئۆتۆماتیک', 'مولّد الجدول المدرسي'),
        subtitle: t('Weekly 7-period schedule across all sections', 'خشتەیێ حەفتیانە بۆ هەمی پۆلان', 'الجدول الأسبوعي لجميع الصفوف'),
        primaryValue: `${scheduledClassCount}`,
        primaryLabel: t('Classes Scheduled', 'پۆلێن د خشتەیدا', 'شعبة مجدولة'),
        statusText: publishedTimetables
          ? t('Custom generated schedule published', 'خشتەیێ دروستکری یێ بەڵاڤکریە', 'الجدول المخصص منشور')
          : t('Official default timetable active', 'خشتەیێ فەرمی یێ چالاکە', 'الجدول الرسمي الافتراضي نشط'),
        statusTone: publishedTimetables ? ('emerald' as const) : ('sky' as const),
        metrics: [
          { label: t('Weekly Periods', 'وانێن حەفتیانە', 'حصص أسبوعية'), value: `${weeklyPeriodsCount}` },
          { label: t('Days/Week', 'رۆژ', 'أيام'), value: '5' },
          {
            label: t('Source', 'ژێدەر', 'المصدر'),
            value: publishedTimetables
              ? t('Custom', 'تایبەت', 'مخصص')
              : t('Official', 'فەرمی', 'رسمي'),
          },
        ],
      },
      {
        id: 'committees',
        tab: 'committees' as const,
        category: 'people' as const,
        icon: <Users className="w-4 h-4 text-[#5B35A8]" />,
        title: t('School Committees (لجنة)', 'لژنەیێن قوتابخانێ', 'اللجان المدرسية'),
        subtitle: t('Exam, checking, registration & discipline', 'ئەزموون، پشکنین، تۆمارکرن و رەوشت', 'الامتحانات، الفحص، التسجيل والانضباط'),
        primaryValue: `${committees.length}`,
        primaryLabel: t('Committees', 'لژنە', 'لجان'),
        statusText: t(
          `${visibleCommittees}/${committees.length} visible in Teacher Portal`,
          `${visibleCommittees}/${committees.length} دیارە بۆ مامۆستایان`,
          `${visibleCommittees}/${committees.length} ظاهرة في بوابة المعلم`
        ),
        statusTone: 'indigo' as const,
        metrics: [
          { label: t('Active', 'چالاک', 'نشطة'), value: `${activeCommittees}` },
          { label: t('Members', 'ئەندام', 'أعضاء'), value: `${committeeMembers}` },
          { label: t('Tasks Done', 'ئەرک', 'مهام منجزة'), value: `${committeeTasksDone}/${committeeTasksTotal}` },
        ],
      },
      {
        id: 'hr',
        tab: 'hr' as const,
        category: 'people' as const,
        icon: <Briefcase className="w-4 h-4 text-[#FF7F2A]" />,
        title: t('HR & Recruitment', 'HR و دامەزراندن', 'الموارد البشرية والتوظيف'),
        subtitle: t('Teacher & staff applicants with CVs', 'فۆرمێن دامەزراندنێ و CV', 'طلبات التوظيف والسير الذاتية'),
        primaryValue: `${hrApplications.length}`,
        primaryLabel: t('Applications', 'داخوازی', 'طلب توظيف'),
        statusText: t(
          `${hrNew} new · ${hrWithCv} CVs attached`,
          `${hrNew} نوو · ${hrWithCv} CV هەنە`,
          `${hrNew} جديد · ${hrWithCv} سيرة ذاتية`
        ),
        statusTone: hrNew > 0 ? ('amber' as const) : ('emerald' as const),
        metrics: [
          { label: t('Teachers / Staff', 'مامۆستا / کارمەند', 'معلم / موظف'), value: `${hrTeachers}/${hrStaff}` },
          { label: t('Shortlisted', 'بژاردە', 'مؤهل'), value: `${hrPipeline}` },
          { label: t('Hired', 'دامەزراو', 'معيّن'), value: `${hrHired}` },
        ],
      },
      {
        id: 'export',
        tab: 'export' as const,
        category: 'operations' as const,
        icon: <FileSpreadsheet className="w-4 h-4 text-[#00A887]" />,
        title: t('Export Center (Excel / PDF)', 'ناڤەندا دەرئێخستنێ', 'مركز التصدير (Excel / PDF)'),
        subtitle: t('Bulk school workbooks & A4 PDF reports', 'فایلێن ئێکسل و PDF یێن گشتی', 'تصدير التقارير والملفات المجمعة'),
        primaryValue: '11',
        primaryLabel: t('Export Datasets', 'جۆرێن فایلان', 'مجموعات بيانات'),
        statusText: t(
          'Excel & print-ready PDF pipelines active',
          'ئێکسل و PDF یێن چاپکرنێ بەرهەڤن',
          'تصدير Excel و PDF جاهز للطباعة'
        ),
        statusTone: 'emerald' as const,
        metrics: [
          { label: t('Datasets', 'داتا', 'بيانات'), value: '11' },
          { label: t('A4 Cards', 'کارنامە', 'شهادات'), value: `${students.length}` },
          { label: t('Grades', 'پۆل', 'صفوف'), value: `${gradeKeys.length}` },
        ],
      },
    ];
  }, [
    students,
    reportCardOverrides,
    globalStats,
    behaviourReports,
    examTables,
    examVisibilityMode,
    archivedExams.length,
    examsHiddenFromPortals,
    liveBuses,
    effectiveBusRoutes,
    effectiveAllBusStops.length,
    assignedBusStudentIdSet,
    busAssignments,
    wsConnected,
    publishedTimetables,
    committees,
    hrApplications,
    attendanceSummaryData,
    officialSubjects.length,
    gradeKeys.length,
    language,
  ]);

  const gradeOperationsMatrix = useMemo(() => {
    const targetGrades =
      gradeFilter === 'ALL' ? gradeKeys : gradeKeys.filter((g) => g === gradeFilter);

    return targetGrades.map((grade) => {
      const gradeClasses = classSummaries.filter((c) => c.grade === grade);
      const gradeStudents = students.filter((s) => s.grade === grade);
      const gradeAttRows = attendanceSummaryData.classRows.filter((r) => r.grade === grade);

      const sectionsCount = (schoolStructure[grade] || []).length;
      const studentCount = gradeStudents.length;

      let totalSlots = 0;
      let filledSlots = 0;
      let scoreSum = 0;
      let scoreCount = 0;
      let passCount = 0;
      const g13 = isGrade13(grade);
      const outOf = g13 ? 25 : 20;
      const passMark = g13 ? 12.5 : 10.0;

      for (const cls of gradeClasses) {
        const currSubjects = Object.values(cls.subjects).filter((s) => s.inCurriculum);
        totalSlots += cls.studentCount * currSubjects.length;
        filledSlots += cls.totalGradedEntries;
      }

      for (const st of gradeStudents) {
        for (const sub of officialSubjects) {
          const sc = getStudentSubjectTermScore(st, sub.name, dailyRecords);
          if (typeof sc === 'number') {
            scoreSum += sc;
            scoreCount += 1;
            if (sc >= passMark) passCount += 1;
          }
        }
      }

      const entryPct = totalSlots > 0 ? Math.round((filledSlots / totalSlots) * 100) : 0;
      const avgScore = scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(1)) : null;
      const passRatePct = scoreCount > 0 ? Math.round((passCount / scoreCount) * 100) : null;

      let attP = 0;
      let attA = 0;
      let attL = 0;
      for (const r of gradeAttRows) {
        attP += r.totalP;
        attA += r.totalA;
        attL += r.totalL;
      }
      const attRec = attP + attA + attL;
      const attRatePct = attRec > 0 && attP > 0 ? Math.round(((attP + attL) / attRec) * 100) : null;

      const gradeStudentIds = new Set(gradeStudents.map((s) => s.id));
      const behaviourSavedCount = Object.values(behaviourReports).filter((b) =>
        gradeStudentIds.has(b.studentId)
      ).length;
      const busRidersCount = gradeStudents.filter(
        (s) => assignedBusStudentIdSet.has(s.id) && busAssignments[s.id] !== NO_BUS_ASSIGNMENT
      ).length;

      return {
        grade,
        sectionsCount,
        studentCount,
        outOf,
        entryPct,
        avgScore,
        passRatePct,
        attRatePct,
        attA,
        behaviourSavedCount,
        busRidersCount,
      };
    });
  }, [
    gradeFilter,
    gradeKeys,
    classSummaries,
    students,
    attendanceSummaryData.classRows,
    schoolStructure,
    officialSubjects,
    dailyRecords,
    behaviourReports,
    assignedBusStudentIdSet,
    busAssignments,
  ]);

  const handleExportSummaryCsv = () => {
    const subjHeaders = officialSubjects.map((s) => `${s.name} (%)`);
    const avgHeaders = officialSubjects.map((s) => `${s.name} Avg`);
    const passHeaders = officialSubjects.map((s) => `${s.name} Pass%`);
    const headers = [
      'Class',
      'Students',
      'Out Of',
      'Pass Mark',
      'Class Avg',
      'Overall Pass %',
      ...subjHeaders,
      ...avgHeaders,
      ...passHeaders,
    ];
    const csvRows = classSummaries.map((r) => [
      r.label,
      r.studentCount,
      r.outOf,
      r.passMark.toFixed(1),
      r.classAvg !== null ? r.classAvg.toFixed(1) : '',
      r.overallPassRate !== null ? `${r.overallPassRate}%` : '',
      ...officialSubjects.map((s) => {
        const st = r.subjects[s.name];
        return st?.inCurriculum ? `${st.entryPct}%` : '—';
      }),
      ...officialSubjects.map((s) => {
        const st = r.subjects[s.name];
        return st?.avg !== null && st?.avg !== undefined ? st.avg.toFixed(1) : '';
      }),
      ...officialSubjects.map((s) => {
        const st = r.subjects[s.name];
        return st?.passRate !== null && st?.passRate !== undefined
          ? `${st.passRate}%`
          : '';
      }),
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...csvRows.map((row) => row.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute(
      'download',
      `Dasinya_Admin_Full_Summary_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const entryBadgeClass = (pct: number, inCurriculum: boolean) => {
    if (!inCurriculum) return 'text-[#B8BEE0]';
    if (pct >= 100) return 'bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold';
    if (pct > 0) return 'bg-amber-100 text-amber-800 border border-amber-200 font-bold';
    return 'bg-rose-50 text-rose-700 border border-rose-200 font-semibold';
  };

  const passBadgeClass = (rate: number | null) => {
    if (rate === null) return 'text-[#B8BEE0]';
    if (rate >= 85) return 'bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold';
    if (rate >= 65) return 'bg-amber-100 text-amber-800 border border-amber-200 font-bold';
    return 'bg-rose-100 text-rose-800 border border-rose-200 font-bold';
  };

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-6">
      {/* Top Executive Admin Banner */}
      <div className="bg-gradient-to-r from-[#1A1D4E] via-[#006984] to-[#0087A5] text-white rounded-3xl p-5 sm:p-6 shadow-[0_10px_28px_rgba(0,135,165,0.28)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/25 shadow-xs shrink-0">
            <ShieldCheck className="w-7 h-7 text-white" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full font-bold text-white">
              {language === 'ku'
                ? 'پۆڕتاڵێ ئەدمین'
                : language === 'ar'
                ? 'بوابة الإدارة'
                : 'Executive Admin Portal'}
            </span>
            <h2 className="text-xl sm:text-2xl font-black mt-1">
              {language === 'ku'
                ? 'پوختەیا گشتی یا نمرە و قوتابخانێ'
                : language === 'ar'
                ? 'الملخص الشامل للدرجات والمدرسة'
                : 'School Marks & Academic Summary'}
            </h2>
            <p className="text-xs text-white/85">
              {language === 'ku'
                ? 'چاڤدێریا تۆمارکرنا نمرێن مامۆستایان، تێکڕایا پۆلان و ڕێژەیا سەرکەفتنێ'
                : language === 'ar'
                ? 'متابعة إدخال درجات المعلمين، متوسطات الصفوف، ونسب النجاح'
                : 'Live Entry Progress, Class Averages, Pass Rates & Master Directory • Dasinya Private School'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAdminTab('students')}
            className="px-3.5 py-2 bg-[#00A887] hover:bg-[#008E72] text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>
              {language === 'ku'
                ? 'پاسوۆردێن قوتابیان'
                : language === 'ar'
                ? 'كلمات مرور الطلاب'
                : 'Student Passwords'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleExportSummaryCsv}
            className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border border-white/25"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>
              {language === 'ku'
                ? 'پوختە (CSV)'
                : language === 'ar'
                ? 'تصدير الملخص'
                : 'Export Summary CSV'}
            </span>
          </button>
          <button
            type="button"
            onClick={onExportStudentsCsv}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {language === 'ku'
                ? 'لیستا قوتابیان (CSV)'
                : language === 'ar'
                ? 'تصدير الطلاب'
                : 'Export Roster CSV'}
            </span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="px-3.5 py-2 bg-red-500/85 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>
              {language === 'ku' ? 'دەرچوون' : language === 'ar' ? 'خروج' : 'Sign Out'}
            </span>
          </button>
        </div>
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        <div className="bg-white border border-[#E1E9FF] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C90C2] block mb-1">
            {language === 'ku' ? 'سەرجەمێ قوتابیان' : language === 'ar' ? 'إجمالي الطلاب' : 'Total Students'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#1A1D4E]">{students.length}</span>
          <span className="text-[11px] text-[#00A887] block mt-1 font-semibold">
            {language === 'ku' ? 'تۆمارێن فەرمی' : language === 'ar' ? 'سجل رسمي نشط' : 'Official Active Roster'}
          </span>
        </div>

        <div className="bg-white border border-[#E1E9FF] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C90C2] block mb-1">
            {language === 'ku' ? 'پۆل و بەش' : language === 'ar' ? 'الشعب الدراسية' : 'Active Sections'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#0087A5]">{globalStats.totalSections}</span>
          <span className="text-[11px] text-[#6B70A6] block mt-1">
            {language === 'ku' ? 'پۆلێن ١ تا ٩' : language === 'ar' ? 'الصفوف ١ إلى ٩' : 'Grades 1 through 9'}
          </span>
        </div>

        <div className="bg-white border border-[#E1E9FF] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C90C2] block mb-1">
            {language === 'ku' ? 'نمرێن تۆمارکری' : language === 'ar' ? 'الدرجات المدخلة' : 'Marks Recorded'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#1A1D4E]">
            {globalStats.totalMarksEntered}
          </span>
          <span className="text-[11px] text-[#0087A5] block mt-1 font-semibold">
            {globalStats.entryCompletionPct}%{' '}
            {language === 'ku' ? 'تەمامبوونا گشتی' : language === 'ar' ? 'اكتمال الإدخال' : 'overall entry'}
          </span>
        </div>

        <div className="bg-white border border-[#E1E9FF] rounded-2xl p-4 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C90C2] block mb-1">
            {language === 'ku' ? 'ڕێژەیا سەرکەفتنێ' : language === 'ar' ? 'نسبة النجاح' : 'Overall Pass Rate'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#00A887]">
            {globalStats.overallPassRate}%
          </span>
          <span className="text-[11px] text-[#6B70A6] block mt-1">
            {language === 'ku' ? 'نمرێن دەرچوونێ' : language === 'ar' ? 'من الدرجات المرصودة' : 'Of graded marks'}
          </span>
        </div>

        <div className="bg-white border border-[#E1E9FF] rounded-2xl p-4 shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8C90C2] block mb-1">
            {language === 'ku' ? 'مامۆستا' : language === 'ar' ? 'المعلمون' : 'Teachers'}
          </span>
          <span className="text-2xl sm:text-3xl font-black text-[#1A1D4E]">
            {TEACHER_ACCOUNTS.length}
          </span>
          <span className="text-[11px] text-[#6B70A6] block mt-1">
            {language === 'ku' ? 'هەژمارێن فەرمی' : language === 'ar' ? 'حسابات المعلمين' : 'Assigned Staff'}
          </span>
        </div>
      </div>

      {/* Admin Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E1E9FF] rounded-2xl p-2 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAdminTab('summary')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'summary'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>
              {language === 'ku'
                ? 'پوختەیا گشتی'
                : language === 'ar'
                ? 'الملخص الشامل'
                : 'Full Summary'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('students')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'students'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <Users className="w-4 h-4" />
              <span>
                {language === 'ku'
                  ? `قوتابی و پاسوۆرد (${students.length})`
                  : language === 'ar'
                  ? `الطلاب وكلمات المرور (${students.length})`
                  : `Students & Passwords (${students.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAdminTab('report_cards')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                adminTab === 'report_cards'
                  ? 'bg-[#0E7B9C] text-white shadow-xs'
                  : 'text-[#0E7B9C] bg-[#E9F5F8] hover:bg-[#D5ECF2]'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>
                {language === 'ku'
                  ? 'کارنامە (Report Cards)'
                  : language === 'ar'
                  ? 'الشهادات المدرسية'
                  : 'Report Cards (PDF)'}
              </span>
            </button>

          <button
            type="button"
            onClick={() => setAdminTab('teachers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'teachers'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>
              {language === 'ku'
                ? `مامۆستا (${TEACHER_ACCOUNTS.length})`
                : language === 'ar'
                ? `المعلمون (${TEACHER_ACCOUNTS.length})`
                : `Teachers (${TEACHER_ACCOUNTS.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('buses')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'buses'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <Bus className="w-4 h-4" />
            <span>
              {language === 'ku'
                ? `پاسێن قوتابخانێ (${BUS_DRIVER_ROUTES.length})`
                : language === 'ar'
                ? `حافلات المدرسة (${BUS_DRIVER_ROUTES.length})`
                : `Live Buses (${BUS_DRIVER_ROUTES.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('bus_control')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'bus_control'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <Bus className="w-4 h-4 text-[#FF7F2A]" />
            <span>
              {language === 'ku'
                ? 'کۆنترۆلا باسان'
                : language === 'ar'
                ? 'إدارة الحافلات'
                : 'Bus Control'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('class_control')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'class_control'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <Layers className="w-4 h-4 text-[#00A887]" />
            <span>
              {language === 'ku'
                ? 'کۆنترۆلا پۆلان'
                : language === 'ar'
                ? 'إدارة وترتيب الصفوف'
                : 'Class Control'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('exams')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'exams'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            {examsHiddenFromPortals ? (
              <Archive className="w-4 h-4 text-amber-500" />
            ) : (
              <ClipboardList className="w-4 h-4" />
            )}
            <span>
              {language === 'ku'
                ? 'ئەزموون و ئەرشیف'
                : language === 'ar'
                ? 'الامتحانات والأرشيف'
                : 'Exams & Archive'}
            </span>
            {archivedExams.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                  adminTab === 'exams'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {archivedExams.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('behaviour')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'behaviour'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <Heart className="w-4 h-4 text-[#FF7F2A]" />
            <span>
              {language === 'ku'
                ? 'راپۆرتا سلوکی (هەیڤانە)'
                : language === 'ar'
                ? 'تقرير السلوك الشهري'
                : 'Behaviour Reports'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('attendance')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'attendance'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <CalendarCheck2 className="w-4 h-4 text-[#00A887]" />
            <span>
              {language === 'ku'
                ? 'ئامادەبوون ٢٠٢٦-٢٠٢٧'
                : language === 'ar'
                ? 'الحضور والغياب ٢٠٢٦-٢٠٢٧'
                : 'Attendance Report'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('hr')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'hr'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <Briefcase className="w-4 h-4 text-[#FF7F2A]" />
            <span>
              {language === 'ku'
                ? 'HR و دامەزراندن'
                : language === 'ar'
                ? 'الموارد البشرية والتوظيف'
                : 'HR & Recruitment'}
            </span>
            {hrApplications.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                  adminTab === 'hr'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#EEF0FF] text-[#1A1D4E]'
                }`}
              >
                {hrApplications.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('timetable_gen')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'timetable_gen'
                ? 'bg-[#0087A5] text-white shadow-xs'
                : 'text-[#454A87] hover:bg-[#F5F6FF]'
            }`}
          >
            <CalendarDays className="w-4 h-4 text-[#00A887]" />
            <span>
              {language === 'ku'
                ? 'دروستکرنا خشتەیێ وانان'
                : language === 'ar'
                ? 'مولّد الجدول المدرسي'
                : 'Auto Timetable'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('committees')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'committees'
                ? 'bg-[#5B35A8] text-white shadow-xs'
                : 'text-[#5B35A8] bg-[#F3EEFF]/60 hover:bg-[#E7DDFD]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>
              {language === 'ku'
                ? `لژنەیێن قوتابخانێ (${committees.length})`
                : language === 'ar'
                ? `اللجان المدرسية (${committees.length})`
                : `Committees (${committees.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAdminTab('export')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              adminTab === 'export'
                ? 'bg-[#1A1D4E] text-white shadow-xs'
                : 'text-[#1A1D4E] bg-[#EEF0FF]/70 hover:bg-[#E1E9FF]'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-[#00A887]" />
            <span>
              {language === 'ku'
                ? 'دەرئێخستن (Excel / PDF)'
                : language === 'ar'
                ? 'مركز التصدير (Excel / PDF)'
                : 'Export Center (Excel / PDF)'}
            </span>
          </button>
        </div>

        {/* Grade Filter for Summary & Students */}
        {(adminTab === 'summary' || adminTab === 'students') && (
          <div className="flex flex-wrap items-center gap-2 px-2">
            <Filter className="w-3.5 h-3.5 text-[#0087A5]" />
            <select
              value={gradeFilter}
              onChange={(e) => {
                setGradeFilter(e.target.value);
                setSectionFilter('ALL');
              }}
              className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-1.5 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
            >
              <option value="ALL">
                {language === 'ku'
                  ? 'هەمی پۆل (١ - ٩)'
                  : language === 'ar'
                  ? 'جميع الصفوف (١ - ٩)'
                  : 'All Grades (1 - 9)'}
              </option>
              {gradeKeys.map((g) => (
                <option key={g} value={g}>
                  {formatGradeLabel(g, language)}
                </option>
              ))}
            </select>

            {adminTab === 'students' && gradeFilter !== 'ALL' && (
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-1.5 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
              >
                <option value="ALL">
                  {language === 'ku' ? 'هەمی بەش' : language === 'ar' ? 'جميع الشعب' : 'All Sections'}
                </option>
                {(schoolStructure[gradeFilter] || []).map((sec) => (
                  <option key={sec} value={sec}>
                    {formatClassLabel(sec, language)}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* ADMIN TAB 1: FULL SUMMARY (SCHOOL SECTIONS + MARKS)      */}
      {/* ======================================================== */}
      {adminTab === 'summary' && (() => {
        const filteredSectionCards =
          sectionCategoryFilter === 'all'
            ? schoolSectionSummaries
            : schoolSectionSummaries.filter((c) => c.category === sectionCategoryFilter);

        const statusToneClass = (tone: 'emerald' | 'amber' | 'sky' | 'indigo') => {
          if (tone === 'emerald') return 'text-[#008E72]';
          if (tone === 'amber') return 'text-amber-700';
          if (tone === 'sky') return 'text-[#0087A5]';
          return 'text-[#454A87]';
        };

        return (
          <div className="space-y-6">
            {/* SCHOOL-WIDE SECTIONS EXECUTIVE SUMMARY */}
            <section className="space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-[#1A1D4E]">
                    {language === 'ku'
                      ? 'پوختەیا گشتی یا هەمی بەشێن قوتابخانێ'
                      : language === 'ar'
                      ? 'الملخص التنفيذي لجميع أقسام المدرسة'
                      : 'School-Wide Sections Overview'}
                  </h3>
                  <p className="text-xs text-[#6B70A6] mt-0.5">
                    {language === 'ku'
                      ? 'داتا و ڕەوشا ڕاستەوخۆ یا هەر ١٤ بەشێن ئەکادیمی، کارگێڕی و هاتووچوونێ'
                      : language === 'ar'
                      ? 'المؤشرات المباشرة لجميع الأقسام الأكاديمية والإدارية والنقل والتوظيف'
                      : 'Live metrics and direct access across all 14 academic, operational, and administrative sections'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 bg-white border border-[#E1E9FF] rounded-xl p-1 shadow-xs self-start lg:self-auto">
                  {(
                    [
                      {
                        key: 'all',
                        en: `All (${schoolSectionSummaries.length})`,
                        ku: `هەمی (${schoolSectionSummaries.length})`,
                        ar: `الكل (${schoolSectionSummaries.length})`,
                      },
                      {
                        key: 'academics',
                        en: 'Academics',
                        ku: 'ئەکادیمی',
                        ar: 'الأكاديمي',
                      },
                      {
                        key: 'operations',
                        en: 'Operations & Fleet',
                        ku: 'کارگێڕی و پاس',
                        ar: 'العمليات والحافلات',
                      },
                      {
                        key: 'people',
                        en: 'Staff & HR',
                        ku: 'ستاف و HR',
                        ar: 'الكادر والموارد',
                      },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setSectionCategoryFilter(cat.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        sectionCategoryFilter === cat.key
                          ? 'bg-[#1A1D4E] text-white'
                          : 'text-[#454A87] hover:bg-[#F5F6FF]'
                      }`}
                    >
                      {language === 'ku' ? cat.ku : language === 'ar' ? cat.ar : cat.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredSectionCards.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white border border-[#E1E9FF] rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#0087A5]/45 transition-colors flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#F5F7FF] flex items-center justify-center shrink-0 mt-0.5">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-black text-[#1A1D4E] leading-snug truncate">
                            {item.title}
                          </h4>
                          <p className="text-[11px] text-[#6B70A6] mt-0.5 line-clamp-1">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="text-end shrink-0">
                        <div className="text-xl sm:text-2xl font-black font-mono tabular-nums text-[#1A1D4E] leading-none">
                          {item.primaryValue}
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C90C2] mt-1 whitespace-nowrap">
                          {item.primaryLabel}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 divide-x rtl:divide-x-reverse divide-[#EEF1FB] pt-3 border-t border-[#F0F3FC]">
                      {item.metrics.map((m) => (
                        <div key={m.label} className="px-2 first:ps-0 last:pe-0 min-w-0">
                          <div className="text-[10px] font-semibold text-[#8C90C2] truncate">
                            {m.label}
                          </div>
                          <div className="text-sm font-black font-mono tabular-nums text-[#1A1D4E] mt-0.5">
                            {m.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F0F3FC]">
                      <span
                        className={`text-[11px] font-bold truncate ${statusToneClass(
                          item.statusTone
                        )}`}
                      >
                        {item.statusText}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          if (item.scrollToMarks) {
                            const el = document.getElementById('admin-marks-tables');
                            el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          } else {
                            setAdminTab(item.tab);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0087A5] hover:text-[#006984] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>
                          {item.scrollToMarks
                            ? language === 'ku'
                              ? 'نمرە ببینە'
                              : language === 'ar'
                              ? 'عرض الجداول'
                              : 'View Tables'
                            : language === 'ku'
                            ? 'ڤەکرن'
                            : language === 'ar'
                            ? 'فتح القسم'
                            : 'Open Section'}
                        </span>
                        {isRtl ? (
                          <ChevronLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* GRADE-BY-GRADE CROSS-SECTION OPERATIONS MATRIX */}
            <section className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E1E9FF]">
                <div>
                  <h3 className="text-base font-black text-[#1A1D4E] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#0087A5]" />
                    <span>
                      {language === 'ku'
                        ? 'پوختەیا هەر پۆلەکێ ل گشت بەشێن قوتابخانێ'
                        : language === 'ar'
                        ? 'ملخص كل صف دراسي عبر أقسام المدرسة'
                        : 'Grade-by-Grade Operations Overview'}
                    </span>
                  </h3>
                  <p className="text-xs text-[#6B70A6] mt-0.5">
                    {language === 'ku'
                      ? 'بەراوردکرنا قوتابیان، نمران، ئامادەبوونێ، سلوکی و سواربوویێن پاسان بۆ هەر پۆلەکێ'
                      : language === 'ar'
                      ? 'مقارنة الطلاب والدرجات والحضور وتقارير السلوك وركاب الحافلات لكل صف'
                      : 'Unified snapshot of roster size, academic progress, attendance, behaviour reports, and bus riders per grade.'}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums font-bold text-[#6B70A6]">
                  {gradeOperationsMatrix.length}{' '}
                  {language === 'ku' ? 'پۆل' : language === 'ar' ? 'صفوف' : 'grades'}
                </span>
              </div>

              <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x">
                <table className="w-full min-w-[820px] text-xs border-collapse">
                  <thead className="bg-[#1A1D4E] text-white">
                    <tr>
                      <th className="py-2.5 px-3 font-bold text-start whitespace-nowrap">
                        {language === 'ku' ? 'پۆل' : language === 'ar' ? 'الصف' : 'Grade'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'بەش' : language === 'ar' ? 'الشعب' : 'Sections'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'قوتابی' : language === 'ar' ? 'الطلاب' : 'Students'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'تۆمارکرنا نمران' : language === 'ar' ? 'إدخال الدرجات' : 'Mark Entry %'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'تێکڕا' : language === 'ar' ? 'المعدل' : 'Avg Score'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'ڕێژەیا سەرکەفتنێ' : language === 'ar' ? 'نسبة النجاح' : 'Pass Rate %'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'ئامادەبوون' : language === 'ar' ? 'الحضور' : 'Attendance %'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'راپۆرتێن سلوکی' : language === 'ar' ? 'تقارير السلوك' : 'Behaviour Saved'}
                      </th>
                      <th className="py-2.5 px-3 font-bold text-center whitespace-nowrap">
                        {language === 'ku' ? 'پاس' : language === 'ar' ? 'الحافلات' : 'Bus Riders'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E9FF]">
                    {gradeOperationsMatrix.map((row) => (
                      <tr key={row.grade} className="hover:bg-[#F5F6FF]/70 transition-colors">
                        <td className="py-2.5 px-3 font-extrabold text-[#1A1D4E] whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setGradeFilter(row.grade);
                              setSectionFilter('ALL');
                              setAdminTab('students');
                            }}
                            className="hover:text-[#0087A5] underline decoration-[#0087A5]/30 cursor-pointer"
                          >
                            {formatGradeLabel(row.grade, language)}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#454A87]">
                          {row.sectionsCount}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-black text-[#1A1D4E]">
                          {row.studentCount}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#0087A5]">
                          {row.entryPct}%
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#1A1D4E]">
                          {row.avgScore !== null ? `${row.avgScore.toFixed(1)}/${row.outOf}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#00A887]">
                          {row.passRatePct !== null ? `${row.passRatePct}%` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#454A87]">
                          {row.attRatePct !== null ? `${row.attRatePct}%` : '—'}
                          {row.attA > 0 && (
                            <span className="text-[10px] text-rose-600 ms-1">
                              ({row.attA}A)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#454A87]">
                          {row.behaviourSavedCount}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-[#1A1D4E]">
                          {row.busRidersCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div id="admin-marks-tables" className="space-y-6">
          {/* TABLE 1: ENTRY PROGRESS (%) */}
          <section className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E1E9FF]">
              <div>
                <h3 className="text-base font-black text-[#1A1D4E] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0087A5]" />
                  <span>
                    {language === 'ku'
                      ? 'پێشکەفتنا تۆمارکرنێ (% قوتابیێن نمرە بۆ هاتیە دانان)'
                      : language === 'ar'
                      ? 'نسبة إنجاز إدخال الدرجات (% من الطلاب المرصودة درجاتهم)'
                      : '1. Entry Progress (% of students with a grade entered)'}
                  </span>
                </h3>
                <p className="text-xs text-[#6B70A6] mt-0.5">
                  {language === 'ku'
                    ? 'سۆر = نەهاتیە تۆمارکرن، زەر = بەشەک تۆمارکریە، کەسک = هەمی قوتابی تۆمارکرینە'
                    : language === 'ar'
                    ? 'الأحمر = لم يتم الإدخال بعد، الأصفر = جزئي، الأخضر = تم إدخال جميع الطلاب'
                    : 'Red = 0% entered yet, Amber = partially graded, Green = 100% of students graded.'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">0%</span>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">1–99%</span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">100%</span>
              </div>
            </div>

            <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x">
              <table className="w-full min-w-[920px] text-[11px] border-collapse">
                <thead className="bg-[#1A1D4E] text-white">
                  <tr>
                    <th className={`py-2.5 px-3 font-bold sticky ${isRtl ? 'right-0' : 'left-0'} bg-[#1A1D4E] z-10 text-start whitespace-nowrap`}>
                      Class
                    </th>
                    <th className="py-2.5 px-2.5 font-bold text-center whitespace-nowrap">Students</th>
                    {officialSubjects.map((sub) => (
                      <th key={sub.name} className="py-2.5 px-2 font-bold text-center whitespace-nowrap">
                        {getTranslatedSubject(sub.name, language)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E9FF]">
                  {filteredSummaries.map((row) => (
                    <tr key={`${row.grade}-${row.section}`} className="hover:bg-[#F5F6FF]/70 transition-colors">
                      <td
                        className={`py-2 px-3 font-extrabold text-[#1A1D4E] sticky ${
                          isRtl ? 'right-0' : 'left-0'
                        } bg-white border-e border-[#E1E9FF] whitespace-nowrap`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setGradeFilter(row.grade);
                            setSectionFilter(row.section);
                            setAdminTab('students');
                          }}
                          className="hover:text-[#0087A5] underline decoration-[#0087A5]/30 cursor-pointer"
                        >
                          {row.label}
                        </button>
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono font-bold text-[#454A87]">
                        {row.studentCount}
                      </td>
                      {officialSubjects.map((sub) => {
                        const st = row.subjects[sub.name];
                        return (
                          <td key={sub.name} className="py-1.5 px-1.5 text-center">
                            {st.inCurriculum ? (
                              <span
                                className={`inline-block min-w-[42px] px-1.5 py-0.5 rounded-md font-mono text-[11px] ${entryBadgeClass(
                                  st.entryPct,
                                  st.inCurriculum
                                )}`}
                                title={`${st.gradedCount}/${row.studentCount} graded`}
                              >
                                {st.entryPct}%
                              </span>
                            ) : (
                              <span className="text-[#C8CEEA] font-mono">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* TABLE 2: CLASS AVERAGE PER SUBJECT */}
          <section className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
            <div className="pb-3 border-b border-[#E1E9FF]">
              <h3 className="text-base font-black text-[#1A1D4E] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#0087A5]" />
                <span>
                  {language === 'ku'
                    ? 'تێکڕایا پۆلێ بۆ هەر بابەتەکێ'
                    : language === 'ar'
                    ? 'متوسط الصف لكل مادة دراسية'
                    : '2. Class Average per Subject'}
                </span>
              </h3>
              <p className="text-xs text-[#6B70A6] mt-0.5">
                {language === 'ku'
                  ? 'نمرێن گشتی بۆ پۆلێن ١-٣ ژ ٢٥ (دەرچوون ١٢.٥) و بۆ پۆلێن ٤-٩ ژ ٢٠ (دەرچوون ١٠.٠)'
                  : language === 'ar'
                  ? 'الدرجات للصفوف ١-٣ من ٢٥ (النجاح ١٢.٥) وللصفوف ٤-٩ من ٢٠ (النجاح ١٠.٠)'
                  : 'Calculated over recorded marks only. Out of 25 (Pass 12.5) for Grades 1–3; Out of 20 (Pass 10.0) for Grades 4–9.'}
              </p>
            </div>

            <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x">
              <table className="w-full min-w-[980px] text-[11px] border-collapse">
                <thead className="bg-[#0087A5] text-white">
                  <tr>
                    <th className={`py-2.5 px-3 font-bold sticky ${isRtl ? 'right-0' : 'left-0'} bg-[#0087A5] z-10 text-start whitespace-nowrap`}>
                      Class
                    </th>
                    <th className="py-2.5 px-2.5 font-bold text-center whitespace-nowrap bg-[#006F89]">
                      Class Avg
                    </th>
                    {officialSubjects.map((sub) => (
                      <th key={sub.name} className="py-2.5 px-2 font-bold text-center whitespace-nowrap">
                        {getTranslatedSubject(sub.name, language)}
                      </th>
                    ))}
                    <th className="py-2.5 px-2.5 font-bold text-center whitespace-nowrap bg-[#1A1D4E]">Out of</th>
                    <th className="py-2.5 px-2.5 font-bold text-center whitespace-nowrap bg-[#1A1D4E]">Pass Mark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E9FF]">
                  {filteredSummaries.map((row) => (
                    <tr key={`${row.grade}-${row.section}`} className="hover:bg-[#F5F6FF]/70 transition-colors">
                      <td
                        className={`py-2 px-3 font-extrabold text-[#1A1D4E] sticky ${
                          isRtl ? 'right-0' : 'left-0'
                        } bg-white border-e border-[#E1E9FF] whitespace-nowrap`}
                      >
                        {row.label}
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono font-black text-[#0087A5] bg-[#E1F3F7]/40">
                        {row.classAvg !== null ? row.classAvg.toFixed(1) : '—'}
                      </td>
                      {officialSubjects.map((sub) => {
                        const st = row.subjects[sub.name];
                        return (
                          <td key={sub.name} className="py-2 px-2 text-center font-mono">
                            {st.avg !== null ? (
                              <span
                                className={`font-bold ${
                                  st.avg >= row.passMark ? 'text-[#1A1D4E]' : 'text-rose-600'
                                }`}
                              >
                                {st.avg.toFixed(1)}
                              </span>
                            ) : (
                              <span className="text-[#D4D8EE]">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2 px-2.5 text-center font-mono font-bold text-[#454A87] bg-[#F5F6FF]">
                        {row.outOf}
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono font-bold text-[#454A87] bg-[#F5F6FF]">
                        {row.passMark.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* TABLE 3: PASS RATE PER SUBJECT (%) */}
          <section className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
            <div className="pb-3 border-b border-[#E1E9FF]">
              <h3 className="text-base font-black text-[#1A1D4E] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#00A887]" />
                <span>
                  {language === 'ku'
                    ? 'ڕێژەیا دەرچوونێ بۆ هەر بابەتەکێ (% قوتابیێن دەرچووی)'
                    : language === 'ar'
                    ? 'نسبة النجاح لكل مادة (% من الطلاب الحاصلين على درجة النجاح فأكثر)'
                    : '3. Pass Rate per Subject (% of graded students at or above the pass mark)'}
                </span>
              </h3>
              <p className="text-xs text-[#6B70A6] mt-0.5">
                {language === 'ku'
                  ? 'ڕێژەیا سەرکەفتنێ = قوتابیێن دەرچووی ÷ قوتابیێن نمرە بۆ هاتیە دانان'
                  : language === 'ar'
                  ? 'نسبة النجاح = عدد الناجحين ÷ عدد الطلاب الذين تم رصد درجاتهم فقط'
                  : 'Pass rate = graded students scoring at or above the pass mark / students who have a grade.'}
              </p>
            </div>

            <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x">
              <table className="w-full min-w-[960px] text-[11px] border-collapse">
                <thead className="bg-[#007C64] text-white">
                  <tr>
                    <th className={`py-2.5 px-3 font-bold sticky ${isRtl ? 'right-0' : 'left-0'} bg-[#007C64] z-10 text-start whitespace-nowrap`}>
                      Class
                    </th>
                    <th className="py-2.5 px-2.5 font-bold text-center whitespace-nowrap bg-[#00624F]">
                      All Subjects
                    </th>
                    {officialSubjects.map((sub) => (
                      <th key={sub.name} className="py-2.5 px-2 font-bold text-center whitespace-nowrap">
                        {getTranslatedSubject(sub.name, language)}
                      </th>
                    ))}
                    <th className="py-2.5 px-2.5 font-bold text-center whitespace-nowrap bg-[#1A1D4E]">Pass Mark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1E9FF]">
                  {filteredSummaries.map((row) => (
                    <tr key={`${row.grade}-${row.section}`} className="hover:bg-[#F5F6FF]/70 transition-colors">
                      <td
                        className={`py-2 px-3 font-extrabold text-[#1A1D4E] sticky ${
                          isRtl ? 'right-0' : 'left-0'
                        } bg-white border-e border-[#E1E9FF] whitespace-nowrap`}
                      >
                        {row.label}
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono bg-[#E6F7F4]/40">
                        {row.overallPassRate !== null ? (
                          <span
                            className={`inline-block min-w-[44px] px-1.5 py-0.5 rounded-md ${passBadgeClass(
                              row.overallPassRate
                            )}`}
                          >
                            {row.overallPassRate}%
                          </span>
                        ) : (
                          <span className="text-[#D4D8EE]">—</span>
                        )}
                      </td>
                      {officialSubjects.map((sub) => {
                        const st = row.subjects[sub.name];
                        return (
                          <td key={sub.name} className="py-1.5 px-1.5 text-center font-mono">
                            {st.passRate !== null ? (
                              <span
                                className={`inline-block min-w-[42px] px-1.5 py-0.5 rounded-md ${passBadgeClass(
                                  st.passRate
                                )}`}
                              >
                                {st.passRate}%
                              </span>
                            ) : (
                              <span className="text-[#D4D8EE]">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2 px-2.5 text-center font-mono font-bold text-[#454A87] bg-[#F5F6FF]">
                        {row.passMark.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* ADMIN TAB 2: MASTER STUDENT REGISTRY & AUDIT             */}
      {/* ======================================================== */}
      {adminTab === 'students' && (
        <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E1E9FF] gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1A1D4E]">
                Master Student Registry ({filteredStudents.length} / {students.length} Records)
              </h3>
              <p className="text-xs text-[#6B70A6]">
                Inspect student credentials, recorded marks count, and open full Daily Record marksheet
              </p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C90C2] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, ID, roll or password..."
                className="pl-9 pr-3 py-1.5 bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl text-xs w-64 text-[#1A1D4E] placeholder:text-[#A9ABD2] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
              />
            </div>
          </div>

          <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x max-h-[580px]">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-[#F5F6FF] border-b border-[#E1E9FF] font-bold text-[#1A1D4E] sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Student Name</th>
                  <th className="py-3 px-3">Grade & Section</th>
                  <th className="py-3 px-3">ID</th>
                  <th className="py-3 px-3">Roll No</th>
                  <th className="py-3 px-3">Recorded Marks</th>
                  <th className="py-3 px-3">Student / Parent Password</th>
                  <th className="py-3 px-3 text-center">Marksheet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E9FF]">
                {filteredStudents.map((s, idx) => {
                  const curr = gradeCurriculum[s.grade] || officialSubjects;
                  const gradedCount = curr.filter(
                    (c) => getStudentSubjectTermScore(s, c.name, dailyRecords) !== null
                  ).length;
                  const primaryKey = `${s.id}-primary`;

                  return (
                    <tr key={s.id} className="hover:bg-[#F5F6FF]/50 transition-colors">
                      <td className="py-2.5 px-3 font-mono text-[#8C90C2]">{s.serial || idx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-[#1A1D4E]">{s.name}</td>
                      <td className="py-2.5 px-3 font-semibold text-[#454A87]">
                        {formatGradeLabel(s.grade, language)} • {formatClassLabel(s.section, language)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#6B70A6]">{s.id}</td>
                      <td className="py-2.5 px-3 font-mono text-[#6B70A6]">{s.rollNumber}</td>
                      <td className="py-2.5 px-3 font-mono">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            gradedCount === curr.length
                              ? 'bg-emerald-100 text-emerald-800'
                              : gradedCount > 0
                              ? 'bg-[#E1F3F7] text-[#0087A5]'
                              : 'bg-[#F5F6FF] text-[#8C90C2]'
                          }`}
                        >
                          {gradedCount} / {curr.length}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {s.guardianPassword ? (
                            <button
                              type="button"
                              onClick={() => handleCopyPassword(s.guardianPassword!, primaryKey)}
                              title="Click to copy student password"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E1F3F7] hover:bg-[#C8E5EC] text-[#006F89] font-bold text-xs cursor-pointer transition-colors"
                            >
                              <span>{s.guardianPassword}</span>
                              {copiedPwdKey === primaryKey ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 opacity-70" />
                              )}
                            </button>
                          ) : (
                            <span className="text-[#8C90C2]">—</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectModalStudent(s)}
                            className="px-2.5 py-1 bg-[#0087A5] text-white rounded-lg text-[11px] font-bold cursor-pointer hover:bg-[#00738D] transition-colors shadow-xs"
                          >
                            View Marksheet
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              exportReportCardsPdf({
                                students: [s],
                                dailyRecords,
                                gradeCurriculum,
                                overridesByStudent: reportCardOverrides,
                                schoolLogoUrl,
                              })
                            }
                            title="Download Official Report Card PDF"
                            className="px-2 py-1 bg-[#E9F5F8] hover:bg-[#D2ECF3] text-[#0E7B9C] border border-[#B5DDE8] rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ADMIN TAB 2B: OFFICIAL REPORT CARDS STUDIO               */}
      {/* ======================================================== */}
      {adminTab === 'report_cards' && (
        <AdminReportCardsView
          students={students}
          dailyRecords={dailyRecords}
          schoolStructure={schoolStructure}
          gradeCurriculum={gradeCurriculum}
          reportCardOverrides={reportCardOverrides}
          onUpdateReportCardOverride={onUpdateReportCardOverride}
          schoolLogoUrl={schoolLogoUrl}
          language={language}
        />
      )}

      {/* ======================================================== */}
      {/* ADMIN TAB 3: TEACHERS DIRECTORY (29 AUTHENTIC TEACHERS)  */}
      {/* ======================================================== */}
      {adminTab === 'teachers' && (
        <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E1E9FF] gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1A1D4E]">
                Official Teachers &amp; Class Mentors Directory ({filteredTeachers.length} / {TEACHER_ACCOUNTS.length})
              </h3>
              <p className="text-xs text-[#6B70A6]">
                Official teacher credentials (Email + Phone Password), {CLASS_MENTORS.length} designated Class Mentors (Behaviour Entry), and subject progress
              </p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8C90C2] absolute left-3 top-2.5" />
              <input
                type="text"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Search teacher, mentor, class (1A)..."
                className="pl-9 pr-3 py-1.5 bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl text-xs w-64 text-[#1A1D4E] placeholder:text-[#A9ABD2] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
              />
            </div>
          </div>

          <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x max-h-[580px]">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="bg-[#F5F6FF] border-b border-[#E1E9FF] font-bold text-[#1A1D4E] sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-3">ID</th>
                  <th className="py-3 px-3">Teacher Name</th>
                  <th className="py-3 px-3">Class Mentor</th>
                  <th className="py-3 px-3">Subject(s)</th>
                  <th className="py-3 px-3">Login Email</th>
                  <th className="py-3 px-3">Phone (Password)</th>
                  <th className="py-3 px-3">Assigned Classes &amp; Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E9FF]">
                {filteredTeachers.map((teacher) => {
                  const mentorAssign = getMentorAssignmentForTeacher(teacher.id);
                  return (
                  <tr key={teacher.id} className="hover:bg-[#F5F6FF]/50 transition-colors align-top">
                    <td className="py-2.5 px-3 font-mono font-bold text-[#8C90C2]">{teacher.id}</td>
                    <td className="py-2.5 px-3 font-bold text-[#1A1D4E] whitespace-nowrap">{teacher.name}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {mentorAssign ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F3EEFF] border border-[#BB8FFF]/50 text-[#5B35A8] text-[10px] font-black">
                          <Heart className="w-3 h-3" />
                          <span>
                            {mentorAssign.classCode} ({mentorAssign.mentorShortName})
                          </span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-[#8C90C2]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-[#0087A5] whitespace-nowrap">
                      {teacher.subjectLabel}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[#454A87]">{teacher.email}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#1A1D4E] whitespace-nowrap">
                      {teacher.phone}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        {teacher.assignedClasses.map((ac) => {
                          const rowSummary = classSummaries.find(
                            (r) => r.grade === ac.grade && r.section === ac.section
                          );
                          const pcts = ac.subjects.map(
                            (sub) => rowSummary?.subjects[sub]?.entryPct ?? 0
                          );
                          const avgPct =
                            pcts.length > 0
                              ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length)
                              : 0;
                          const shortLabel = `${ac.grade.replace(/\D/g, '')}${ac.section.replace(
                            'Class ',
                            ''
                          )}`;
                          return (
                            <span
                              key={`${ac.grade}-${ac.section}`}
                              className={`px-2 py-0.5 rounded-md font-mono text-[10px] ${entryBadgeClass(
                                avgPct,
                                true
                              )}`}
                              title={`${ac.grade} ${ac.section} (${ac.subjects.join(', ')}): ${avgPct}% graded`}
                            >
                              {shortLabel} ({avgPct}%)
                            </span>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ADMIN TAB 4: LIVE SCHOOL BUS FLEET & DRIVER ACCESS       */}
      {/* ======================================================== */}
      {adminTab === 'buses' && (() => {
        const selectedDriver: BusDriverRoute | null =
          selectedDriverId === 'ALL'
            ? null
            : effectiveBusRoutes.find((d) => d.id === selectedDriverId) || null;

        const bus1Live = liveBuses[DEFAULT_SUPABASE_BUS_ID];
        const fleetMarkers = effectiveBusRoutes.map((driver) => ({
          driver,
          state: liveBuses[driver.id],
        })).filter(
          (item): item is { driver: BusDriverRoute; state: LiveBusState } =>
            Boolean(item.state && typeof item.state.lat === 'number' && typeof item.state.lng === 'number')
        );

        if (
          bus1Live &&
          typeof bus1Live.lat === 'number' &&
          typeof bus1Live.lng === 'number'
        ) {
          fleetMarkers.push({
            driver: {
              id: DEFAULT_SUPABASE_BUS_ID,
              code: 'BUS-1',
              pin: '',
              name: effectiveBusRoutes[0]?.name || 'Bus 1 Live GPS',
              nameEn: 'Bus 1 (Supabase Live GPS)',
              routeLabel: 'Live Supabase Realtime Tracker',
              routeLabelArKu: 'التتبع المباشر عبر Supabase',
              stops: effectiveBusRoutes[0]?.stops || [],
            },
            state: bus1Live,
          });
        }

        const activeBusCount =
          effectiveBusRoutes.filter((d) => liveBuses[d.id]?.active).length +
          (bus1Live?.active ? 1 : 0);

        const selectedBusState = selectedDriver
          ? liveBuses[selectedDriver.id]?.lat !== null &&
            typeof liveBuses[selectedDriver.id]?.lat === 'number'
            ? liveBuses[selectedDriver.id]
            : selectedDriver.id === 'drv-sardar-omar'
            ? bus1Live || liveBuses[selectedDriver.id]
            : liveBuses[selectedDriver.id]
          : null;

        return (
          <div className="space-y-6">
            <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E1E9FF] gap-3">
                <div>
                  <h3 className="text-base font-black text-[#1A1D4E] flex items-center gap-2">
                    <Radio className={`w-4 h-4 ${activeBusCount > 0 ? 'text-emerald-600 animate-pulse' : 'text-[#0087A5]'}`} />
                    <span>
                      {language === 'ku'
                        ? 'چاڤدێریا زیندوو یا پاسێن قوتابخانێ'
                        : language === 'ar'
                        ? 'مراقبة حافلات المدرسة المباشرة'
                        : 'Live School Bus Fleet Monitor'}
                    </span>
                  </h3>
                  <p className="text-xs text-[#6B70A6]">
                    {activeBusCount} / {effectiveBusRoutes.length} active buses • {wsConnected ? 'Real-Time Feed Connected' : 'Connecting...'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdminTab('bus_control')}
                    className="px-3 py-1.5 rounded-xl bg-[#FFF2E8] border border-[#FFD6B8] hover:bg-[#FFE6D3] text-[#C85300] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bus className="w-3.5 h-3.5" />
                    <span>Arrange Students (Bus Control)</span>
                  </button>
                  <MapPin className="w-3.5 h-3.5 text-[#0087A5]" />
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-1.5 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
                  >
                    <option value="ALL">All Buses &amp; Student Pins ({effectiveAllBusStops.length} stops)</option>
                    {effectiveBusRoutes.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.name} ({d.stops.length} stops)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <LiveBusMap
                stops={selectedDriver ? selectedDriver.stops : effectiveAllBusStops}
                busState={selectedBusState}
                driverName={selectedDriver?.name}
                driverCode={selectedDriver?.code}
                fleetBuses={selectedDriver ? undefined : fleetMarkers}
                drawRouteLine={Boolean(selectedDriver)}
                focusKey={`admin-${selectedDriverId}`}
                heightClass="h-[420px] sm:h-[480px]"
              />
            </div>

            {/* Drivers Directory & Live Boarding Summary Table */}
            <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
              <div className="pb-3 border-b border-[#E1E9FF]">
                <h3 className="text-base font-bold text-[#1A1D4E]">
                  School Bus Drivers & Portal Credentials ({effectiveBusRoutes.length} Routes)
                </h3>
                <p className="text-xs text-[#6B70A6]">
                  Drivers sign in via Driver Portal using their Bus Code (e.g. BUS-01) or Name + Driver PIN
                </p>
              </div>

              <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="bg-[#F5F6FF] border-b border-[#E1E9FF] font-bold text-[#1A1D4E]">
                    <tr>
                      <th className="py-3 px-3">Bus Code</th>
                      <th className="py-3 px-3">Driver Name</th>
                      <th className="py-3 px-3">PIN</th>
                      <th className="py-3 px-3 text-center">Stops</th>
                      <th className="py-3 px-3 text-center">Live Status</th>
                      <th className="py-3 px-3 text-center">Boarded</th>
                      <th className="py-3 px-3 text-center">Dropped</th>
                      <th className="py-3 px-3 text-center">Inspect Route</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1E9FF]">
                    {effectiveBusRoutes.map((drv) => {
                      const st = liveBuses[drv.id];
                      const statuses = st?.studentStatuses || {};
                      const boardedCount = Object.values(statuses).filter((v) => v === 'boarded').length;
                      const droppedCount = Object.values(statuses).filter((v) => v === 'dropped_off').length;

                      return (
                        <tr key={drv.id} className="hover:bg-[#F5F6FF]/50 transition-colors">
                          <td className="py-2.5 px-3 font-mono font-extrabold text-[#0087A5]">{drv.code}</td>
                          <td className="py-2.5 px-3 font-bold text-[#1A1D4E]">
                            {drv.name} <span className="text-[#6B70A6] font-normal">({drv.nameEn})</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-[#1A1D4E]">{drv.pin}</td>
                          <td className="py-2.5 px-3 text-center font-mono">{drv.stops.length}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                st?.active
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                  : 'bg-[#F5F6FF] text-[#6B70A6] border border-[#E1E9FF]'
                              }`}
                            >
                              {st?.active ? `LIVE (${st.direction === 'dropoff' ? 'Drop-off' : 'Pickup'})` : 'Standby'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-700">{boardedCount}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-[#0087A5]">{droppedCount}</td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedDriverId(drv.id)}
                              className="px-3 py-1 bg-[#0087A5] hover:bg-[#00738D] text-white rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              View Map
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
       })()}

      {/* ======================================================== */}
      {/* ADMIN TAB 4B: BUS CONTROL (BUS-BY-BUS ARRANGEMENT)       */}
      {/* ======================================================== */}
      {adminTab === 'bus_control' && (
        <BusControlPanel
          students={students}
          busAssignments={busAssignments}
          gradeKeys={gradeKeys}
          language={language}
          onSelectModalStudent={onSelectModalStudent}
          onChangeStudentBus={onChangeStudentBus}
          onBulkChangeStudentBus={onBulkChangeStudentBus}
          onResetBusAssignments={onResetBusAssignments}
        />
      )}

      {/* ======================================================== */}
      {/* ADMIN TAB 5: CLASS CONTROL SECTION                       */}
      {/* ======================================================== */}
      {adminTab === 'class_control' && (
        <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#E1E9FF] gap-3">
            <div>
              <h3 className="text-base font-black text-[#1A1D4E] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#00A887]" />
                <span>
                  {language === 'ku'
                    ? 'کۆنترۆلا پۆلان و ڕیزبەندی قوتابیان'
                    : language === 'ar'
                    ? 'إدارة وترتيب صفوف الطلاب'
                    : 'Class Control & Student Section Assignment'}
                </span>
              </h3>
              <p className="text-xs text-[#6B70A6] mt-0.5">
                {language === 'ku'
                  ? 'دەتوانى بە ئاسانی پۆل یان بەشی هەر قوتابیەک بگۆڕیت (پۆلی ١ تا ٩ - بەشەکانی A, B, C)'
                  : language === 'ar'
                  ? 'يمكنك بسهولة تغيير صف أو شعبة أي طالب (الصفوف 1-9، الشعب A, B, C)'
                  : 'Easily change any student\'s grade or section (Grades 1–9, Sections A, B, C) with instant auto-sync.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#8C90C2]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student name or ID..."
                className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-1.5 text-xs w-56 text-[#1A1D4E] placeholder:text-[#A9ABD2] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
              />
            </div>
          </div>

          <div className="border border-[#E1E9FF] rounded-2xl overflow-x-auto touch-pan-x max-h-[600px]">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-[#1A1D4E] text-white sticky top-0 z-10">
                <tr>
                  <th className="py-3 px-3">#</th>
                  <th className="py-3 px-3">Student Name</th>
                  <th className="py-3 px-3">Student ID</th>
                  <th className="py-3 px-3">Roll No</th>
                  <th className="py-3 px-3">Current Grade</th>
                  <th className="py-3 px-3">Current Section</th>
                  <th className="py-3 px-3 text-center">Change Class (A-B-C)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E9FF]">
                {filteredStudents.map((student, index) => (
                  <tr key={student.id} className="hover:bg-[#F5F6FF]/70 transition-colors">
                    <td className="py-2.5 px-3 font-mono text-[#8C90C2]">{index + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-[#1A1D4E] whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectModalStudent(student)}
                        className="hover:text-[#0087A5] underline decoration-[#0087A5]/30 cursor-pointer text-start"
                      >
                        {student.name}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[#0087A5]">{student.id}</td>
                    <td className="py-2.5 px-3 font-mono text-[#454A87]">{student.rollNumber}</td>
                    <td className="py-2.5 px-3 font-bold text-[#1A1D4E]">
                      <select
                        value={student.grade}
                        onChange={(e) => onUpdateStudentClass(student.id, e.target.value, student.section)}
                        className="bg-white border border-[#0087A5] rounded-xl px-2.5 py-1 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5] cursor-pointer shadow-2xs"
                      >
                        {gradeKeys.map((g) => (
                          <option key={g} value={g}>
                            {formatGradeLabel(g, language)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#1A1D4E]">
                      <select
                        value={student.section}
                        onChange={(e) => onUpdateStudentClass(student.id, student.grade, e.target.value)}
                        className="bg-white border border-[#00A887] rounded-xl px-2.5 py-1 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#00A887] cursor-pointer shadow-2xs"
                      >
                        {(schoolStructure[student.grade] || ['Class A', 'Class B', 'Class C']).map((sec) => (
                          <option key={sec} value={sec}>
                            {formatClassLabel(sec, language)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Active</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ADMIN TAB 6: VISUAL EXAM SYSTEM & COMPLETED EXAM ARCHIVE */}
      {/* ======================================================== */}
      {adminTab === 'exams' && (() => {
        const archivedSystemTables = examTables.filter((t) =>
          isExamTableHiddenFromPortals(t, examVisibilityMode)
        );
        const activeSystemTables = examTables.filter(
          (t) => !isExamTableHiddenFromPortals(t, examVisibilityMode)
        );
        const bounds = getExamDateBounds(examRows);
        return (
          <div className="space-y-6">
            {/* Lifecycle & Portal Visibility Banner */}
            <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-xs ${
                      examsHiddenFromPortals
                        ? 'bg-gradient-to-br from-amber-500 to-rose-600'
                        : 'bg-gradient-to-br from-[#00A887] to-[#0087A5]'
                    }`}
                  >
                    {examsHiddenFromPortals ? (
                      <EyeOff className="w-6 h-6" />
                    ) : (
                      <Eye className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-[#1A1D4E]">
                        {examsHiddenFromPortals
                          ? 'All Exams Archived — Hidden from Parents, Students & Teachers'
                          : `${activeSystemTables.length} Active Exam Table(s) Published • ${archivedSystemTables.length} Archived in Admin`}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                          examsHiddenFromPortals
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {examsHiddenFromPortals ? 'Archived in Admin Only' : 'Published'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B70A6] mt-1">
                      Completed exam tables automatically hide from Teachers, Parents &amp; Students and remain archived in Admin ({bounds.startDate || '—'} → {bounds.endDate || '—'}).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl p-1">
                    {(
                      [
                        { key: 'auto', label: 'Auto (Hide When Done)' },
                        { key: 'archived', label: 'Hide All' },
                        { key: 'active', label: 'Show All' },
                      ] as Array<{ key: ExamScheduleVisibilityMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => onChangeExamVisibilityMode(opt.key)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                          examVisibilityMode === opt.key
                            ? 'bg-[#1A1D4E] text-white shadow-xs'
                            : 'text-[#454A87] hover:bg-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onArchiveCurrentExams}
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Snapshot Archive</span>
                  </button>

                  <button
                    type="button"
                    onClick={onResetExamSystem}
                    className="px-3 py-2 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] text-[#1A1D4E] border border-[#D8E1FF] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    title="Reset Exam System to default official schedules"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Official</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Primary Visual Academic Year Exam System (Admin Edit + Bulk + AI Import) */}
            <ExamSystemWorkspace
              tables={examTables}
              isAdmin={true}
              language={language}
              isRtl={isRtl}
              schoolLogoUrl={schoolLogoUrl}
              examVisibilityMode={examVisibilityMode}
              viewerRole="admin"
              onSaveTables={onSaveExamTables}
            />

            {/* Admin Archived Exam Tables & Legacy Snapshots Vault */}
            <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,135,165,0.05)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E1E9FF]">
                <div className="flex items-center gap-2.5">
                  <Archive className="w-5 h-5 text-amber-600" />
                  <div>
                    <h4 className="text-sm sm:text-base font-black text-[#1A1D4E]">
                      Archived Exam Tables &amp; Snapshots ({archivedSystemTables.length + archivedExams.length})
                    </h4>
                    <p className="text-[11px] text-[#6B70A6]">
                      Completed exam timetables hidden from Parents, Students &amp; Teachers and preserved strictly in Admin.
                    </p>
                  </div>
                </div>
              </div>

              {archivedSystemTables.length > 0 && (
                <div className="space-y-2.5">
                  {archivedSystemTables.map((tbl) => (
                    <div
                      key={tbl.id}
                      className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-sm font-black text-[#1A1D4E]">
                            {tbl.title}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold border border-amber-200">
                            {tbl.status === 'archived' ? 'Archived by Admin' : 'Auto-Archived (Completed)'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white text-[#0087A5] text-[10px] font-mono font-bold border border-[#C8E5EC]">
                            {tbl.entries.length} Entries • /{tbl.defaultOutOf}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#6B70A6] font-mono mt-0.5">
                          {tbl.monthKey} • {tbl.semesterCourseLabel} • {tbl.startDate} → {tbl.endDate}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveExamTables(
                            examTables.map((x) =>
                              x.id === tbl.id ? { ...x, status: 'active' } : x
                            )
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#EEF0FF] border border-[#D8E1FF] text-[#1A1D4E] text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restore to Portals</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {archivedExams.length > 0 && (
                <div className="space-y-3 pt-2">
                  {archivedExams.map((entry) => {
                    const isExpanded = expandedArchiveId === entry.id;
                    return (
                      <div
                        key={entry.id}
                        className="border border-[#E1E9FF] rounded-2xl overflow-hidden bg-[#F8FAFF]"
                      >
                        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-black text-[#1A1D4E]">
                                {entry.titleEn}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold border border-amber-200">
                                {entry.archivedReason === 'auto_completed'
                                  ? 'Auto-Archived (Completed)'
                                  : 'Archived by Admin'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#EEF0FF] text-[#1A1D4E] text-[10px] font-mono font-bold">
                                {entry.rows.length} Exam Days
                              </span>
                            </div>
                            <div className="text-[11px] text-[#6B70A6] font-mono">
                              Exam Period: {entry.startDate} → {entry.endDate} • Academic Year {entry.academicYear} • Archived {entry.archivedAt.slice(0, 10)}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedArchiveId(isExpanded ? null : entry.id)
                              }
                              className="px-3 py-1.5 rounded-xl bg-[#0087A5] hover:bg-[#00738D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isExpanded ? 'Hide Table' : 'View Archived Table'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onRestoreArchivedExam(entry.id)}
                              className="px-3 py-1.5 rounded-xl bg-[#EEF0FF] hover:bg-[#D8E1FF] text-[#1A1D4E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Restore &amp; Show</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteArchivedExam(entry.id)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                              title="Remove from archive"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="p-4 border-t border-[#E1E9FF] bg-[#F8FAFF]">
                            <ExamsScheduleView
                              language={language}
                              isRtl={isRtl}
                              schoolLogoUrl={schoolLogoUrl}
                              rows={entry.rows}
                              isAdmin={false}
                              elementId={`printable-archived-exam-${entry.id}`}
                              customTitleEn={`${entry.titleEn} (Archived)`}
                              archiveSubtitle={`Completed Exam Period: ${entry.startDate} to ${entry.endDate} • Archived in Admin Panel`}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {archivedSystemTables.length === 0 && archivedExams.length === 0 && (
                <div className="p-6 text-center text-xs text-[#6B70A6] bg-[#F8FAFF] border border-[#E1E9FF] rounded-2xl">
                  No exam tables are currently archived. Completed schedules move here automatically after their end date passes.
                </div>
              )}
            </div>

            {/* Legacy Official Matrix Editor kept accessible as secondary tool if needed */}
            <details className="bg-white border border-[#E1E9FF] rounded-3xl p-4 sm:p-5">
              <summary className="text-xs font-black text-[#454A87] cursor-pointer select-none">
                Legacy Quick Matrix Editor ({examRows.length} Days Export View)
              </summary>
              <div className="pt-4">
                <ExamsScheduleView
                  language={language}
                  isRtl={isRtl}
                  schoolLogoUrl={schoolLogoUrl}
                  rows={examRows}
                  isAdmin={true}
                  onUpdateCell={onUpdateExamCell}
                  onUpdateDate={onUpdateExamDate}
                  onResetSchedule={onResetExamSchedule}
                />
              </div>
            </details>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* ADMIN TAB 7: MONTHLY BEHAVIOUR REPORTS (VIEW / PRINT)    */}
      {/* Mentor-Only Insertion Rule: Only Class Mentors insert.   */}
      {/* ======================================================== */}
      {adminTab === 'behaviour' && (() => {
        const classStudents = students.filter(
          (s) => s.grade === behGrade && s.section === behSection
        );
        const activeStudent =
          classStudents.find((s) => s.id === behStudentId) || classStudents[0] || null;
        const activeKey = activeStudent
          ? makeBehaviourReportKey(activeStudent.id, behMonthKey)
          : '';
        const classMentor = getMentorForClass(behGrade, behSection);
        const savedReport = activeKey ? behaviourReports[activeKey] : undefined;
        const currentReport = activeStudent
          ? savedReport ||
            createEmptyBehaviourReport(
              activeStudent.id,
              behMonthKey,
              classMentor?.teacher.name || ''
            )
          : null;

        const handleDownloadBehaviourPdf = async () => {
          if (!activeStudent || behDownloadingPdf) return;
          setBehDownloadingPdf(true);
          setBehSaveMessage(null);
          try {
            await exportBehaviourReportPdf({
              elementId: 'printable-behaviour',
              studentName: activeStudent.name,
              monthKey: behMonthKey,
            });
          } catch (err) {
            console.error('Behaviour PDF export error:', err);
            setBehSaveMessage({
              ok: false,
              text:
                err instanceof Error
                  ? err.message
                  : 'Could not generate Behaviour Report PDF.',
            });
          } finally {
            setBehDownloadingPdf(false);
          }
        };

        return (
          <div className="bg-white border border-[#E1E9FF] rounded-3xl p-4 sm:p-6 shadow-xs space-y-5">
            {/* Mentor-Only Notice Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F3EEFF] border border-[#BB8FFF]/45">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#5B35A8] text-white flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-black text-[#1A1D4E]">
                    {language === 'ku'
                      ? 'تۆمارکرنا رەوشتی بتنێ بۆ ڕابەرێ پۆلێ یە'
                      : language === 'ar'
                      ? 'إدخال تقارير السلوك مخصص لمرشد الصف فقط'
                      : 'Mentor-Only Behaviour Entry (Admin Read-Only & Export View)'}
                  </p>
                  <p className="text-[11px] text-[#454A87]">
                    {classMentor ? (
                      <>
                        {language === 'ku'
                          ? `ڕابەرێ پۆلا ${classMentor.assignment.classCode}: `
                          : language === 'ar'
                          ? `مرشد الصف ${classMentor.assignment.classCode}: `
                          : `Assigned Class Mentor (${classMentor.assignment.classCode}): `}
                        <strong className="text-[#5B35A8]">
                          {classMentor.assignment.mentorShortName} — {classMentor.teacher.name}
                        </strong>
                        {' • '}
                        <span className="font-mono text-[10px]">{classMentor.teacher.email}</span>
                      </>
                    ) : (
                      'No mentor assigned to this class.'
                    )}
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                  savedReport
                    ? savedReport.published
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                    : 'bg-white text-[#6B70A6] border border-[#E1E9FF]'
                }`}
              >
                {savedReport
                  ? savedReport.published
                    ? language === 'ku'
                      ? 'بەردەستە بۆ سەرپەرشتیاران'
                      : language === 'ar'
                      ? 'منشور لأولياء الأمور'
                      : 'Submitted & Published by Mentor'
                    : 'Saved Draft by Mentor'
                  : language === 'ku'
                  ? 'هێشتا ژ لایێ ڕابەری نەهاتیە تۆمارکرن'
                  : language === 'ar'
                  ? 'لم يتم الإدخال من المرشد بعد'
                  : 'Not Entered by Mentor Yet'}
              </span>
            </div>

            {/* Toolbar: Grade, Section, Student, Month, Save PDF, Print A4 */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E1E9FF]">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8C90C2] mb-1">
                    {language === 'ku' ? 'پۆل' : language === 'ar' ? 'الصف' : 'Grade'}
                  </label>
                  <select
                    value={behGrade}
                    onChange={(e) => {
                      const nextGrade = e.target.value;
                      const nextSections = schoolStructure[nextGrade] || ['Class A'];
                      const nextSec = nextSections.includes(behSection)
                        ? behSection
                        : nextSections[0];
                      setBehGrade(nextGrade);
                      setBehSection(nextSec);
                      const firstSt = students.find(
                        (s) => s.grade === nextGrade && s.section === nextSec
                      );
                      if (firstSt) setBehStudentId(firstSt.id);
                      setBehSaveMessage(null);
                    }}
                    className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
                  >
                    {gradeKeys.map((g) => (
                      <option key={g} value={g}>
                        {formatGradeLabel(g, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8C90C2] mb-1">
                    {language === 'ku' ? 'هۆبە' : language === 'ar' ? 'الشعبة' : 'Section'}
                  </label>
                  <select
                    value={behSection}
                    onChange={(e) => {
                      const nextSec = e.target.value;
                      setBehSection(nextSec);
                      const firstSt = students.find(
                        (s) => s.grade === behGrade && s.section === nextSec
                      );
                      if (firstSt) setBehStudentId(firstSt.id);
                      setBehSaveMessage(null);
                    }}
                    className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
                  >
                    {(schoolStructure[behGrade] || ['Class A', 'Class B', 'Class C']).map((sec) => (
                      <option key={sec} value={sec}>
                        {formatClassLabel(sec, language)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8C90C2] mb-1">
                    {language === 'ku' ? 'قوتابی' : language === 'ar' ? 'الطالب' : 'Student'}
                  </label>
                  <select
                    value={activeStudent?.id || ''}
                    onChange={(e) => {
                      setBehStudentId(e.target.value);
                      setBehSaveMessage(null);
                    }}
                    className="bg-[#F5F6FF] border border-[#E1E9FF] rounded-xl px-3 py-2 text-xs font-bold text-[#1A1D4E] focus:outline-none focus:ring-2 focus:ring-[#0087A5] min-w-[210px]"
                  >
                    {classStudents.map((st) => {
                      const hasSaved = Boolean(
                        behaviourReports[makeBehaviourReportKey(st.id, behMonthKey)]
                      );
                      return (
                        <option key={st.id} value={st.id}>
                          {hasSaved ? '✓ ' : ''}
                          {st.name} ({st.rollNumber})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#8C90C2] mb-1">
                    {language === 'ku' ? 'هەیڤ' : language === 'ar' ? 'الشهر' : 'Month'}
                  </label>
                  <select
                    value={behMonthKey}
                    onChange={(e) => {
                      setBehMonthKey(e.target.value);
                      setBehSaveMessage(null);
                    }}
                    className="bg-[#F0F8FA] border border-[#C8E5EC] rounded-xl px-3 py-2 text-xs font-black text-[#0087A5] focus:outline-none focus:ring-2 focus:ring-[#0087A5]"
                  >
                    {BEHAVIOUR_MONTHS.map((m) => {
                      const hasSaved = activeStudent
                        ? Boolean(
                            behaviourReports[makeBehaviourReportKey(activeStudent.id, m.key)]
                          )
                        : false;
                      return (
                        <option key={m.key} value={m.key}>
                          {hasSaved ? '✓ ' : ''}
                          {language === 'ku'
                            ? m.labelKu
                            : language === 'ar'
                            ? m.labelAr
                            : m.labelEn}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={!activeStudent || behDownloadingPdf}
                  onClick={handleDownloadBehaviourPdf}
                  className="px-3.5 py-2 rounded-xl bg-[#0087A5] hover:bg-[#00738D] disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  {behDownloadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {behDownloadingPdf
                      ? language === 'ku'
                        ? 'دروستکرنا PDF...'
                        : language === 'ar'
                        ? 'جاري إنشاء PDF...'
                        : 'Generating PDF...'
                      : language === 'ku'
                      ? 'داگرتنا PDF'
                      : language === 'ar'
                      ? 'حفظ PDF'
                      : 'Save PDF'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!activeStudent}
                  onClick={() => printBehaviourReport('printable-behaviour')}
                  className="px-3.5 py-2 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] border border-[#E1E9FF] text-xs font-bold text-[#1A1D4E] flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#0087A5]" />
                  <span>{language === 'ku' ? 'چاپکرنا A4' : language === 'ar' ? 'طباعة A4' : 'Print A4'}</span>
                </button>
              </div>
            </div>

            {behSaveMessage && (
              <div
                className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
                  behSaveMessage.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {behSaveMessage.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{behSaveMessage.text}</span>
              </div>
            )}

            {activeStudent && currentReport ? (
              <BehaviourReportCard
                mode="view"
                report={currentReport}
                studentName={activeStudent.name}
                gradeLabel={formatGradeLabel(activeStudent.grade, language)}
                sectionLabel={formatClassLabel(activeStudent.section, language)}
                schoolLogoUrl={schoolLogoUrl}
                language={language}
              />
            ) : (
              <div className="p-8 text-center text-xs text-[#6B70A6] bg-[#F5F6FF] rounded-2xl border border-[#E1E9FF]">
                No students found in {behGrade} — {behSection}.
              </div>
            )}
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* ADMIN TAB 8: ATTENDANCE REPORT 2026–2027                 */}
      {/* ======================================================== */}
      {adminTab === 'attendance' && (
        <AttendanceReportView
          mode="admin"
          students={students}
          schoolStructure={schoolStructure}
          attendanceRecords={attendanceRecords}
          attendanceHolidays={attendanceHolidays}
          customEnglishNames={attendanceEnglishNames}
          onUpdateDayStatus={onUpdateAttendanceDay}
          onBulkFillDayPresent={onBulkFillAttendanceDayPresent}
          onToggleHoliday={onToggleAttendanceHoliday}
          onUpdateEnglishName={onUpdateAttendanceEnglishName}
          language={language}
          exportSourceBase={{
            dailyRecords,
            gradeCurriculum,
            liveBuses,
            classSummaries,
            officialSubjectNames: officialSubjects.map((s) => s.name),
            behaviourReports,
            examRows,
            schoolLogoUrl,
          }}
        />
      )}

      {/* ======================================================== */}
      {/* ADMIN TAB 9: EXPORT CENTER (EXCEL .XLSX & PDF)           */}
      {/* ======================================================== */}
      {adminTab === 'export' && (() => {
        const exportSource: AdminExportSourceData = {
          students,
          dailyRecords,
          gradeCurriculum,
          liveBuses,
          classSummaries,
          officialSubjectNames: officialSubjects.map((s) => s.name),
          behaviourReports,
          attendanceRecords,
          attendanceHolidays,
          attendanceEnglishNames,
          examRows,
          schoolLogoUrl,
          gradeFilter: exportGradeScope,
          classFilter: exportClassScope,
          busAssignments,
        };

        const runExcel = (key: AdminExportDatasetKey | 'ALL') => {
          if (exportBusyKey) return;
          setExportNotice(null);
          try {
            if (key === 'ALL') {
              exportAllToExcelWorkbook(exportSource);
              setExportNotice({
                ok: true,
                text:
                  language === 'ku'
                    ? 'هەمی داتا ب شێوێ فایلا Excel (10 شیت) هاتنە داگرتن'
                    : language === 'ar'
                    ? 'تم تنزيل ملف Excel الشامل لجميع البيانات (10 أوراق عمل)'
                    : 'Master Excel workbook (.xlsx with all sheets including Full Classes Marks & All Marks) downloaded successfully.',
              });
            } else {
              exportDatasetToExcel(key, exportSource);
              setExportNotice({
                ok: true,
                text:
                  language === 'ku'
                    ? 'فایلا Excel هاتە داگرتن'
                    : language === 'ar'
                    ? 'تم تنزيل ملف Excel بنجاح'
                    : 'Excel (.xlsx) file downloaded successfully.',
              });
            }
          } catch (err) {
            setExportNotice({
              ok: false,
              text: err instanceof Error ? err.message : 'Excel export failed.',
            });
          }
        };

        const runPdf = async (key: AdminExportDatasetKey | 'ALL') => {
          if (exportBusyKey) return;
          const busyId = `pdf:${key}`;
          setExportBusyKey(busyId);
          setExportPdfProgress(null);
          setExportNotice(null);
          try {
            if (key === 'ALL') {
              await exportAllToPdf(exportSource, (p) => setExportPdfProgress(p));
              setExportNotice({
                ok: true,
                text:
                  language === 'ku'
                    ? 'راپۆرتا گشتی یا PDF هاتە داگرتن'
                    : language === 'ar'
                    ? 'تم تنزيل ملف PDF الشامل لجميع البيانات بنجاح'
                    : 'Complete School PDF bundle downloaded successfully.',
              });
            } else {
              await exportDatasetToPdf(key, exportSource, (p) => setExportPdfProgress(p));
              setExportNotice({
                ok: true,
                text:
                  language === 'ku'
                    ? 'فایلا PDF هاتە داگرتن'
                    : language === 'ar'
                    ? 'تم تنزيل ملف PDF بنجاح'
                    : 'PDF file downloaded successfully.',
              });
            }
          } catch (err) {
            console.error('Admin PDF export error:', err);
            setExportNotice({
              ok: false,
              text: err instanceof Error ? err.message : 'PDF export failed.',
            });
          } finally {
            setExportBusyKey(null);
            setExportPdfProgress(null);
          }
        };

        const availableExportClasses = classSummaries.filter(
          (c) => exportGradeScope === 'ALL' || c.grade === exportGradeScope
        );

        const scopedStudentCount = students.filter((s) => {
          if (exportGradeScope !== 'ALL' && s.grade !== exportGradeScope) return false;
          if (
            exportClassScope !== 'ALL' &&
            `${s.grade}::${s.section}` !== exportClassScope
          ) {
            return false;
          }
          return true;
        }).length;

        const scopedClassCount = availableExportClasses.filter(
          (c) =>
            exportClassScope === 'ALL' || `${c.grade}::${c.section}` === exportClassScope
        ).length;

        const datasetCards: Array<{
          key: AdminExportDatasetKey;
          title: string;
          titleKu: string;
          titleAr: string;
          countLabel: string;
          description: string;
          icon: React.ReactNode;
          accentBg: string;
        }> = [
          {
            key: 'full_classes_marks',
            title: 'Full Classes Marks with Summary',
            titleKu: 'نمرێن تەمام یێن هەمی پۆلان دگەل پوختە',
            titleAr: 'درجات الصفوف الكاملة مع الملخص',
            countLabel: `${scopedClassCount} Classes • ${scopedStudentCount} Students`,
            description:
              'Complete student-by-student marksheets per class with subject columns, class averages, pass rates %, and graded counts (separate Excel sheet per class + PDF per class).',
            icon: <Layers className="w-5 h-5 text-[#0087A5]" />,
            accentBg: 'bg-[#E1F3F7]',
          },
          {
            key: 'all_marks',
            title: 'All Marks (Complete Marksheet)',
            titleKu: 'هەمی نمرێن قوتابیان',
            titleAr: 'جميع الدرجات (السجل الشامل)',
            countLabel: `${scopedStudentCount} Students • ${globalStats.totalMarksEntered} Marks`,
            description:
              'Master marks matrix of all students & all subjects plus full detailed breakdown (Eval 1–4 /25, 1st & 2nd Half, Exams /20, 40% + 60% Final = /100).',
            icon: <BookOpen className="w-5 h-5 text-[#FF7F2A]" />,
            accentBg: 'bg-[#FFF2E8]',
          },
          {
            key: 'teachers',
            title: 'Teachers List & Details',
            titleKu: 'لیستا مامۆستایان و زانیاری',
            titleAr: 'قائمة المعلمين وتفاصيلهم',
            countLabel: `${TEACHER_ACCOUNTS.length} Teachers • 16 Mentors`,
            description:
              'Full name, ID, Mentor class badge, subject(s), login email, phone password, and all assigned classes.',
            icon: <GraduationCap className="w-5 h-5 text-[#0087A5]" />,
            accentBg: 'bg-[#E1F3F7]',
          },
          {
            key: 'students',
            title: 'Students & Guardians',
            titleKu: 'قوتابی و سەرپەرشتیار',
            titleAr: 'الطلاب وأولياء الأمور',
            countLabel: `${scopedStudentCount} Students`,
            description:
              'Student IDs, roll numbers, full names, grade & section, guardian phone/email, portal passwords, and bus assignments.',
            icon: <Users className="w-5 h-5 text-[#FF7F2A]" />,
            accentBg: 'bg-[#FFF2E8]',
          },
          {
            key: 'locations',
            title: 'Student Locations & Bus Stops',
            titleKu: 'جهێن قوتابیان و نەخشە',
            titleAr: 'مواقع الطلاب ومحطات الحافلات',
            countLabel: `${effectiveAllBusStops.length || ALL_BUS_STOPS.length} Mapped Stops`,
            description:
              'Bus route, driver name, stop order, student names, latitude & longitude coordinates, and Google Maps links.',
            icon: <MapPin className="w-5 h-5 text-[#00A887]" />,
            accentBg: 'bg-[#E6FAF6]',
          },
          {
            key: 'drivers',
            title: 'Drivers & Bus Fleet',
            titleKu: 'شوفێر و پاسێن قوتابخانێ',
            titleAr: 'السائقون وأسطول الحافلات',
            countLabel: `${BUS_DRIVER_ROUTES.length} Bus Routes`,
            description:
              'Driver names (KU/AR & EN), bus codes, driver PINs, route coverage, total stops, student names summary, and live GPS status.',
            icon: <Bus className="w-5 h-5 text-[#1A1D4E]" />,
            accentBg: 'bg-[#EEF0FF]',
          },
          {
            key: 'bus_rosters',
            title: 'Drivers & Bus Student Names',
            titleKu: 'شوفێر و ناڤێن قوتابیێن د باسان دا',
            titleAr: 'السائقون وأسماء الطلاب في كل باص',
            countLabel: `${BUS_DRIVER_ROUTES.length} Buses • Per-Bus Rosters`,
            description:
              'Download each driver paired with the full numbered list of student names assigned to their bus (separate Excel sheet & PDF section per bus).',
            icon: <Users className="w-5 h-5 text-[#0087A5]" />,
            accentBg: 'bg-[#E1F3F7]',
          },
          {
            key: 'class_summary',
            title: 'Class Academic Summary',
            titleKu: 'پوختەیا ئەنجامێن پۆلان',
            titleAr: 'الملخص الأكاديمي للصفوف',
            countLabel: `${classSummaries.length} Classes`,
            description:
              'Class mentor, student count, average score, pass rate %, graded entries, and per-subject averages.',
            icon: <BarChart3 className="w-5 h-5 text-[#0087A5]" />,
            accentBg: 'bg-[#E1F3F7]',
          },
          {
            key: 'attendance',
            title: 'Attendance Report 2026–2027',
            titleKu: 'راپۆرتا ئامادەبوونێ ٢٠٢٦–٢٠٢٧',
            titleAr: 'تقرير الحضور والغياب ٢٠٢٦–٢٠٢٧',
            countLabel: `${scopedClassCount} Classes • Sep 2026 – Jul 2027`,
            description:
              'Class Summary, Student Report (A/L/P per month & year), Top 15 Absentees, HOW TO USE, and individual daily sheets for 1-A through 9-A.',
            icon: <CalendarCheck2 className="w-5 h-5 text-[#00A887]" />,
            accentBg: 'bg-[#E6FAF6]',
          },
          {
            key: 'behaviour',
            title: 'Monthly Behaviour Reports',
            titleKu: 'راپۆرتێن رەوشتی یێن هەیڤانە',
            titleAr: 'تقارير السلوك الشهرية',
            countLabel: `${Object.keys(behaviourReports).length} Saved Reports`,
            description:
              'Saved monthly student behaviour reports with mentor name, social worker, averages, incidents, and publish status.',
            icon: <Heart className="w-5 h-5 text-[#5B35A8]" />,
            accentBg: 'bg-[#F3EEFF]',
          },
          {
            key: 'exams',
            title: 'Exams Schedule',
            titleKu: 'خشتەیێ ئەزموونان',
            titleAr: 'جدول الامتحانات',
            countLabel: `${examRows.length} Exam Days`,
            description:
              'Official exam dates, days, time slots, and subjects scheduled across Grades 1 through 9.',
            icon: <ClipboardList className="w-5 h-5 text-[#FF7F2A]" />,
            accentBg: 'bg-[#FFF2E8]',
          },
        ];

        return (
          <div className="space-y-6">
            {/* Master Export All Banner */}
            <div className="bg-gradient-to-br from-[#1A1D4E] via-[#0F395C] to-[#0087A5] text-white rounded-3xl p-5 sm:p-7 shadow-[0_10px_28px_rgba(26,29,78,0.22)] space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[10px] font-mono font-bold uppercase tracking-wider">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#00D4AA]" />
                    <span>
                      {language === 'ku'
                        ? 'دەرئێخستنا هەمی داتایان'
                        : language === 'ar'
                        ? 'التصدير الشامل لجميع البيانات'
                        : 'Master School Data Export'}
                    </span>
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black">
                    {language === 'ku'
                      ? 'هەمی داتایان وەک Excel یان PDF داگرە'
                      : language === 'ar'
                      ? 'تصدير جميع بيانات المدرسة بصيغة Excel أو PDF'
                      : 'Export Everything as Excel (.xlsx) or PDF'}
                  </h3>
                  <p className="text-xs text-white/85 max-w-2xl">
                    {language === 'ku'
                      ? 'نمرێن تەمام یێن پۆلان دگەل پوختە، هەمی نمرە، مامۆستا، قوتابی، جە، شوفێر، رەوشت و ئەزموونان د ئێک فایلدا.'
                      : language === 'ar'
                      ? 'قم بتنزيل ملف واحد شامل لجميع درجات الصفوف مع الملخص، كل الدرجات، المعلمين، الطلاب، المواقع، السائقين، السلوك والامتحانات.'
                      : 'Download a single master Excel workbook (10 sheets including Full Classes Marks & All Marks) or a complete multi-page Arabic/Kurdish-ready PDF containing all school records, or export any section individually below.'}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={Boolean(exportBusyKey)}
                    onClick={() => runExcel('ALL')}
                    className="px-4 py-3 rounded-2xl bg-[#00A887] hover:bg-[#008E72] disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>
                      {language === 'ku'
                        ? 'داگرتنا هەمی ب Excel (.xlsx)'
                        : language === 'ar'
                        ? 'تصدير الكل Excel (.xlsx)'
                        : 'Export ALL to Excel (.xlsx)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={Boolean(exportBusyKey)}
                    onClick={() => runPdf('ALL')}
                    className="px-4 py-3 rounded-2xl bg-white text-[#1A1D4E] hover:bg-[#F0F8FA] disabled:opacity-60 text-xs font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
                  >
                    {exportBusyKey === 'pdf:ALL' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#0087A5]" />
                    ) : (
                      <FileText className="w-4 h-4 text-[#FF7F2A]" />
                    )}
                    <span>
                      {exportBusyKey === 'pdf:ALL'
                        ? exportPdfProgress
                          ? `PDF ${exportPdfProgress.currentPage}/${exportPdfProgress.totalPages}...`
                          : 'Generating PDF...'
                        : language === 'ku'
                        ? 'داگرتنا هەمی ب PDF'
                        : language === 'ar'
                        ? 'تصدير الكل PDF'
                        : 'Export ALL to PDF (.pdf)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Optional Grade & Class Scope Filter inside Export Center */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/15">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5 text-[#2AD4FF]" />
                    <span className="font-bold text-white/90">
                      {language === 'ku'
                        ? 'فلتەرێ پۆلێ:'
                        : language === 'ar'
                        ? 'الصف:'
                        : 'Grade Scope:'}
                    </span>
                    <select
                      value={exportGradeScope}
                      onChange={(e) => {
                        setExportGradeScope(e.target.value);
                        setExportClassScope('ALL');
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

                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white/90">
                      {language === 'ku'
                        ? 'شوبە:'
                        : language === 'ar'
                        ? 'الشعبة:'
                        : 'Class:'}
                    </span>
                    <select
                      value={exportClassScope}
                      onChange={(e) => setExportClassScope(e.target.value)}
                      className="bg-white/15 border border-white/30 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none"
                    >
                      <option value="ALL" className="text-[#1A1D4E]">
                        All Classes ({availableExportClasses.length})
                      </option>
                      {availableExportClasses.map((c) => {
                        const val = `${c.grade}::${c.section}`;
                        return (
                          <option key={val} value={val} className="text-[#1A1D4E]">
                            {c.label} ({c.studentCount} students)
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {exportPdfProgress && (
                  <div className="flex items-center gap-2 text-[11px] font-mono bg-white/15 px-3 py-1 rounded-xl">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00D4AA]" />
                    <span>
                      Page {exportPdfProgress.currentPage} / {exportPdfProgress.totalPages} —{' '}
                      {exportPdfProgress.sectionLabel}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {exportNotice && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
                  exportNotice.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {exportNotice.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{exportNotice.text}</span>
              </div>
            )}

            {/* Official Report Cards Bulk Export Strip */}
            <div className="bg-white border-2 border-[#0E7B9C]/35 rounded-3xl p-5 shadow-[0_6px_20px_rgba(14,123,156,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#E9F5F8] border border-[#B5DDE8] flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6 text-[#0E7B9C]" />
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-black text-[#1A1D4E]">
                    {language === 'ku'
                      ? 'کارنامێن فەرمی یێن قوتابخانێ (پۆلێن ١–٣ و ٤–٩)'
                      : language === 'ar'
                      ? 'الشهادات المدرسية الرسمية (القالب المعتمد ١-٣ و ٤-٩)'
                      : 'Official Ministry Report Cards (Bulk & Individual Portrait A4 PDF)'}
                  </h4>
                  <p className="text-xs text-[#6B70A6] mt-0.5">
                    {scopedStudentCount} Students in current scope • Automatically chooses Grades 1–3 or Grades 4–9 template with live marks.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAdminTab('report_cards')}
                  className="px-3.5 py-2.5 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] border border-[#D8E1FF] text-[#1A1D4E] text-xs font-bold cursor-pointer"
                >
                  Open Individual Preview
                </button>
                <button
                  type="button"
                  disabled={Boolean(exportBusyKey) || scopedStudentCount === 0}
                  onClick={async () => {
                    if (exportBusyKey) return;
                    const scopedStudents = students.filter((s) => {
                      if (exportGradeScope !== 'ALL' && s.grade !== exportGradeScope) return false;
                      if (
                        exportClassScope !== 'ALL' &&
                        `${s.grade}::${s.section}` !== exportClassScope
                      ) {
                        return false;
                      }
                      return true;
                    });
                    if (scopedStudents.length === 0) return;
                    setExportBusyKey('pdf:report_cards');
                    setExportNotice(null);
                    setExportPdfProgress(null);
                    try {
                      await exportReportCardsPdf({
                        students: scopedStudents,
                        dailyRecords,
                        gradeCurriculum,
                        overridesByStudent: reportCardOverrides,
                        schoolLogoUrl,
                        onProgress: (p) =>
                          setExportPdfProgress({
                            currentPage: p.current,
                            totalPages: p.total,
                            sectionLabel: p.studentName,
                          }),
                      });
                      setExportNotice({
                        ok: true,
                        text: `Exported ${scopedStudents.length} Official Report Cards into one Portrait A4 PDF.`,
                      });
                    } catch (err) {
                      setExportNotice({
                        ok: false,
                        text: err instanceof Error ? err.message : 'Report Card PDF export failed.',
                      });
                    } finally {
                      setExportBusyKey(null);
                      setExportPdfProgress(null);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#0E7B9C] hover:bg-[#0B6580] disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-2 shadow-xs cursor-pointer"
                >
                  {exportBusyKey === 'pdf:report_cards' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>
                    {exportBusyKey === 'pdf:report_cards' && exportPdfProgress
                      ? `${exportPdfProgress.currentPage}/${exportPdfProgress.totalPages} Cards...`
                      : `Download Bulk Report Cards PDF (${scopedStudentCount})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Individual Dataset Export Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {datasetCards.map((card) => {
                const isPdfBusy = exportBusyKey === `pdf:${card.key}`;
                return (
                  <div
                    key={card.key}
                    className="bg-white border border-[#E1E9FF] rounded-3xl p-5 shadow-[0_6px_20px_rgba(0,135,165,0.05)] flex flex-col justify-between gap-4 hover:border-[#0087A5]/45 transition-all"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-11 h-11 rounded-2xl ${card.accentBg} flex items-center justify-center shrink-0`}
                          >
                            {card.icon}
                          </div>
                          <div>
                            <h4 className="text-sm font-black text-[#1A1D4E]">
                              {language === 'ku'
                                ? card.titleKu
                                : language === 'ar'
                                ? card.titleAr
                                : card.title}
                            </h4>
                            <span className="inline-block text-[10px] font-mono font-bold text-[#0087A5]">
                              {card.countLabel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="text-xs text-[#6B70A6] leading-relaxed">
                        {card.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E1E9FF]">
                      <button
                        type="button"
                        disabled={Boolean(exportBusyKey)}
                        onClick={() => runExcel(card.key)}
                        className="px-3 py-2.5 rounded-xl bg-[#E6FAF6] hover:bg-[#D1F5EE] border border-[#B6EADF] disabled:opacity-60 text-[#006F59] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Excel (.xlsx)</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(exportBusyKey)}
                        onClick={() => runPdf(card.key)}
                        className="px-3 py-2.5 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] border border-[#D8E1FF] disabled:opacity-60 text-[#1A1D4E] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                      >
                        {isPdfBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0087A5]" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-[#FF7F2A]" />
                        )}
                        <span>
                          {isPdfBusy
                            ? exportPdfProgress
                              ? `${exportPdfProgress.currentPage}/${exportPdfProgress.totalPages}`
                              : '...'
                            : 'PDF (.pdf)'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {adminTab === 'hr' && (
        <HrAdminDashboardView
          applications={hrApplications}
          onRefresh={onRefreshHrApplications}
          onUpdateApplication={onUpdateHrApplication}
          onDeleteApplication={onDeleteHrApplication}
          language={language}
        />
      )}

      {adminTab === 'timetable_gen' && (
        <AutoTimetableGeneratorView
          publishedTimetables={publishedTimetables}
          onPublishTimetables={onPublishTimetables}
          language={language}
        />
      )}

      {adminTab === 'committees' && (
        <CommitteesWorkspace
          committees={committees}
          isAdmin={true}
          language={language}
          onSaveCommittees={onSaveCommittees}
        />
      )}
    </main>
  );
};
