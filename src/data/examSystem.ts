/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — Visual Academic Year Exam System Engine
 * Aligned strictly with Official Ministry Report Card templates (Grades 1–3 & Grades 4–9),
 * Class Assignments (1A–9A), and Subject Teacher Assignments.
 */

import {
  ExamScheduleRow,
  ExamScheduleVisibilityMode,
  OFFICIAL_SEMESTER_ONE_SECOND_EXAMS,
  getTodayLocalIso,
  getWeekdayLabelsFromIso,
} from './examsSchedule';
import { GRADE13_TEMPLATE_SUBJECTS, GRADE49_BASE_TEMPLATE_SUBJECTS } from './reportCards';
import { TEACHER_ACCOUNTS, isGrade13 } from './teacherPortal';

export type AcademicExamSemester = 'first' | 'second' | 'second_attempt';
export type ExamReportCardCycle = 'all' | 'g13' | 'g49';

export type ExamReportCardSlot =
  | 'g13_c1_e1'
  | 'g13_c1_e2'
  | 'g13_c1_e3'
  | 'g13_c1_e4'
  | 'g13_c2_e1'
  | 'g13_c2_e2'
  | 'g13_c2_e3'
  | 'g13_c2_e4'
  | 'g13_second_attempt'
  | 'g49_s1_eval1'
  | 'g49_s1_midterm'
  | 'g49_s1_eval2'
  | 'g49_s1_final'
  | 'g49_s2_eval1'
  | 'g49_s2_midterm'
  | 'g49_s2_eval2'
  | 'g49_s2_final'
  | 'g49_sa_sem1'
  | 'g49_sa_sem2'
  | 'custom';

export interface AcademicExamMonthSpec {
  monthKey: string; // YYYY-MM
  monthIndex: number; // 1..12
  year: number;
  labelEn: string;
  labelKu: string;
  labelAr: string;
  semester: AcademicExamSemester;
  courseNameEn: string;
  courseNameKu: string;
  courseNameAr: string;
}

export const ACADEMIC_EXAM_MONTHS: AcademicExamMonthSpec[] = [
  {
    monthKey: '2026-09',
    monthIndex: 9,
    year: 2026,
    labelEn: 'September 2026',
    labelKu: 'ئەیلوول ٢٠٢٦',
    labelAr: 'أيلول ٢٠٢٦',
    semester: 'first',
    courseNameEn: 'First Course / First Semester',
    courseNameKu: 'کۆرسێ ئێکێ / وەرزێ ئێکێ',
    courseNameAr: 'الكورس الأول / الفصل الأول',
  },
  {
    monthKey: '2026-10',
    monthIndex: 10,
    year: 2026,
    labelEn: 'October 2026',
    labelKu: 'تشرینا ئێکێ ٢٠٢٦',
    labelAr: 'تشرين الأول ٢٠٢٦',
    semester: 'first',
    courseNameEn: 'First Course / First Semester',
    courseNameKu: 'کۆرسێ ئێکێ / وەرزێ ئێکێ',
    courseNameAr: 'الكورس الأول / الفصل الأول',
  },
  {
    monthKey: '2026-11',
    monthIndex: 11,
    year: 2026,
    labelEn: 'November 2026',
    labelKu: 'تشرینا دووێ ٢٠٢٦',
    labelAr: 'تشرين الثاني ٢٠٢٦',
    semester: 'first',
    courseNameEn: 'First Course / First Semester',
    courseNameKu: 'کۆرسێ ئێکێ / وەرزێ ئێکێ',
    courseNameAr: 'الكورس الأول / الفصل الأول',
  },
  {
    monthKey: '2026-12',
    monthIndex: 12,
    year: 2026,
    labelEn: 'December 2026',
    labelKu: 'کانوونا ئێکێ ٢٠٢٦',
    labelAr: 'كانون الأول ٢٠٢٦',
    semester: 'first',
    courseNameEn: 'First Course / First Semester',
    courseNameKu: 'کۆرسێ ئێکێ / وەرزێ ئێکێ',
    courseNameAr: 'الكورس الأول / الفصل الأول',
  },
  {
    monthKey: '2027-01',
    monthIndex: 1,
    year: 2027,
    labelEn: 'January 2027',
    labelKu: 'کانوونا دووێ ٢٠٢٧',
    labelAr: 'كانون الثاني ٢٠٢٧',
    semester: 'second',
    courseNameEn: 'Second Course / Second Semester',
    courseNameKu: 'کۆرسێ دووێ / وەرزێ دووێ',
    courseNameAr: 'الكورس الثاني / الفصل الثاني',
  },
  {
    monthKey: '2027-02',
    monthIndex: 2,
    year: 2027,
    labelEn: 'February 2027',
    labelKu: 'شوبات ٢٠٢٧',
    labelAr: 'شباط ٢٠٢٧',
    semester: 'second',
    courseNameEn: 'Second Course / Second Semester',
    courseNameKu: 'کۆرسێ دووێ / وەرزێ دووێ',
    courseNameAr: 'الكورس الثاني / الفصل الثاني',
  },
  {
    monthKey: '2027-03',
    monthIndex: 3,
    year: 2027,
    labelEn: 'March 2027',
    labelKu: 'ئادار ٢٠٢٧',
    labelAr: 'آذار ٢٠٢٧',
    semester: 'second',
    courseNameEn: 'Second Course / Second Semester',
    courseNameKu: 'کۆرسێ دووێ / وەرزێ دووێ',
    courseNameAr: 'الكورس الثاني / الفصل الثاني',
  },
  {
    monthKey: '2027-04',
    monthIndex: 4,
    year: 2027,
    labelEn: 'April 2027',
    labelKu: 'نیسان ٢٠٢٧',
    labelAr: 'نيسان ٢٠٢٧',
    semester: 'second',
    courseNameEn: 'Second Course / Second Semester',
    courseNameKu: 'کۆرسێ دووێ / وەرزێ دووێ',
    courseNameAr: 'الكورس الثاني / الفصل الثاني',
  },
  {
    monthKey: '2027-05',
    monthIndex: 5,
    year: 2027,
    labelEn: 'May 2027',
    labelKu: 'گولان ٢٠٢٧',
    labelAr: 'أيار ٢٠٢٧',
    semester: 'second',
    courseNameEn: 'Second Course / Second Semester',
    courseNameKu: 'کۆرسێ دووێ / وەرزێ دووێ',
    courseNameAr: 'الكورس الثاني / الفصل الثاني',
  },
  {
    monthKey: '2027-06',
    monthIndex: 6,
    year: 2027,
    labelEn: 'June 2027',
    labelKu: 'حزەیران ٢٠٢٧',
    labelAr: 'حزيران ٢٠٢٧',
    semester: 'second_attempt',
    courseNameEn: 'Second Attempt Examinations',
    courseNameKu: 'تاقیکردنەوێن خولا دووێ',
    courseNameAr: 'امتحانات الدور الثاني',
  },
  {
    monthKey: '2027-07',
    monthIndex: 7,
    year: 2027,
    labelEn: 'July 2027',
    labelKu: 'تیرمەهـ ٢٠٢٧',
    labelAr: 'تموز ٢٠٢٧',
    semester: 'second_attempt',
    courseNameEn: 'Second Attempt Examinations',
    courseNameKu: 'تاقیکردنەوێن خولا دووێ',
    courseNameAr: 'امتحانات الدور الثاني',
  },
];

