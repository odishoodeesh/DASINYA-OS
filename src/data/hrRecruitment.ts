/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — HR & Recruitment Data Engine
 * Supports Teacher & Employee Online Applications, CV Upload Metadata,
 * Automated Qualification/Match Screening, and Multi-Criteria Filtering.
 */

export type HrPositionType =
  | 'Teacher'
  | 'Admin / Registrar'
  | 'School Counselor / Mentor'
  | 'IT & Lab Support'
  | 'Bus Driver / Transport'
  | 'Health / Nurse'
  | 'Security / Facility';

export type HrQualification =
  | 'High School'
  | 'Diploma'
  | "Bachelor's Degree"
  | "Master's Degree"
  | 'PhD';

export type HrApplicationStatus =
  | 'new'
  | 'shortlisted'
  | 'interview'
  | 'hired'
  | 'rejected';

export interface HrApplication {
  id: string;
  submittedAt: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  positionType: HrPositionType;
  subjectSpecialty: string;
  gradeCyclePreference: 'All Grades (1-9)' | 'Grades 1-3' | 'Grades 4-9' | 'Non-Teaching';
  yearsExperience: number;
  qualification: HrQualification;
  languages: string[];
  availability: 'Immediate' | 'Within 2 Weeks' | 'Next Semester';
  expectedSalary?: string;
  coverSummary: string;
  cvFileName?: string;
  cvMimeType?: string;
  cvSizeKb?: number;
  cvDataUrl?: string;
  hasCvFile: boolean;
  matchScore: number; // 0..100
  filterFlags: string[];
  aiSummary?: string;
  status: HrApplicationStatus;
  adminNotes?: string;
}

export interface HrFilterCriteria {
  search: string;
  positionType: 'ALL' | HrPositionType;
  subjectSpecialty: string;
  minExperience: number;
  qualification: 'ALL' | HrQualification;
  language: 'ALL' | 'English' | 'Kurdish' | 'Arabic';
  status: 'ALL' | HrApplicationStatus;
  onlyWithCv: boolean;
  minMatchScore: number;
  sortBy: 'match_desc' | 'experience_desc' | 'newest';
}

export const HR_POSITIONS: Array<{
  value: HrPositionType;
  en: string;
  ku: string;
  ar: string;
}> = [
  { value: 'Teacher', en: 'Subject Teacher', ku: 'مامۆستایێ بابەتی', ar: 'معلم / مدرس مادة' },
  { value: 'Admin / Registrar', en: 'Admin / Registrar Staff', ku: 'فەرمانبەرێ کارگێڕیێ', ar: 'موظف إداري / تسجيل' },
  { value: 'School Counselor / Mentor', en: 'School Counselor / Mentor', ku: 'ڕابەرێ قوتابخانێ', ar: 'مرشد تربوي' },
  { value: 'IT & Lab Support', en: 'IT & Lab Support', ku: 'پشتەڤانیا ئایتی و تاقیگەهێ', ar: 'دعم تقنية المعلومات والمختبر' },
  { value: 'Bus Driver / Transport', en: 'Bus Driver / Transport', ku: 'شۆفێرێ پاسا قوتابخانێ', ar: 'سائق حافلة مدرسية' },
  { value: 'Health / Nurse', en: 'School Nurse / Health', ku: 'پەرستار / ساخلەمیا قوتابخانێ', ar: 'ممرض / صحة مدرسية' },
  { value: 'Security / Facility', en: 'Security & Facility Staff', ku: 'ئاسایش و خزمەتگوزاری', ar: 'أمن وخدمات مدرسية' },
];

export const HR_TEACHING_SUBJECTS = [
  'English',
  'Math',
  'Science',
  'Kurdish',
  'Arabic',
  'Social Studies',
  'IT',
  'Religion',
  'Moral Values',
  'Conversation',
  'Art',
  'Music',
  'PE',
  'General / Any',
];

export const HR_QUALIFICATIONS: HrQualification[] = [
  'High School',
  'Diploma',
  "Bachelor's Degree",
  "Master's Degree",
  'PhD',
];

export const HR_STORAGE_KEY = 'dasinya_hr_applications_v1';

const QUAL_RANK: Record<HrQualification, number> = {
  'High School': 1,
  Diploma: 2,
  "Bachelor's Degree": 3,
  "Master's Degree": 4,
  PhD: 5,
};

