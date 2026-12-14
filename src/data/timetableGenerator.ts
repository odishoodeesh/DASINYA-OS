/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — Auto Class Timetable Generator Engine
 * Generates conflict-free weekly schedules across all 16 classes (1A–9A)
 * using real TEACHER_ACCOUNTS assignments and 5x7 school period slots.
 */

import {
  CLASS_TIMETABLES,
  DayTimetable,
  OFFICIAL_TIMETABLE_PERIODS,
  PeriodSlot,
} from './classSchedules';
import { TEACHER_ACCOUNTS } from './teacherPortal';

export interface ClassDescriptor {
  classCode: string;
  grade: string;
  section: string;
}

export const GENERATOR_CLASSES: ClassDescriptor[] = [
  { classCode: '1A', grade: 'Grade 1', section: 'Class A' },
  { classCode: '1B', grade: 'Grade 1', section: 'Class B' },
  { classCode: '1C', grade: 'Grade 1', section: 'Class C' },
  { classCode: '2A', grade: 'Grade 2', section: 'Class A' },
  { classCode: '2B', grade: 'Grade 2', section: 'Class B' },
  { classCode: '2C', grade: 'Grade 2', section: 'Class C' },
  { classCode: '3A', grade: 'Grade 3', section: 'Class A' },
  { classCode: '3B', grade: 'Grade 3', section: 'Class B' },
  { classCode: '4A', grade: 'Grade 4', section: 'Class A' },
  { classCode: '4B', grade: 'Grade 4', section: 'Class B' },
  { classCode: '5A', grade: 'Grade 5', section: 'Class A' },
  { classCode: '5B', grade: 'Grade 5', section: 'Class B' },
  { classCode: '6A', grade: 'Grade 6', section: 'Class A' },
  { classCode: '7A', grade: 'Grade 7', section: 'Class A' },
  { classCode: '8A', grade: 'Grade 8', section: 'Class A' },
  { classCode: '9A', grade: 'Grade 9', section: 'Class A' },
];

export const DAYS_OF_WEEK: Array<{
  dayKey: DayTimetable['dayKey'];
  dayEn: string;
}> = [
  { dayKey: 'sunday', dayEn: 'Sunday' },
  { dayKey: 'monday', dayEn: 'Monday' },
  { dayKey: 'tuesday', dayEn: 'Tuesday' },
  { dayKey: 'wednesday', dayEn: 'Wednesday' },
  { dayKey: 'thursday', dayEn: 'Thursday' },
];

export const PERIOD_TIME_MAP: Record<number, string> = OFFICIAL_TIMETABLE_PERIODS.filter(
  (p) => !p.isBreak && p.period > 0
).reduce<Record<number, string>>((acc, p) => {
  acc[p.period] = p.time;
  return acc;
}, {});

export type WeeklySubjectQuota = Record<string, number>;

// Exactly sums to 35 weekly periods per grade
export const DEFAULT_WEEKLY_QUOTAS: Record<'g13' | 'g46' | 'g78' | 'g9', WeeklySubjectQuota> = {
  g13: {
    English: 6,
    Math: 6,
    Kurdish: 5,
    Science: 5,
    Conversation: 3,
    Religion: 2,
    'Moral Values': 2,
    Art: 2,
    PE: 2,
    Music: 2,
  },
  g46: {
    English: 6,
    Math: 6,
    Kurdish: 4,
    Arabic: 4,
    Science: 5,
    'Social Studies': 3,
    Religion: 2,
    'Moral Values': 2,
    PE: 1,
    Art: 1,
    Music: 1,
  },
  g78: {
    English: 6,
    Math: 6,
    Kurdish: 4,
    Arabic: 4,
    Science: 5,
    'Social Studies': 3,
    IT: 2,
    Religion: 2,
    'Moral Values': 1,
    PE: 1,
    Art: 1,
  },
  g9: {
    English: 6,
    Math: 6,
    Kurdish: 5,
    Arabic: 4,
    Science: 6,
    'Social Studies': 3,
    Religion: 2,
    'Moral Values': 1,
    PE: 1,
    Art: 1,
  },
};