export interface ReportCardSlotMeta {
  slot: ExamReportCardSlot;
  cycle: ExamReportCardCycle;
  semester: AcademicExamSemester;
  labelEn: string;
  labelKu: string;
  labelAr: string;
  defaultOutOf: number;
}

export const REPORT_CARD_EXAM_SLOTS: ReportCardSlotMeta[] = [
  // Grades 1–3 (کلێشە بازنێ ئێکێ)
  {
    slot: 'g13_c1_e1',
    cycle: 'g13',
    semester: 'first',
    labelEn: 'G1–3 First Course — 1st Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ١ — هەڵسەنگاندنا ١ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ١ — التقييم ١ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_c1_e2',
    cycle: 'g13',
    semester: 'first',
    labelEn: 'G1–3 First Course — 2nd Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ١ — هەڵسەنگاندنا ٢ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ١ — التقييم ٢ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_c1_e3',
    cycle: 'g13',
    semester: 'first',
    labelEn: 'G1–3 First Course — 3rd Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ١ — هەڵسەنگاندنا ٣ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ١ — التقييم ٣ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_c1_e4',
    cycle: 'g13',
    semester: 'first',
    labelEn: 'G1–3 First Course — 4th Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ١ — هەڵسەنگاندنا ٤ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ١ — التقييم ٤ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_c2_e1',
    cycle: 'g13',
    semester: 'second',
    labelEn: 'G1–3 Second Course — 1st Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ٢ — هەڵسەنگاندنا ١ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ٢ — التقييم ١ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_c2_e2',
    cycle: 'g13',
    semester: 'second',
    labelEn: 'G1–3 Second Course — 2nd Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ٢ — هەڵسەنگاندنا ٢ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ٢ — التقييم ٢ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_c2_e3',
    cycle: 'g13',
    semester: 'second',
    labelEn: 'G1–3 Second Course — 3rd Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ٢ — هەڵسەنگاندنا ٣ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ٢ — التقييم ٣ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_c2_e4',
    cycle: 'g13',
    semester: 'second',
    labelEn: 'G1–3 Second Course — 4th Evaluation (25)',
    labelKu: 'پۆلا ١–٣ کۆرسێ ٢ — هەڵسەنگاندنا ٤ (٢٥)',
    labelAr: 'الصف ١–٣ الكورس ٢ — التقييم ٤ (٢٥)',
    defaultOutOf: 25,
  },
  {
    slot: 'g13_second_attempt',
    cycle: 'g13',
    semester: 'second_attempt',
    labelEn: 'G1–3 Second Attempt Exam (100)',
    labelKu: 'پۆلا ١–٣ خولا دووێ (١٠٠)',
    labelAr: 'الصف ١–٣ امتحان الدور الثاني (١٠٠)',
    defaultOutOf: 100,
  },
  // Grades 4–9 (کلێشە بازنێ دووێ)
  {
    slot: 'g49_s1_eval1',
    cycle: 'g49',
    semester: 'first',
    labelEn: 'G4–9 First Semester — 1st Evaluation (10)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ١ — هەڵسەنگاندنا ١ (١٠)',
    labelAr: 'الصف ٤–٩ الفصل ١ — التقييم الأول (١٠)',
    defaultOutOf: 10,
  },
  {
    slot: 'g49_s1_midterm',
    cycle: 'g49',
    semester: 'first',
    labelEn: 'G4–9 First Semester — Midterm Exam (20)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ١ — ئەزموونا نیڤا وەرزی (٢٠)',
    labelAr: 'الصف ٤–٩ الفصل ١ — امتحان نصف الفصل (٢٠)',
    defaultOutOf: 20,
  },
  {
    slot: 'g49_s1_eval2',
    cycle: 'g49',
    semester: 'first',
    labelEn: 'G4–9 First Semester — 2nd Evaluation (10)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ١ — هەڵسەنگاندنا ٢ (١٠)',
    labelAr: 'الصف ٤–٩ الفصل ١ — التقييم الثاني (١٠)',
    defaultOutOf: 10,
  },
  {
    slot: 'g49_s1_final',
    cycle: 'g49',
    semester: 'first',
    labelEn: 'G4–9 First Semester — Final Exam (60)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ١ — ئەزموونا دووماهیا وەرزی (٦٠)',
    labelAr: 'الصف ٤–٩ الفصل ١ — الامتحان النهائي (٦٠)',
    defaultOutOf: 60,
  },
  {
    slot: 'g49_s2_eval1',
    cycle: 'g49',
    semester: 'second',
    labelEn: 'G4–9 Second Semester — 1st Evaluation (10)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ٢ — هەڵسەنگاندنا ١ (١٠)',
    labelAr: 'الصف ٤–٩ الفصل ٢ — التقييم الأول (١٠)',
    defaultOutOf: 10,
  },
  {
    slot: 'g49_s2_midterm',
    cycle: 'g49',
    semester: 'second',
    labelEn: 'G4–9 Second Semester — Midterm Exam (20)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ٢ — ئەزموونا نیڤا وەرزی (٢٠)',
    labelAr: 'الصف ٤–٩ الفصل ٢ — امتحان نصف الفصل (٢٠)',
    defaultOutOf: 20,
  },
  {
    slot: 'g49_s2_eval2',
    cycle: 'g49',
    semester: 'second',
    labelEn: 'G4–9 Second Semester — 2nd Evaluation (10)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ٢ — هەڵسەنگاندنا ٢ (١٠)',
    labelAr: 'الصف ٤–٩ الفصل ٢ — التقييم الثاني (١٠)',
    defaultOutOf: 10,
  },
  {
    slot: 'g49_s2_final',
    cycle: 'g49',
    semester: 'second',
    labelEn: 'G4–9 Second Semester — Final Exam (60)',
    labelKu: 'پۆلا ٤–٩ وەرزێ ٢ — ئەزموونا دووماهیا وەرزی (٦٠)',
    labelAr: 'الصف ٤–٩ الفصل ٢ — الامتحان النهائي (٦٠)',
    defaultOutOf: 60,
  },
  {
    slot: 'g49_sa_sem1',
    cycle: 'g49',
    semester: 'second_attempt',
    labelEn: 'G4–9 Second Attempt — Sem 1 Exam (80)',
    labelKu: 'پۆلا ٤–٩ خولا دووێ — ئەزموونا وەرزێ ١ (٨٠)',
    labelAr: 'الصف ٤–٩ الدور الثاني — الفصل ١ (٨٠)',
    defaultOutOf: 80,
  },
  {
    slot: 'g49_sa_sem2',
    cycle: 'g49',
    semester: 'second_attempt',
    labelEn: 'G4–9 Second Attempt — Sem 2 Exam (80)',
    labelKu: 'پۆلا ٤–٩ خولا دووێ — ئەزموونا وەرزێ ٢ (٨٠)',
    labelAr: 'الصف ٤–٩ الدور الثاني — الفصل ٢ (٨٠)',
    defaultOutOf: 80,
  },
  {
    slot: 'custom',
    cycle: 'all',
    semester: 'first',
    labelEn: 'Combined / School-Wide Assessment',
    labelKu: 'تاقیکردنەوەی گشتی قوتابخانە',
    labelAr: 'تقييم / امتحان مدرسي شامل',
    defaultOutOf: 20,
  },
];

