/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Official Ministry Report Card Data Engine & Optional Term 2 / Second Attempt Overrides
 * Auto-fetches live marks from DailySubjectRecord + IMPORTED_STUDENTS without fabricating data.
 */

import { StudentRecord } from './importedStudents';
import {
  DailySubjectRecord,
  calcGrade13EvalTotal,
  calcGrade49ExamsTotal,
  calcGrade49HalfTotal,
  getEffectiveDailyRecord,
  isGrade13,
} from './teacherPortal';

export interface Grade13ReportOverrideSubject {
  c2e1?: number | null;
  c2e2?: number | null;
  c2e3?: number | null;
  c2e4?: number | null;
  secondAttemptExam?: number | null;
  note?: string;
}

export interface Grade49ReportOverrideSubject {
  s2Eval1?: number | null;
  s2Midterm?: number | null;
  s2Eval2?: number | null;
  s2Exam60?: number | null;
  saSem1Exam?: number | null;
  saSem1Result?: number | null;
  saSem2Exam?: number | null;
  saSem2Result?: number | null;
  note?: string;
}

export interface StudentReportCardOverride {
  academicYearLabel?: string; // defaults to '(2027-2026)' matching template
  firstAttemptResult?: string;
  addedMarksSem1?: string;
  grantedMarks?: string;
  addedMarksSem2?: string;
  secondSemesterResult?: string;
  g13Subjects?: Record<string, Grade13ReportOverrideSubject>;
  g49Subjects?: Record<string, Grade49ReportOverrideSubject>;
}

export const REPORT_CARD_OVERRIDES_STORAGE_KEY = 'dasinya_report_card_overrides_v1';