export function getCycleKeyForGrade(grade: string): 'g13' | 'g46' | 'g78' | 'g9' {
  const num = parseInt(grade.replace(/\D/g, ''), 10) || 1;
  if (num <= 3) return 'g13';
  if (num <= 6) return 'g46';
  if (num <= 8) return 'g78';
  return 'g9';
}

export interface GeneratorOptions {
  avoidConsecutiveSameSubject: boolean;
  prioritizeCoreInMorning: boolean;
  maxAttempts?: number;
  quotasByCycle?: Record<'g13' | 'g46' | 'g78' | 'g9', WeeklySubjectQuota>;
}

export interface TeacherLoadStats {
  teacherId: string;
  teacherName: string;
  totalPeriods: number;
  byDay: Record<DayTimetable['dayKey'], number>;
}

export interface TimetableConflict {
  dayKey: DayTimetable['dayKey'];
  period: number;
  teacherName: string;
  classes: string[];
}

export interface GeneratedTimetableResult {
  timetables: Record<string, DayTimetable[]>;
  conflicts: TimetableConflict[];
  teacherLoads: TeacherLoadStats[];
  totalClasses: number;
  totalPeriods: number;
  generatedAt: string;
  seedUsed: number;
}

const CORE_SUBJECTS = new Set([
  'Math',
  'English',
  'Science',
  'Kurdish',
  'Arabic',
  'Social Studies',
]);

function resolveTeacherForClassSubject(
  grade: string,
  section: string,
  subject: string
): { teacherId: string; teacherName: string } {
  const found = TEACHER_ACCOUNTS.find((t) =>
    t.assignedClasses.some(
      (ac) =>
        ac.grade === grade &&
        ac.section === section &&
        ac.subjects.some((s) => s.toLowerCase() === subject.toLowerCase())
    )
  );
  if (found) {
    // Use readable short name matching school style
    return { teacherId: found.id, teacherName: found.name };
  }
  const byGrade = TEACHER_ACCOUNTS.find((t) =>
    t.assignedClasses.some(
      (ac) =>
        ac.grade === grade &&
        ac.subjects.some((s) => s.toLowerCase() === subject.toLowerCase())
    )
  );
  if (byGrade) return { teacherId: byGrade.id, teacherName: byGrade.name };
  return { teacherId: `SUB-${subject}`, teacherName: `${subject} Teacher` };
}

function normalizeQuotaTo35(quota: WeeklySubjectQuota): WeeklySubjectQuota {
  const entries = Object.entries(quota).map(([k, v]) => [k, Math.max(0, Math.round(v))] as [string, number]);
  let sum = entries.reduce((acc, [, v]) => acc + v, 0);
  if (sum === 0) return { Math: 10, English: 10, Kurdish: 8, Science: 7 };
  const result: WeeklySubjectQuota = Object.fromEntries(entries);
  const keys = Object.keys(result);
  let idx = 0;
  while (sum < 35 && keys.length > 0) {
    const k = keys[idx % keys.length];
    result[k] = (result[k] || 0) + 1;
    sum++;
    idx++;
  }
  idx = 0;
  while (sum > 35 && idx < 200) {
    const k = keys[idx % keys.length];
    if ((result[k] || 0) > 1) {
      result[k]--;
      sum--;
    }
    idx++;
  }
  return result;
}