export interface SchoolClassSpec {
  classCode: string;
  grade: string;
  section: string;
  cycle: 'g13' | 'g49';
}

export const EXAM_SCHOOL_STRUCTURE: Record<string, string[]> = {
  'Grade 1': ['Class A', 'Class B', 'Class C'],
  'Grade 2': ['Class A', 'Class B', 'Class C'],
  'Grade 3': ['Class A', 'Class B'],
  'Grade 4': ['Class A', 'Class B'],
  'Grade 5': ['Class A', 'Class B'],
  'Grade 6': ['Class A'],
  'Grade 7': ['Class A'],
  'Grade 8': ['Class A'],
  'Grade 9': ['Class A'],
};

export const EXAM_SCHOOL_CLASSES: SchoolClassSpec[] = Object.entries(EXAM_SCHOOL_STRUCTURE).flatMap(
  ([grade, sections]) => {
    const gNum = grade.replace(/\D/g, '');
    return sections.map((section) => {
      const letter = section.replace('Class ', '').trim();
      return {
        classCode: `${gNum}${letter}`,
        grade,
        section,
        cycle: isGrade13(grade) ? ('g13' as const) : ('g49' as const),
      };
    });
  }
);

export function formatClassCode(grade: string, section: string): string {
  const gNum = grade.replace(/\D/g, '');
  if (!section || section.toUpperCase() === 'ALL') return gNum ? `Grade ${gNum} (All)` : grade;
  const letter = section.replace(/^Class\s+/i, '').trim();
  return `${gNum}${letter}`;
}

export interface ExamSubjectSlot {
  id: string;
  date: string; // YYYY-MM-DD
  dayEn: string;
  dayKu: string;
  dayAr: string;
  timeSlot: string;
  grade: string;   // 'Grade 1' .. 'Grade 9'
  section: string; // 'Class A' | 'Class B' | 'Class C' | 'ALL'
  subject: string; // Canonical subject name
  outOf: number;
  teacherId?: string;
  teacherName: string;
  notes?: string;
}

export type ExamTableArchiveStatus = 'auto' | 'active' | 'archived';