export function evaluateHrCandidate(
  input: Pick<
    HrApplication,
    | 'positionType'
    | 'subjectSpecialty'
    | 'yearsExperience'
    | 'qualification'
    | 'languages'
    | 'hasCvFile'
    | 'coverSummary'
  >
): { matchScore: number; filterFlags: string[] } {
  let score = 20;
  const flags: string[] = [];

  if (input.hasCvFile) {
    score += 20;
    flags.push('CV Uploaded');
  } else {
    flags.push('No CV Attached');
  }

  const qRank = QUAL_RANK[input.qualification] || 1;
  if (input.positionType === 'Teacher' || input.positionType === 'School Counselor / Mentor') {
    if (qRank >= 4) {
      score += 22;
      flags.push('Advanced Degree');
    } else if (qRank === 3) {
      score += 18;
      flags.push("Bachelor's Verified");
    } else {
      score += 6;
      flags.push('Below Degree Target');
    }
  } else {
    score += Math.min(20, qRank * 5);
  }

  const exp = Math.max(0, Number(input.yearsExperience) || 0);
  if (exp >= 5) {
    score += 20;
    flags.push('5+ Yrs Exp');
  } else if (exp >= 2) {
    score += 14;
    flags.push('2+ Yrs Exp');
  } else if (exp >= 1) {
    score += 8;
    flags.push('1+ Yr Exp');
  } else {
    score += 3;
    flags.push('Entry Level');
  }

  const langs = (input.languages || []).map((l) => l.toLowerCase());
  if (langs.includes('english') && (langs.includes('kurdish') || langs.includes('arabic'))) {
    score += 12;
    flags.push('Bilingual / English');
  } else if (langs.length >= 1) {
    score += 6;
  }

  if ((input.coverSummary || '').trim().length >= 30) {
    score += 6;
  }

  return {
    matchScore: Math.min(100, Math.max(10, score)),
    filterFlags: flags,
  };
}

export function filterHrApplications(
  apps: HrApplication[],
  criteria: HrFilterCriteria
): HrApplication[] {
  const q = criteria.search.trim().toLowerCase();
  const minQualRank =
    criteria.qualification === 'ALL' ? 0 : QUAL_RANK[criteria.qualification] || 0;

  const filtered = apps.filter((app) => {
    if (criteria.positionType !== 'ALL' && app.positionType !== criteria.positionType) {
      return false;
    }
    if (
      criteria.subjectSpecialty !== 'ALL' &&
      criteria.subjectSpecialty.trim() &&
      app.subjectSpecialty.toLowerCase() !== criteria.subjectSpecialty.toLowerCase()
    ) {
      return false;
    }
    if ((app.yearsExperience || 0) < (criteria.minExperience || 0)) {
      return false;
    }
    if (minQualRank > 0 && (QUAL_RANK[app.qualification] || 0) < minQualRank) {
      return false;
    }
    if (
      criteria.language !== 'ALL' &&
      !app.languages.some((l) => l.toLowerCase() === criteria.language.toLowerCase())
    ) {
      return false;
    }
    if (criteria.status !== 'ALL' && app.status !== criteria.status) {
      return false;
    }
    if (criteria.onlyWithCv && !app.hasCvFile) {
      return false;
    }
    if ((app.matchScore || 0) < (criteria.minMatchScore || 0)) {
      return false;
    }
    if (q) {
      const hay = [
        app.fullName,
        app.email,
        app.phone,
        app.city,
        app.positionType,
        app.subjectSpecialty,
        app.qualification,
        app.coverSummary,
        app.cvFileName || '',
        app.aiSummary || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (criteria.sortBy === 'match_desc') {
      return (b.matchScore || 0) - (a.matchScore || 0);
    }
    if (criteria.sortBy === 'experience_desc') {
      return (b.yearsExperience || 0) - (a.yearsExperience || 0);
    }
    return b.submittedAt.localeCompare(a.submittedAt);
  });
}

export function loadStoredHrApplications(): HrApplication[] {
  try {
    const raw = localStorage.getItem(HR_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function saveStoredHrApplications(apps: HrApplication[]): void {
  try {
    localStorage.setItem(HR_STORAGE_KEY, JSON.stringify(apps));
  } catch (err) {
    console.warn('Could not cache HR applications:', err);
  }
}