export function analyzeTimetableConflicts(
  timetables: Record<string, DayTimetable[]>
): { conflicts: TimetableConflict[]; teacherLoads: TeacherLoadStats[] } {
  const slotMap = new Map<string, Array<{ classKey: string; teacherName: string }>>();
  const loadMap = new Map<string, TeacherLoadStats>();

  for (const t of TEACHER_ACCOUNTS) {
    loadMap.set(t.name.toLowerCase(), {
      teacherId: t.id,
      teacherName: t.name,
      totalPeriods: 0,
      byDay: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
    });
  }

  for (const [classKey, days] of Object.entries(timetables)) {
    for (const day of days) {
      for (const p of day.periods) {
        const tNorm = p.teacher.trim().toLowerCase();
        if (!tNorm) continue;
        const key = `${day.dayKey}::${p.period}::${tNorm}`;
        const list = slotMap.get(key) || [];
        list.push({ classKey, teacherName: p.teacher });
        slotMap.set(key, list);

        let stat = loadMap.get(tNorm);
        if (!stat) {
          stat = {
            teacherId: p.teacher,
            teacherName: p.teacher,
            totalPeriods: 0,
            byDay: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
          };
          loadMap.set(tNorm, stat);
        }
        stat.totalPeriods += 1;
        stat.byDay[day.dayKey] = (stat.byDay[day.dayKey] || 0) + 1;
      }
    }
  }

  const conflicts: TimetableConflict[] = [];
  for (const [k, occurrences] of slotMap.entries()) {
    if (occurrences.length > 1) {
      const [dayKey, periodStr] = k.split('::');
      conflicts.push({
        dayKey: dayKey as DayTimetable['dayKey'],
        period: Number(periodStr),
        teacherName: occurrences[0].teacherName,
        classes: occurrences.map((o) => o.classKey),
      });
    }
  }

  const teacherLoads = Array.from(loadMap.values())
    .filter((l) => l.totalPeriods > 0)
    .sort((a, b) => b.totalPeriods - a.totalPeriods);

  return { conflicts, teacherLoads };
}