export interface ExamTable {
  id: string;
  monthKey: string; // YYYY-MM (e.g. '2026-11', '2026-12')
  semester: AcademicExamSemester;
  semesterCourseLabel: string;
  title: string;
  reportCardCycle: ExamReportCardCycle;
  reportCardSlot: ExamReportCardSlot;
  defaultOutOf: number;
  targetClasses: string[]; // ['ALL'] or ['4A', '4B', ...]
  status: ExamTableArchiveStatus;
  startDate: string;
  endDate: string;
  entries: ExamSubjectSlot[];
  createdAt: string;
  source: 'official' | 'manual' | 'ai_import';
}

export const EXAM_SYSTEM_STORAGE_KEY = 'dasinya_exam_system_tables_v1';

// ============================================================================
// SUBJECT NORMALIZATION & TEACHER RESOLUTION
// ============================================================================

export function normalizeExamSubjectName(raw: string): string {
  const clean = (raw || '').trim();
  const low = clean.toLowerCase().replace(/\./g, '');
  if (low === 'pe' || low === 'p e' || low === 'physical education' || low === 'sport' || low === 'sports') {
    return 'PE';
  }
  if (low === 'it' || low === 'i t' || low === 'information technology' || low === 'computer' || low === 'ict') {
    return 'IT';
  }
  if (low === 'moral v' || low === 'moral values' || low === 'moral' || low === 'ethics') {
    return 'Moral Values';
  }
  if (low === 'math' || low === 'mathematics' || low === 'mathmatics' || low === 'maths') {
    return 'Math';
  }
  if (low === 'social studies' || low === 'social' || low === 'history' || low === 'geography') {
    return 'Social Studies';
  }
  if (low === 'religion' || low === 'islamic' || low === 'religious education') {
    return 'Religion';
  }
  if (low === 'kurdish' || low === 'kurdish language') {
    return 'Kurdish';
  }
  if (low === 'arabic' || low === 'arabic language') {
    return 'Arabic';
  }
  if (low === 'english' || low === 'english language') {
    return 'English';
  }
  if (low === 'science' || low === 'sciences') {
    return 'Science';
  }
  if (low === 'art' || low === 'arts' || low === 'drawing') {
    return 'Art';
  }
  if (low === 'music') {
    return 'Music';
  }
  if (low === 'conversation' || low === 'conv' || low === 'speaking') {
    return 'Conversation';
  }
  if (low === 'psychology' || low === 'psych') {
    return 'Psychology';
  }
  return clean || 'Subject';
}

export function normalizeGradeLabel(raw: string): string {
  const num = parseInt((raw || '').replace(/\D/g, ''), 10);
  if (num >= 1 && num <= 9) return `Grade ${num}`;
  return raw?.trim() || 'Grade 1';
}

export function normalizeSectionLabel(raw: string): string {
  const up = (raw || '').trim().toUpperCase();
  if (!up || up === 'ALL') return 'ALL';
  if (up === 'A' || up === 'CLASS A' || up.endsWith('A')) return 'Class A';
  if (up === 'B' || up === 'CLASS B' || up.endsWith('B')) return 'Class B';
  if (up === 'C' || up === 'CLASS C' || up.endsWith('C')) return 'Class C';
  return 'Class A';
}

export function resolveTeacherForExam(
  grade: string,
  section: string,
  subjectRaw: string
): { teacherId: string; teacherName: string } {
  const canonicalGrade = normalizeGradeLabel(grade);
  const canonicalSection = normalizeSectionLabel(section);
  const canonicalSubject = normalizeExamSubjectName(subjectRaw);

  // Special case: Grade 8 Psychology (Isra Ghanim Sadiq teaches Psychology)
  if (canonicalSubject === 'Psychology') {
    const psych = TEACHER_ACCOUNTS.find((t) =>
      t.subjectLabel.toLowerCase().includes('psychology')
    );
    if (psych) {
      return { teacherId: psych.id, teacherName: psych.name };
    }
  }

  const sectionsToCheck =
    canonicalSection === 'ALL'
      ? EXAM_SCHOOL_STRUCTURE[canonicalGrade] || ['Class A']
      : [canonicalSection];

  const matched: Array<{ id: string; name: string; code: string }> = [];
  for (const sec of sectionsToCheck) {
    const found = TEACHER_ACCOUNTS.find((t) =>
      t.assignedClasses.some(
        (ac) =>
          ac.grade === canonicalGrade &&
          ac.section === sec &&
          ac.subjects.some((sub) => sub.toLowerCase() === canonicalSubject.toLowerCase())
      )
    );
    if (found) {
      matched.push({
        id: found.id,
        name: found.name,
        code: formatClassCode(canonicalGrade, sec),
      });
    }
  }

  if (matched.length === 0) {
    // Fallback by grade + subject only
    const gradeFallback = TEACHER_ACCOUNTS.find((t) =>
      t.assignedClasses.some(
        (ac) =>
          ac.grade === canonicalGrade &&
          ac.subjects.some((sub) => sub.toLowerCase() === canonicalSubject.toLowerCase())
      )
    );
    if (gradeFallback) {
      return { teacherId: gradeFallback.id, teacherName: gradeFallback.name };
    }
    return { teacherId: '', teacherName: 'Assigned Subject Teacher' };
  }

  const distinctNames = Array.from(new Set(matched.map((m) => m.name)));
  if (distinctNames.length === 1) {
    return { teacherId: matched[0].id, teacherName: distinctNames[0] };
  }

  const combined = distinctNames
    .map((nm) => {
      const codes = matched.filter((m) => m.name === nm).map((m) => m.code);
      return `${nm} (${codes.join(', ')})`;
    })
    .join(' • ');
  return { teacherId: matched[0].id, teacherName: combined };
}