export function loadStoredReportCardOverrides(): Record<string, StudentReportCardOverride> {
  try {
    const raw = localStorage.getItem(REPORT_CARD_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveStoredReportCardOverrides(
  overrides: Record<string, StudentReportCardOverride>
): void {
  try {
    localStorage.setItem(REPORT_CARD_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch (err) {
    console.warn('Could not persist report card overrides:', err);
  }
}

export function formatScoreValue(val: number | null | undefined): string {
  if (typeof val !== 'number' || Number.isNaN(val)) return '';
  return Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
}

export function getGradeLevelLabel(score100: number | null): string {
  if (typeof score100 !== 'number' || Number.isNaN(score100)) return '';
  if (score100 >= 90) return 'Excellent';
  if (score100 >= 80) return 'Very Good';
  if (score100 >= 70) return 'Good';
  if (score100 >= 60) return 'Medium';
  if (score100 >= 50) return 'Pass';
  return 'Fail';
}

function sumNullable(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length === 0) return null;
  const total = valid.reduce((acc, n) => acc + n, 0);
  return Number(total.toFixed(1));
}

// ============================================================================
// GRADES 1 - 3 TEMPLATE DATA MAPPER (Matches کلێشە بازنێ ئێکێ template.pdf)
// ============================================================================

export interface Grade13TemplateSubjectSpec {
  displayLabel: string; // Exact template spelling (e.g. 'MATHMATICS')
  subjectKey: string;   // Key in GRADE_CURRICULUM / DailyRecords (e.g. 'Math')
}

export const GRADE13_TEMPLATE_SUBJECTS: Grade13TemplateSubjectSpec[] = [
  { displayLabel: 'RELIGION', subjectKey: 'Religion' },
  { displayLabel: 'KURDISH', subjectKey: 'Kurdish' },
  { displayLabel: 'ENGLISH', subjectKey: 'English' },
  { displayLabel: 'MATHMATICS', subjectKey: 'Math' },
  { displayLabel: 'SCIENCE', subjectKey: 'Science' },
  { displayLabel: 'MORAL VALUES', subjectKey: 'Moral Values' },
  { displayLabel: 'PE', subjectKey: 'PE' },
  { displayLabel: 'ART', subjectKey: 'Art' },
  { displayLabel: 'CONVERSATION', subjectKey: 'Conversation' },
  { displayLabel: 'MUSIC', subjectKey: 'Music' },
];

export interface Grade13TemplateRow {
  displayLabel: string;
  subjectKey: string;
  c1e1: number | null;
  c1e2: number | null;
  c1e3: number | null;
  c1e4: number | null;
  c1Result: number | null;
  c2e1: number | null;
  c2e2: number | null;
  c2e3: number | null;
  c2e4: number | null;
  c2Result: number | null;
  semesterSum: number | null;
  secondAttemptExam: number | null;
  finalResult: number | null;
  finalLevel: string;
  note: string;
}

export interface Grade13ReportData {
  rows: Grade13TemplateRow[];
  totals: {
    c1e1: number | null;
    c1e2: number | null;
    c1e3: number | null;
    c1e4: number | null;
    c1Result: number | null;
    c2e1: number | null;
    c2e2: number | null;
    c2e3: number | null;
    c2e4: number | null;
    c2Result: number | null;
    semesterSum: number | null;
    secondAttemptExam: number | null;
    finalResult: number | null;
  };
  overallSemesterAvg: number | null;
  overallLevel: string;
  firstAttemptResultText: string;
  gradedEntriesCount: number;
}

export function computeGrade13ReportData(
  student: StudentRecord,
  dailyRecords: Record<string, DailySubjectRecord>,
  override?: StudentReportCardOverride
): Grade13ReportData {
  let gradedEntriesCount = 0;

  const rows: Grade13TemplateRow[] = GRADE13_TEMPLATE_SUBJECTS.map((spec) => {
    const rec = getEffectiveDailyRecord(student, spec.subjectKey, dailyRecords);
    const ov = override?.g13Subjects?.[spec.subjectKey];

    const c1e1 = rec.kind === 'g13' ? calcGrade13EvalTotal(rec.eval1) : null;
    const c1e2 = rec.kind === 'g13' ? calcGrade13EvalTotal(rec.eval2) : null;
    const c1e3 = rec.kind === 'g13' ? calcGrade13EvalTotal(rec.eval3) : null;
    const c1e4 = rec.kind === 'g13' ? calcGrade13EvalTotal(rec.eval4) : null;

    if ([c1e1, c1e2, c1e3, c1e4].some((v) => v !== null)) {
      gradedEntriesCount += 1;
    }

    const c1Result =
      c1e1 !== null && c1e2 !== null && c1e3 !== null && c1e4 !== null
        ? Number((c1e1 + c1e2 + c1e3 + c1e4).toFixed(1))
        : null;

    const c2e1 = typeof ov?.c2e1 === 'number' ? ov.c2e1 : null;
    const c2e2 = typeof ov?.c2e2 === 'number' ? ov.c2e2 : null;
    const c2e3 = typeof ov?.c2e3 === 'number' ? ov.c2e3 : null;
    const c2e4 = typeof ov?.c2e4 === 'number' ? ov.c2e4 : null;

    const c2Result =
      c2e1 !== null && c2e2 !== null && c2e3 !== null && c2e4 !== null
        ? Number((c2e1 + c2e2 + c2e3 + c2e4).toFixed(1))
        : null;

    const semesterSum =
      c1Result !== null && c2Result !== null
        ? Number(((c1Result + c2Result) / 2).toFixed(1))
        : null;

    const secondAttemptExam =
      typeof ov?.secondAttemptExam === 'number' ? ov.secondAttemptExam : null;

    const finalResult =
      secondAttemptExam !== null && semesterSum !== null
        ? Number(((semesterSum + secondAttemptExam) / 2).toFixed(1))
        : semesterSum;

    return {
      displayLabel: spec.displayLabel,
      subjectKey: spec.subjectKey,
      c1e1,
      c1e2,
      c1e3,
      c1e4,
      c1Result,
      c2e1,
      c2e2,
      c2e3,
      c2e4,
      c2Result,
      semesterSum,
      secondAttemptExam,
      finalResult,
      finalLevel: getGradeLevelLabel(finalResult),
      note: ov?.note?.trim() || '',
    };
  });

  const totals = {
    c1e1: sumNullable(rows.map((r) => r.c1e1)),
    c1e2: sumNullable(rows.map((r) => r.c1e2)),
    c1e3: sumNullable(rows.map((r) => r.c1e3)),
    c1e4: sumNullable(rows.map((r) => r.c1e4)),
    c1Result: sumNullable(rows.map((r) => r.c1Result)),
    c2e1: sumNullable(rows.map((r) => r.c2e1)),
    c2e2: sumNullable(rows.map((r) => r.c2e2)),
    c2e3: sumNullable(rows.map((r) => r.c2e3)),
    c2e4: sumNullable(rows.map((r) => r.c2e4)),
    c2Result: sumNullable(rows.map((r) => r.c2Result)),
    semesterSum: sumNullable(rows.map((r) => r.semesterSum)),
    secondAttemptExam: sumNullable(rows.map((r) => r.secondAttemptExam)),
    finalResult: sumNullable(rows.map((r) => r.finalResult)),
  };

  const completedSemRows = rows.filter((r) => r.semesterSum !== null);
  const overallSemesterAvg =
    completedSemRows.length === rows.length && totals.semesterSum !== null
      ? Number((totals.semesterSum / rows.length).toFixed(1))
      : null;

  const overallLevel = getGradeLevelLabel(overallSemesterAvg);

  let firstAttemptResultText = override?.firstAttemptResult?.trim() || '';
  if (!firstAttemptResultText && completedSemRows.length === rows.length) {
    const failedCount = rows.filter((r) => (r.semesterSum ?? 0) < 50).length;
    firstAttemptResultText =
      failedCount === 0
        ? `Pass (${overallSemesterAvg}%)`
        : `Second Attempt (${failedCount} Subject${failedCount > 1 ? 's' : ''})`;
  }

  return {
    rows,
    totals,
    overallSemesterAvg,
    overallLevel,
    firstAttemptResultText,
    gradedEntriesCount,
  };
}

// ============================================================================
// GRADES 4 - 9 TEMPLATE DATA MAPPER (Matches کلێشە بازنێ دووێ template.pdf)
// ============================================================================

export const GRADE49_BASE_TEMPLATE_SUBJECTS: Grade13TemplateSubjectSpec[] = [
  { displayLabel: 'RELIGION', subjectKey: 'Religion' },
  { displayLabel: 'KURDISH', subjectKey: 'Kurdish' },
  { displayLabel: 'ARABIC', subjectKey: 'Arabic' },
  { displayLabel: 'ENGLISH', subjectKey: 'English' },
  { displayLabel: 'MATHEMATICS', subjectKey: 'Math' },
  { displayLabel: 'SCIENCE', subjectKey: 'Science' },
  { displayLabel: 'SOCIAL STUDIES', subjectKey: 'Social Studies' },
  { displayLabel: 'MORAL.V', subjectKey: 'Moral Values' },
  { displayLabel: 'PE', subjectKey: 'PE' },
  { displayLabel: 'ART', subjectKey: 'Art' },
];

export interface Grade49TemplateRow {
  displayLabel: string;
  subjectKey: string | null;
  s1Eval1: number | null;
  s1Midterm: number | null;
  s1Eval2: number | null;
  s1Exam60: number | null;
  s1Result: number | null;
  s2Eval1: number | null;
  s2Midterm: number | null;
  s2Eval2: number | null;
  s2Exam60: number | null;
  s2Result: number | null;
  saSem1Exam: number | null;
  saSem1Result: number | null;
  saSem2Exam: number | null;
  saSem2Result: number | null;
  saTotalResult: number | null;
  note: string;
}

export interface Grade49ReportData {
  rows: Grade49TemplateRow[]; // Always 13 rows matching the exact template grid height
  totals: {
    s1Eval1: number | null;
    s1Midterm: number | null;
    s1Eval2: number | null;
    s1Exam60: number | null;
    s1Result: number | null;
    s2Eval1: number | null;
    s2Midterm: number | null;
    s2Eval2: number | null;
    s2Exam60: number | null;
    s2Result: number | null;
    firstAttemptTotal: number | null;
    saSem1Exam: number | null;
    saSem1Result: number | null;
    saSem2Exam: number | null;
    saSem2Result: number | null;
    saTotalResult: number | null;
  };
  firstAttemptTotalAvg: number | null;
  firstSemesterResultText: string;
  addedMarksSem1Text: string;
  grantedMarksText: string;
  addedMarksSem2Text: string;
  secondSemesterResultText: string;
  failedFirstSemester: string[];
  failedSecondSemester: string[];
  gradedEntriesCount: number;
}

export function computeGrade49ReportData(
  student: StudentRecord,
  dailyRecords: Record<string, DailySubjectRecord>,
  gradeCurriculumSubjects: Array<{ name: string }> = [],
  override?: StudentReportCardOverride
): Grade49ReportData {
  const baseKeys = new Set(
    GRADE49_BASE_TEMPLATE_SUBJECTS.map((s) => s.subjectKey.toLowerCase())
  );

  const extraSubjects: Grade13TemplateSubjectSpec[] = gradeCurriculumSubjects
    .filter((c) => !baseKeys.has(c.name.toLowerCase()))
    .map((c) => ({
      displayLabel: c.name.toUpperCase(),
      subjectKey: c.name,
    }));

  const combinedSpecs: Array<Grade13TemplateSubjectSpec | null> = [
    ...GRADE49_BASE_TEMPLATE_SUBJECTS,
    ...extraSubjects,
  ];
  while (combinedSpecs.length < 13) {
    combinedSpecs.push(null);
  }
  const fixed13Specs = combinedSpecs.slice(0, 13);

  let gradedEntriesCount = 0;
  const firstAttemptSubjectResults: Array<number | null> = [];
  const failedFirstSemester: string[] = [];
  const failedSecondSemester: string[] = [];

  const rows: Grade49TemplateRow[] = fixed13Specs.map((spec) => {
    if (!spec) {
      return {
        displayLabel: '',
        subjectKey: null,
        s1Eval1: null,
        s1Midterm: null,
        s1Eval2: null,
        s1Exam60: null,
        s1Result: null,
        s2Eval1: null,
        s2Midterm: null,
        s2Eval2: null,
        s2Exam60: null,
        s2Result: null,
        saSem1Exam: null,
        saSem1Result: null,
        saSem2Exam: null,
        saSem2Result: null,
        saTotalResult: null,
        note: '',
      };
    }

    const rec = getEffectiveDailyRecord(student, spec.subjectKey, dailyRecords);
    const ov = override?.g49Subjects?.[spec.subjectKey];

    const s1Eval1 = rec.kind === 'g49' ? calcGrade49HalfTotal(rec.firstHalf) : null;
    const s1Midterm = rec.kind === 'g49' ? calcGrade49ExamsTotal(rec) : null;
    const s1Eval2 = rec.kind === 'g49' ? calcGrade49HalfTotal(rec.secondHalf) : null;
    const s1Exam60 = rec.kind === 'g49' ? rec.finalExam60 : null;

    if ([s1Eval1, s1Midterm, s1Eval2, s1Exam60].some((v) => v !== null)) {
      gradedEntriesCount += 1;
    }

    // Only compute First Semester Result (/100) once Final Exam (60) is entered
    // so Midterm-only (out of 20) marks are never shown as failing /100 scores.
    const s1Result =
      s1Exam60 !== null
        ? Math.min(
            100,
            Number(((s1Eval1 ?? 0) + (s1Midterm ?? 0) + (s1Eval2 ?? 0) + s1Exam60).toFixed(1))
          )
        : null;

    if (s1Result !== null && s1Result < 50) {
      failedFirstSemester.push(spec.displayLabel);
    }

    const s2Eval1 = typeof ov?.s2Eval1 === 'number' ? ov.s2Eval1 : null;
    const s2Midterm = typeof ov?.s2Midterm === 'number' ? ov.s2Midterm : null;
    const s2Eval2 = typeof ov?.s2Eval2 === 'number' ? ov.s2Eval2 : null;
    const s2Exam60 = typeof ov?.s2Exam60 === 'number' ? ov.s2Exam60 : null;

    const s2Result =
      s2Exam60 !== null
        ? Math.min(
            100,
            Number(((s2Eval1 ?? 0) + (s2Midterm ?? 0) + (s2Eval2 ?? 0) + s2Exam60).toFixed(1))
          )
        : null;

    if (s2Result !== null && s2Result < 50) {
      failedSecondSemester.push(spec.displayLabel);
    }

    const firstAttemptSubjAvg =
      s1Result !== null && s2Result !== null
        ? Number(((s1Result + s2Result) / 2).toFixed(1))
        : null;
    firstAttemptSubjectResults.push(firstAttemptSubjAvg);

    const saSem1Exam = typeof ov?.saSem1Exam === 'number' ? ov.saSem1Exam : null;
    const saSem1Result =
      typeof ov?.saSem1Result === 'number'
        ? ov.saSem1Result
        : saSem1Exam !== null
        ? Math.min(100, Number(((s1Eval1 ?? 0) + (s1Eval2 ?? 0) + saSem1Exam).toFixed(1)))
        : null;

    const saSem2Exam = typeof ov?.saSem2Exam === 'number' ? ov.saSem2Exam : null;
    const saSem2Result =
      typeof ov?.saSem2Result === 'number'
        ? ov.saSem2Result
        : saSem2Exam !== null
        ? Math.min(100, Number(((s2Eval1 ?? 0) + (s2Eval2 ?? 0) + saSem2Exam).toFixed(1)))
        : null;

    const saTotalResult =
      saSem1Result !== null && saSem2Result !== null
        ? Number(((saSem1Result + saSem2Result) / 2).toFixed(1))
        : saSem1Result !== null && s2Result !== null
        ? Number(((saSem1Result + s2Result) / 2).toFixed(1))
        : s1Result !== null && saSem2Result !== null
        ? Number(((s1Result + saSem2Result) / 2).toFixed(1))
        : null;

    return {
      displayLabel: spec.displayLabel,
      subjectKey: spec.subjectKey,
      s1Eval1,
      s1Midterm,
      s1Eval2,
      s1Exam60,
      s1Result,
      s2Eval1,
      s2Midterm,
      s2Eval2,
      s2Exam60,
      s2Result,
      saSem1Exam,
      saSem1Result,
      saSem2Exam,
      saSem2Result,
      saTotalResult,
      note: ov?.note?.trim() || '',
    };
  });

  const activeRows = rows.filter((r) => r.subjectKey !== null);

  const totals = {
    s1Eval1: sumNullable(rows.map((r) => r.s1Eval1)),
    s1Midterm: sumNullable(rows.map((r) => r.s1Midterm)),
    s1Eval2: sumNullable(rows.map((r) => r.s1Eval2)),
    s1Exam60: sumNullable(rows.map((r) => r.s1Exam60)),
    s1Result: sumNullable(rows.map((r) => r.s1Result)),
    s2Eval1: sumNullable(rows.map((r) => r.s2Eval1)),
    s2Midterm: sumNullable(rows.map((r) => r.s2Midterm)),
    s2Eval2: sumNullable(rows.map((r) => r.s2Eval2)),
    s2Exam60: sumNullable(rows.map((r) => r.s2Exam60)),
    s2Result: sumNullable(rows.map((r) => r.s2Result)),
    firstAttemptTotal: sumNullable(firstAttemptSubjectResults),
    saSem1Exam: sumNullable(rows.map((r) => r.saSem1Exam)),
    saSem1Result: sumNullable(rows.map((r) => r.saSem1Result)),
    saSem2Exam: sumNullable(rows.map((r) => r.saSem2Exam)),
    saSem2Result: sumNullable(rows.map((r) => r.saSem2Result)),
    saTotalResult: sumNullable(rows.map((r) => r.saTotalResult)),
  };

  const completedFirstAttempt = activeRows.every(
    (r) => r.s1Result !== null && r.s2Result !== null
  );
  const firstAttemptTotalAvg =
    completedFirstAttempt && totals.firstAttemptTotal !== null && activeRows.length > 0
      ? Number((totals.firstAttemptTotal / activeRows.length).toFixed(1))
      : null;

  const s1AllDone = activeRows.length > 0 && activeRows.every((r) => r.s1Result !== null);
  const s2AllDone = activeRows.length > 0 && activeRows.every((r) => r.s2Result !== null);

  const firstSemesterResultText =
    override?.firstAttemptResult?.trim() ||
    (s1AllDone
      ? failedFirstSemester.length === 0
        ? `Pass (${((totals.s1Result ?? 0) / activeRows.length).toFixed(1)}%)`
        : `Fail (${failedFirstSemester.length} Failed)`
      : '');

  const secondSemesterResultText =
    override?.secondSemesterResult?.trim() ||
    (s2AllDone
      ? failedSecondSemester.length === 0
        ? `Pass (${((totals.s2Result ?? 0) / activeRows.length).toFixed(1)}%)`
        : `Fail (${failedSecondSemester.length} Failed)`
      : '');

  return {
    rows,
    totals,
    firstAttemptTotalAvg,
    firstSemesterResultText,
    addedMarksSem1Text: override?.addedMarksSem1?.trim() || '',
    grantedMarksText: override?.grantedMarks?.trim() || '',
    addedMarksSem2Text: override?.addedMarksSem2?.trim() || '',
    secondSemesterResultText,
    failedFirstSemester,
    failedSecondSemester,
    gradedEntriesCount,
  };
}

export function isReportCardPrimary13(grade: string): boolean {
  return isGrade13(grade);
}