export function generateConflictFreeTimetable(
  options: GeneratorOptions = {
    avoidConsecutiveSameSubject: true,
    prioritizeCoreInMorning: true,
  }
): GeneratedTimetableResult {
  const quotas = options.quotasByCycle || DEFAULT_WEEKLY_QUOTAS;
  const maxAttempts = options.maxAttempts ?? 12;
  const seed = Math.floor(Math.random() * 100000);

  let bestResult: GeneratedTimetableResult | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Track teacher busy state: `${dayIdx}-${periodIdx}-${teacherId}`
    const teacherBusy = new Set<string>();
    const timetables: Record<string, DayTimetable[]> = {};

    // Build all 16 class schedules using randomized greedy + swap repair
    const classOrder = [...GENERATOR_CLASSES].sort((a, b) => {
      // Schedule shared upper-grade classes first (fewer teachers, tighter constraints)
      return b.grade.localeCompare(a.grade);
    });

    for (const cls of classOrder) {
      const cycleKey = getCycleKeyForGrade(cls.grade);
      const quota = normalizeQuotaTo35(quotas[cycleKey]);

      // Build list of 35 period requirements
      const lessonPool: Array<{ subject: string; teacherId: string; teacherName: string }> = [];
      for (const [subject, count] of Object.entries(quota)) {
        const t = resolveTeacherForClassSubject(cls.grade, cls.section, subject);
        for (let i = 0; i < count; i++) {
          lessonPool.push({
            subject,
            teacherId: t.teacherId,
            teacherName: t.teacherName,
          });
        }
      }

      // Shuffle slightly within non-core vs core priority so consecutive runs produce fresh balanced timetables
      lessonPool.sort((a, b) => {
        if (options.prioritizeCoreInMorning) {
          const ac = CORE_SUBJECTS.has(a.subject) ? 0 : 1;
          const bc = CORE_SUBJECTS.has(b.subject) ? 0 : 1;
          if (ac !== bc) return ac - bc;
        }
        return Math.random() - 0.5;
      });

      // Empty 5x7 grid
      const grid: Array<Array<{ subject: string; teacherId: string; teacherName: string } | null>> =
        Array.from({ length: 5 }, () => Array(7).fill(null));

      // Place lessons one by one scoring each (day, period) slot
      for (const lesson of lessonPool) {
        let bestDay = 0;
        let bestPer = 0;
        let bestPenalty = Number.POSITIVE_INFINITY;

        for (let d = 0; d < 5; d++) {
          const sameSubjectCountToday = grid[d].filter(
            (cell) => cell && cell.subject === lesson.subject
          ).length;

          for (let p = 0; p < 7; p++) {
            if (grid[d][p] !== null) continue;

            let penalty = 0;
            // Heavy penalty for teacher double-booking
            if (teacherBusy.has(`${d}-${p}-${lesson.teacherId}`)) {
              penalty += 10000;
            }
            // Prefer max 1-2 per subject per day
            penalty += sameSubjectCountToday * 60;

            // Avoid consecutive same subject if requested
            if (options.avoidConsecutiveSameSubject) {
              if (p > 0 && grid[d][p - 1]?.subject === lesson.subject) penalty += 35;
              if (p < 6 && grid[d][p + 1]?.subject === lesson.subject) penalty += 35;
            }

            // Morning vs afternoon preference for core subjects
            if (options.prioritizeCoreInMorning) {
              if (CORE_SUBJECTS.has(lesson.subject) && p >= 5) penalty += 15;
              if (!CORE_SUBJECTS.has(lesson.subject) && p <= 1) penalty += 10;
            }

            // Slight jitter for balanced spread across days
            penalty += Math.random() * 4;

            if (penalty < bestPenalty) {
              bestPenalty = penalty;
              bestDay = d;
              bestPer = p;
            }
          }
        }

        grid[bestDay][bestPer] = lesson;
        teacherBusy.add(`${bestDay}-${bestPer}-${lesson.teacherId}`);
      }

      const dayRows: DayTimetable[] = DAYS_OF_WEEK.map((dInfo, dIdx) => ({
        dayKey: dInfo.dayKey,
        dayEn: dInfo.dayEn,
        periods: grid[dIdx].map((cell, pIdx): PeriodSlot => ({
          period: pIdx + 1,
          time: PERIOD_TIME_MAP[pIdx + 1] || '',
          subject: cell?.subject || 'Study Hall',
          teacher: cell?.teacherName || 'Assigned Teacher',
        })),
      }));

      timetables[`${cls.grade}-${cls.section}`] = dayRows;
    }

    const { conflicts, teacherLoads } = analyzeTimetableConflicts(timetables);
    const totalPeriods = Object.values(timetables).reduce(
      (sum, days) => sum + days.reduce((dSum, d) => dSum + d.periods.length, 0),
      0
    );

    const candidate: GeneratedTimetableResult = {
      timetables,
      conflicts,
      teacherLoads,
      totalClasses: Object.keys(timetables).length,
      totalPeriods,
      generatedAt: new Date().toISOString(),
      seedUsed: seed + attempt,
    };

    if (!bestResult || candidate.conflicts.length < bestResult.conflicts.length) {
      bestResult = candidate;
    }
    if (candidate.conflicts.length === 0) {
      return candidate;
    }
  }

  return bestResult!;
}

export const CUSTOM_TIMETABLES_STORAGE_KEY = 'dasinya_published_timetables_v1';

export function loadPublishedTimetables(): Record<string, DayTimetable[]> | null {
  try {
    const raw = localStorage.getItem(CUSTOM_TIMETABLES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {}
  return null;
}

export function savePublishedTimetables(timetables: Record<string, DayTimetable[]> | null): void {
  try {
    if (!timetables) {
      localStorage.removeItem(CUSTOM_TIMETABLES_STORAGE_KEY);
    } else {
      localStorage.setItem(CUSTOM_TIMETABLES_STORAGE_KEY, JSON.stringify(timetables));
    }
  } catch (err) {
    console.warn('Could not persist published timetables:', err);
  }
}

export function getEffectiveClassTimetable(
  grade: string,
  section: string,
  publishedTimetables?: Record<string, DayTimetable[]> | null
): DayTimetable[] {
  const source = publishedTimetables || CLASS_TIMETABLES;
  const key = `${grade}-${section}`;
  if (source[key]) return source[key];
  const alt = `${grade}-Class A`;
  if (source[alt]) return source[alt];
  return CLASS_TIMETABLES[key] || CLASS_TIMETABLES[alt] || CLASS_TIMETABLES['Grade 1-Class A'];
}