export function getReportCardSubjectsForGrade(grade: string): string[] {
  const canonical = normalizeGradeLabel(grade);
  if (isGrade13(canonical)) {
    return GRADE13_TEMPLATE_SUBJECTS.map((s) => s.subjectKey);
  }
  const base = GRADE49_BASE_TEMPLATE_SUBJECTS.map((s) => s.subjectKey);
  const gNum = parseInt(canonical.replace(/\D/g, ''), 10) || 4;
  if (gNum >= 4 && gNum <= 6) {
    return [...base, 'Music'];
  }
  if (gNum >= 7 && gNum <= 8) {
    return [...base, 'IT'];
  }
  return base;
}

export function getSlotMeta(slot: ExamReportCardSlot): ReportCardSlotMeta {
  return (
    REPORT_CARD_EXAM_SLOTS.find((s) => s.slot === slot) ||
    REPORT_CARD_EXAM_SLOTS[REPORT_CARD_EXAM_SLOTS.length - 1]
  );
}

export function deriveDateBounds(entries: ExamSubjectSlot[]): {
  startDate: string;
  endDate: string;
} {
  const valid = entries
    .map((e) => (e.date || '').trim())
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (valid.length === 0) return { startDate: '', endDate: '' };
  return { startDate: valid[0], endDate: valid[valid.length - 1] };
}

export function isExamTableCompleted(
  table: ExamTable,
  todayIso: string = getTodayLocalIso()
): boolean {
  const end = table.endDate || deriveDateBounds(table.entries).endDate;
  if (!end) return false;
  return end < todayIso;
}

export function isExamTableHiddenFromPortals(
  table: ExamTable,
  globalMode: ExamScheduleVisibilityMode,
  todayIso: string = getTodayLocalIso()
): boolean {
  if (table.status === 'archived') return true;
  if (table.status === 'active') return false;
  // table.status === 'auto'
  if (globalMode === 'archived') return true;
  if (globalMode === 'active') return false;
  return isExamTableCompleted(table, todayIso);
}

export function computeWeekdayLabels(dateIso: string): {
  dayEn: string;
  dayKu: string;
  dayAr: string;
} {
  const known = getWeekdayLabelsFromIso(dateIso);
  if (known) return known;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    const [y, m, d] = dateIso.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    if (dow === 5) return { dayEn: 'Friday', dayKu: 'ئەینی', dayAr: 'الجمعة' };
    if (dow === 6) return { dayEn: 'Saturday', dayKu: 'شەمبی', dayAr: 'السبت' };
  }
  return { dayEn: 'Exam Day', dayKu: 'رۆژا ئەزموونێ', dayAr: 'يوم الامتحان' };
}

export function getNextSchoolDates(startIso: string, count: number): string[] {
  const results: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startIso)) return results;
  const [y, m, d] = startIso.split('-').map(Number);
  const cursor = new Date(y, m - 1, d);
  let safety = 0;
  while (results.length < count && safety < 90) {
    safety++;
    const dow = cursor.getDay();
    // School week Sun (0) - Thu (4)
    if (dow >= 0 && dow <= 4) {
      const yy = cursor.getFullYear();
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const dd = String(cursor.getDate()).padStart(2, '0');
      results.push(`${yy}-${mm}-${dd}`);
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return results;
}

// ============================================================================
// SEEDED EXAM SYSTEM TABLES (NOVEMBER 2026 + DECEMBER 2026 FINALS)
// ============================================================================

function buildNovemberOfficialTables(): ExamTable[] {
  const g13Entries: ExamSubjectSlot[] = [];
  const g49Entries: ExamSubjectSlot[] = [];

  for (const row of OFFICIAL_SEMESTER_ONE_SECOND_EXAMS) {
    for (const [grade, rawCell] of Object.entries(row.subjectsByGrade)) {
      const parts = rawCell
        .split('/')
        .map((p) => p.trim())
        .filter(Boolean);
      const sections = EXAM_SCHOOL_STRUCTURE[grade] || ['Class A'];
      const g13 = isGrade13(grade);

      for (const rawSub of parts) {
        const subject = normalizeExamSubjectName(rawSub);
        for (const section of sections) {
          const teacher = resolveTeacherForExam(grade, section, subject);
          const slot: ExamSubjectSlot = {
            id: `nov-${row.date}-${formatClassCode(grade, section)}-${subject.toLowerCase().replace(/\s+/g, '')}`,
            date: row.date,
            dayEn: row.dayEn,
            dayKu: row.dayKu,
            dayAr: row.dayAr,
            timeSlot: '08:30 AM',
            grade,
            section,
            subject,
            outOf: g13 ? 25 : 20,
            teacherId: teacher.teacherId,
            teacherName: teacher.teacherName,
          };
          if (g13) {
            g13Entries.push(slot);
          } else {
            g49Entries.push(slot);
          }
        }
      }
    }
  }

  return [
    {
      id: 'exam-tbl-2026-11-g13',
      monthKey: '2026-11',
      semester: 'first',
      semesterCourseLabel: 'First Course / First Semester',
      title: 'Grades 1–3 Second Evaluation Timetable (Out of 25)',
      reportCardCycle: 'g13',
      reportCardSlot: 'g13_c1_e2',
      defaultOutOf: 25,
      targetClasses: ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B'],
      status: 'auto',
      startDate: '2026-11-18',
      endDate: '2026-11-29',
      entries: g13Entries,
      createdAt: '2026-11-10T08:00:00.000Z',
      source: 'official',
    },
    {
      id: 'exam-tbl-2026-11-g49',
      monthKey: '2026-11',
      semester: 'first',
      semesterCourseLabel: 'First Course / First Semester',
      title: 'Grades 4–9 Midterm Examination Timetable (20%)',
      reportCardCycle: 'g49',
      reportCardSlot: 'g49_s1_midterm',
      defaultOutOf: 20,
      targetClasses: ['4A', '4B', '5A', '5B', '6A', '7A', '8A', '9A'],
      status: 'auto',
      startDate: '2026-11-18',
      endDate: '2026-11-29',
      entries: g49Entries,
      createdAt: '2026-11-10T08:00:00.000Z',
      source: 'official',
    },
  ];
}

function buildDecemberFinalsTables(): ExamTable[] {
  // Matches SCHOOL_CALENDAR_2026_2027 sem1-finals: 2026-12-15 to 2026-12-24
  const g49Plan: Array<{ date: string; subjectsByGrade: Record<string, string[]> }> = [
    {
      date: '2026-12-15',
      subjectsByGrade: {
        'Grade 4': ['Math'],
        'Grade 5': ['Math'],
        'Grade 6': ['Science'],
        'Grade 7': ['Social Studies'],
        'Grade 8': ['Science'],
        'Grade 9': ['Math'],
      },
    },
    {
      date: '2026-12-16',
      subjectsByGrade: {
        'Grade 4': ['Arabic'],
        'Grade 5': ['Kurdish'],
        'Grade 6': ['English'],
        'Grade 7': ['Arabic'],
        'Grade 8': ['Kurdish'],
        'Grade 9': ['English'],
      },
    },
    {
      date: '2026-12-17',
      subjectsByGrade: {
        'Grade 4': ['Moral Values', 'PE'],
        'Grade 5': ['Religion', 'PE'],
        'Grade 6': ['Moral Values', 'Music'],
        'Grade 7': ['IT', 'Art'],
        'Grade 8': ['IT', 'Moral Values'],
        'Grade 9': ['Religion', 'PE'],
      },
    },
    {
      date: '2026-12-19',
      subjectsByGrade: {
        'Grade 4': ['Science'],
        'Grade 5': ['Science'],
        'Grade 6': ['Math'],
        'Grade 7': ['Math'],
        'Grade 8': ['Math'],
        'Grade 9': ['Science'],
      },
    },
    {
      date: '2026-12-20',
      subjectsByGrade: {
        'Grade 4': ['English'],
        'Grade 5': ['English'],
        'Grade 6': ['Arabic'],
        'Grade 7': ['English'],
        'Grade 8': ['English'],
        'Grade 9': ['Kurdish'],
      },
    },
    {
      date: '2026-12-21',
      subjectsByGrade: {
        'Grade 4': ['Social Studies'],
        'Grade 5': ['Social Studies'],
        'Grade 6': ['Social Studies'],
        'Grade 7': ['Kurdish'],
        'Grade 8': ['Social Studies'],
        'Grade 9': ['Arabic'],
      },
    },
    {
      date: '2026-12-22',
      subjectsByGrade: {
        'Grade 4': ['Religion', 'Art'],
        'Grade 5': ['Moral Values', 'Art'],
        'Grade 6': ['Religion', 'PE'],
        'Grade 7': ['Religion', 'PE'],
        'Grade 8': ['Religion', 'PE'],
        'Grade 9': ['Moral Values', 'Art'],
      },
    },
    {
      date: '2026-12-23',
      subjectsByGrade: {
        'Grade 4': ['Kurdish', 'Music'],
        'Grade 5': ['Arabic', 'Music'],
        'Grade 6': ['Kurdish', 'Art'],
        'Grade 7': ['Science', 'Moral Values'],
        'Grade 8': ['Arabic', 'Art'],
        'Grade 9': ['Social Studies'],
      },
    },
  ];

  const g49Entries: ExamSubjectSlot[] = [];
  for (const dayPlan of g49Plan) {
    const wd = computeWeekdayLabels(dayPlan.date);
    for (const [grade, subjects] of Object.entries(dayPlan.subjectsByGrade)) {
      const sections = EXAM_SCHOOL_STRUCTURE[grade] || ['Class A'];
      for (const subject of subjects) {
        for (const section of sections) {
          const teacher = resolveTeacherForExam(grade, section, subject);
          g49Entries.push({
            id: `dec-g49-${dayPlan.date}-${formatClassCode(grade, section)}-${subject.toLowerCase().replace(/\s+/g, '')}`,
            date: dayPlan.date,
            dayEn: wd.dayEn,
            dayKu: wd.dayKu,
            dayAr: wd.dayAr,
            timeSlot: '08:30 AM',
            grade,
            section,
            subject,
            outOf: 60,
            teacherId: teacher.teacherId,
            teacherName: teacher.teacherName,
          });
        }
      }
    }
  }

  const g13Plan: Array<{ date: string; subjectsByGrade: Record<string, string[]> }> = [
    {
      date: '2026-12-15',
      subjectsByGrade: {
        'Grade 1': ['Math'],
        'Grade 2': ['Science'],
        'Grade 3': ['Science'],
      },
    },
    {
      date: '2026-12-16',
      subjectsByGrade: {
        'Grade 1': ['PE', 'Music'],
        'Grade 2': ['Art', 'Music'],
        'Grade 3': ['Moral Values', 'Music'],
      },
    },
    {
      date: '2026-12-17',
      subjectsByGrade: {
        'Grade 1': ['Science'],
        'Grade 2': ['Math'],
        'Grade 3': ['Math'],
      },
    },
    {
      date: '2026-12-20',
      subjectsByGrade: {
        'Grade 1': ['English', 'Conversation'],
        'Grade 2': ['Religion', 'Conversation'],
        'Grade 3': ['Art', 'Conversation'],
      },
    },
    {
      date: '2026-12-21',
      subjectsByGrade: {
        'Grade 1': ['Religion'],
        'Grade 2': ['Kurdish'],
        'Grade 3': ['Religion'],
      },
    },
    {
      date: '2026-12-22',
      subjectsByGrade: {
        'Grade 1': ['Art', 'Moral Values'],
        'Grade 2': ['PE', 'Moral Values'],
        'Grade 3': ['PE', 'Kurdish'],
      },
    },
    {
      date: '2026-12-24',
      subjectsByGrade: {
        'Grade 1': ['Kurdish'],
        'Grade 2': ['English'],
        'Grade 3': ['English'],
      },
    },
  ];

  const g13Entries: ExamSubjectSlot[] = [];
  for (const dayPlan of g13Plan) {
    const wd = computeWeekdayLabels(dayPlan.date);
    for (const [grade, subjects] of Object.entries(dayPlan.subjectsByGrade)) {
      const sections = EXAM_SCHOOL_STRUCTURE[grade] || ['Class A'];
      for (const subject of subjects) {
        for (const section of sections) {
          const teacher = resolveTeacherForExam(grade, section, subject);
          g13Entries.push({
            id: `dec-g13-${dayPlan.date}-${formatClassCode(grade, section)}-${subject.toLowerCase().replace(/\s+/g, '')}`,
            date: dayPlan.date,
            dayEn: wd.dayEn,
            dayKu: wd.dayKu,
            dayAr: wd.dayAr,
            timeSlot: '08:30 AM',
            grade,
            section,
            subject,
            outOf: 25,
            teacherId: teacher.teacherId,
            teacherName: teacher.teacherName,
          });
        }
      }
    }
  }

  return [
    {
      id: 'exam-tbl-2026-12-g49',
      monthKey: '2026-12',
      semester: 'first',
      semesterCourseLabel: 'First Course / First Semester',
      title: 'First Semester Final Examinations — Grades 4–9 (60%)',
      reportCardCycle: 'g49',
      reportCardSlot: 'g49_s1_final',
      defaultOutOf: 60,
      targetClasses: ['4A', '4B', '5A', '5B', '6A', '7A', '8A', '9A'],
      status: 'auto',
      startDate: '2026-12-15',
      endDate: '2026-12-23',
      entries: g49Entries,
      createdAt: '2026-12-01T08:00:00.000Z',
      source: 'official',
    },
    {
      id: 'exam-tbl-2026-12-g13',
      monthKey: '2026-12',
      semester: 'first',
      semesterCourseLabel: 'First Course / First Semester',
      title: 'First Course 4th Evaluation — Grades 1–3 (Out of 25)',
      reportCardCycle: 'g13',
      reportCardSlot: 'g13_c1_e4',
      defaultOutOf: 25,
      targetClasses: ['1A', '1B', '1C', '2A', '2B', '2C', '3A', '3B'],
      status: 'auto',
      startDate: '2026-12-15',
      endDate: '2026-12-24',
      entries: g13Entries,
      createdAt: '2026-12-01T08:00:00.000Z',
      source: 'official',
    },
  ];
}

export function buildSeededExamTables(): ExamTable[] {
  return [...buildNovemberOfficialTables(), ...buildDecemberFinalsTables()];
}

export function loadStoredExamTables(): ExamTable[] {
  try {
    const raw = localStorage.getItem(EXAM_SYSTEM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {}
  return buildSeededExamTables();
}

export function saveStoredExamTables(tables: ExamTable[]): void {
  try {
    localStorage.setItem(EXAM_SYSTEM_STORAGE_KEY, JSON.stringify(tables));
  } catch (err) {
    console.warn('Could not persist exam system tables:', err);
  }
}

export async function syncExamTablesToServer(tables: ExamTable[]): Promise<void> {
  try {
    await fetch('/api/exam-system', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tables }),
    });
  } catch {
    // Fallback to localStorage already persisted
  }
}

export async function fetchExamTablesFromServer(): Promise<ExamTable[] | null> {
  try {
    const resp = await fetch('/api/exam-system');
    if (!resp.ok) return null;
    const data = (await resp.json()) as { ok?: boolean; tables?: ExamTable[] | null };
    if (data?.ok && Array.isArray(data.tables) && data.tables.length > 0) {
      return data.tables;
    }
  } catch {}
  return null;
}

// ============================================================================
// AI TIMETABLE RESPONSE NORMALIZER
// ============================================================================

export interface RawAiParsedEntry {
  date?: string;
  timeSlot?: string;
  grade?: string;
  section?: string;
  subject?: string;
  outOf?: number;
  notes?: string;
}

export interface RawAiParsedTable {
  title?: string;
  monthKey?: string;
  semester?: string;
  semesterCourseLabel?: string;
  reportCardCycle?: string;
  reportCardSlot?: string;
  defaultOutOf?: number;
  entries?: RawAiParsedEntry[];
}

export function parseAiResponseToExamTables(
  rawTables: RawAiParsedTable[],
  fallbackMonthHint?: string
): ExamTable[] {
  const validMonthSet = new Set(ACADEMIC_EXAM_MONTHS.map((m) => m.monthKey));

  return rawTables.map((raw, idx) => {
    const rawEntries = Array.isArray(raw.entries) ? raw.entries : [];
    const expandedEntries: ExamSubjectSlot[] = [];

    for (let eIdx = 0; eIdx < rawEntries.length; eIdx++) {
      const item = rawEntries[eIdx];
      const dateStr =
        item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date.trim())
          ? item.date.trim()
          : fallbackMonthHint && /^\d{4}-\d{2}$/.test(fallbackMonthHint)
          ? `${fallbackMonthHint}-15`
          : '2026-12-15';
      const wd = computeWeekdayLabels(dateStr);
      const grade = normalizeGradeLabel(item.grade || 'Grade 1');
      const rawSection = normalizeSectionLabel(item.section || 'ALL');
      const subjectNames = (item.subject || 'Subject')
        .split('/')
        .map((s) => normalizeExamSubjectName(s))
        .filter(Boolean);

      const targetSections =
        rawSection === 'ALL'
          ? EXAM_SCHOOL_STRUCTURE[grade] || ['Class A']
          : [rawSection];

      for (const subName of subjectNames) {
        for (const sec of targetSections) {
          const teacher = resolveTeacherForExam(grade, sec, subName);
          expandedEntries.push({
            id: `ai-${Date.now()}-${idx}-${eIdx}-${formatClassCode(grade, sec)}-${subName.toLowerCase().replace(/\s+/g, '')}`,
            date: dateStr,
            dayEn: wd.dayEn,
            dayKu: wd.dayKu,
            dayAr: wd.dayAr,
            timeSlot: (item.timeSlot || '08:30 AM').trim(),
            grade,
            section: sec,
            subject: subName,
            outOf:
              typeof item.outOf === 'number' && item.outOf > 0
                ? item.outOf
                : typeof raw.defaultOutOf === 'number' && raw.defaultOutOf > 0
                ? raw.defaultOutOf
                : isGrade13(grade)
                ? 25
                : 20,
            teacherId: teacher.teacherId,
            teacherName: teacher.teacherName,
            notes: item.notes?.trim() || undefined,
          });
        }
      }
    }

    expandedEntries.sort((a, b) => a.date.localeCompare(b.date));
    const bounds = deriveDateBounds(expandedEntries);
    const derivedMonth = bounds.startDate ? bounds.startDate.slice(0, 7) : '';
    const candidateMonth =
      raw.monthKey && validMonthSet.has(raw.monthKey)
        ? raw.monthKey
        : derivedMonth && validMonthSet.has(derivedMonth)
        ? derivedMonth
        : fallbackMonthHint && validMonthSet.has(fallbackMonthHint)
        ? fallbackMonthHint
        : '2026-12';

    const monthSpec =
      ACADEMIC_EXAM_MONTHS.find((m) => m.monthKey === candidateMonth) ||
      ACADEMIC_EXAM_MONTHS[3];

    const slot = (REPORT_CARD_EXAM_SLOTS.some((s) => s.slot === raw.reportCardSlot)
      ? raw.reportCardSlot
      : 'custom') as ExamReportCardSlot;

    const cycle: ExamReportCardCycle =
      raw.reportCardCycle === 'g13' || raw.reportCardCycle === 'g49'
        ? raw.reportCardCycle
        : expandedEntries.every((e) => isGrade13(e.grade))
        ? 'g13'
        : expandedEntries.every((e) => !isGrade13(e.grade))
        ? 'g49'
        : 'all';

    const classCodes = Array.from(
      new Set(expandedEntries.map((e) => formatClassCode(e.grade, e.section)))
    ).sort();

    return {
      id: `exam-ai-${Date.now()}-${idx}`,
      monthKey: monthSpec.monthKey,
      semester:
        raw.semester === 'second' || raw.semester === 'second_attempt'
          ? raw.semester
          : monthSpec.semester,
      semesterCourseLabel: raw.semesterCourseLabel?.trim() || monthSpec.courseNameEn,
      title: raw.title?.trim() || `${monthSpec.labelEn} Imported Exam Timetable`,
      reportCardCycle: cycle,
      reportCardSlot: slot,
      defaultOutOf:
        typeof raw.defaultOutOf === 'number' && raw.defaultOutOf > 0
          ? raw.defaultOutOf
          : getSlotMeta(slot).defaultOutOf,
      targetClasses: classCodes.length > 0 ? classCodes : ['ALL'],
      status: 'auto',
      startDate: bounds.startDate || `${monthSpec.monthKey}-15`,
      endDate: bounds.endDate || `${monthSpec.monthKey}-24`,
      entries: expandedEntries,
      createdAt: new Date().toISOString(),
      source: 'ai_import',
    };
  });
}

// ============================================================================
// FLATTENER FOR EXPORT CENTER / BACKWARDS COMPATIBILITY
// ============================================================================

export function examTablesToFlatScheduleRows(tables: ExamTable[]): ExamScheduleRow[] {
  const byDate = new Map<string, ExamScheduleRow>();
  for (const tbl of tables) {
    for (const e of tbl.entries) {
      let row = byDate.get(e.date);
      if (!row) {
        const wd = computeWeekdayLabels(e.date);
        row = {
          id: `flat-${e.date}`,
          date: e.date,
          dayEn: (['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'].includes(wd.dayEn)
            ? wd.dayEn
            : 'Sunday') as ExamScheduleRow['dayEn'],
          dayKu: wd.dayKu,
          dayAr: wd.dayAr,
          subjectsByGrade: {
            'Grade 1': '—',
            'Grade 2': '—',
            'Grade 3': '—',
            'Grade 4': '—',
            'Grade 5': '—',
            'Grade 6': '—',
            'Grade 7': '—',
            'Grade 8': '—',
            'Grade 9': '—',
          },
        };
        byDate.set(e.date, row);
      }
      const gKey = e.grade as keyof ExamScheduleRow['subjectsByGrade'];
      if (gKey in row.subjectsByGrade) {
        const cur = row.subjectsByGrade[gKey];
        if (cur === '—') {
          row.subjectsByGrade[gKey] = e.subject;
        } else if (!cur.split(' / ').includes(e.subject)) {
          row.subjectsByGrade[gKey] = `${cur} / ${e.subject}`;
        }
      }
    }
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}
