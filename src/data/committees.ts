/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — Official School Committees System (لجنة)
 * Exam Committee, Checking Committee, Registration Committee, Discipline & Safety Committees.
 * Admin manages committees & assignments; Teachers view & follow their committee duties.
 */

export type CommitteeCategory =
  | 'exam'
  | 'checking'
  | 'registration'
  | 'discipline'
  | 'activities';

export type CommitteeMemberRole = 'Chairperson' | 'Deputy Chair' | 'Secretary' | 'Member';

export interface CommitteeMember {
  teacherId: string;
  teacherName: string;
  role: CommitteeMemberRole;
  responsibilityNote?: string;
}

export interface CommitteeTask {
  id: string;
  titleEn: string;
  titleKu: string;
  titleAr: string;
  dueDate: string;
  completed: boolean;
}

export interface SchoolCommittee {
  id: string;
  category: CommitteeCategory;
  nameEn: string;
  nameKu: string;
  nameAr: string;
  descriptionEn: string;
  descriptionKu: string;
  descriptionAr: string;
  academicYear: string;
  status: 'active' | 'archived';
  visibleToTeachers: boolean;
  meetingSchedule: string;
  members: CommitteeMember[];
  tasks: CommitteeTask[];
  guidelinesEn: string[];
  updatedAt: string;
}

export const COMMITTEES_STORAGE_KEY = 'dasinya_school_committees_v1';

export const COMMITTEE_CATEGORY_LABELS: Record<
  CommitteeCategory,
  { en: string; ku: string; ar: string; color: string }
> = {
  exam: {
    en: 'Exam Committee',
    ku: 'لژنەیا ئەزموونان',
    ar: 'لجنة الامتحانات',
    color: 'from-[#1A1D4E] to-[#0087A5]',
  },
  checking: {
    en: 'Checking & Auditing Committee',
    ku: 'لژنەیا پشکنین و وردبینیێ',
    ar: 'لجنة الفحص والتدقيق',
    color: 'from-[#0087A5] to-[#00A887]',
  },
  registration: {
    en: 'Registration & Admissions Committee',
    ku: 'لژنەیا تۆمارکرنێ',
    ar: 'لجنة التسجيل والقبول',
    color: 'from-[#00A887] to-[#1A1D4E]',
  },
  discipline: {
    en: 'Discipline & Student Affairs Committee',
    ku: 'لژنەیا رەوشت و رێکخستنێ',
    ar: 'لجنة السلوك وشؤون الطلاب',
    color: 'from-[#5B35A8] to-[#1A1D4E]',
  },
  activities: {
    en: 'Activities, Safety & Logistics Committee',
    ku: 'لژنەیا چالاکی و سەلامەتیێ',
    ar: 'لجنة الأنشطة والسلامة',
    color: 'from-[#FF7F2A] to-[#FF5599]',
  },
};

export const SEEDED_COMMITTEES: SchoolCommittee[] = [
  {
    id: 'com-exam-2026',
    category: 'exam',
    nameEn: 'Examination & Hall Supervision Committee',
    nameKu: 'لژنەیا ئەزموونان و چاڤدێریا هۆلان',
    nameAr: 'لجنة الامتحانات والمراقبة',
    descriptionEn:
      'Oversees exam timetable execution, question paper envelope sealing, invigilator duty distribution across Grades 1–9, and make-up sessions.',
    descriptionKu:
      'سەرپەرشتیکرنا جێبەجێکرنا خشتەیێ ئەزموونان، پاراستنا پرسیارێن ئەزموونان، دابەشکرنا چاڤدێرێن هۆلان بۆ پۆلێن ١–٩ و تاقیکردنەوێن تەواوکاری.',
    descriptionAr:
      'الإشراف على تنفيذ جداول الامتحانات، سرية الأسئلة، توزيع المراقبين على القاعات للصفوف ١–٩ وامتحانات الدور الثاني.',
    academicYear: '2026–2027',
    status: 'active',
    visibleToTeachers: true,
    meetingSchedule: 'Sundays • 07:45 AM (Admin Conference Room)',
    members: [
      {
        teacherId: 'T-18',
        teacherName: 'Hakar Zirvan Najm al-Din',
        role: 'Chairperson',
        responsibilityNote: 'Grades 6–9 Exam Coordinator',
      },
      {
        teacherId: 'T-20',
        teacherName: 'Larsa Sulaiman Mirkhail',
        role: 'Deputy Chair',
        responsibilityNote: 'Grades 4–5 Exam Coordinator',
      },
      {
        teacherId: 'T-16',
        teacherName: 'Hiba Obaidullah Noor Mohammed',
        role: 'Member',
        responsibilityNote: 'Grades 1–3 Evaluations Lead',
      },
      {
        teacherId: 'T-11',
        teacherName: 'Shams al-Din Jamal al-Din Kazim',
        role: 'Secretary',
        responsibilityNote: 'Paper Printing & Sealing',
      },
      {
        teacherId: 'T-21',
        teacherName: 'Sharmin Shukri Mohammed',
        role: 'Member',
        responsibilityNote: 'Invigilator Rotation Roster',
      },
    ],
    tasks: [
      {
        id: 't-exam-1',
        titleEn: 'Verify and seal First Semester Final Exam papers (Grades 4–9)',
        titleKu: 'پشتراستکرن و مۆرکرنا پرسیارێن دووماهیا وەرزی (پۆلێن ٤–٩)',
        titleAr: 'تدقيق وختم أسئلة امتحانات نهاية الفصل الأول (الصفوف ٤–٩)',
        dueDate: '2026-12-14',
        completed: true,
      },
      {
        id: 't-exam-2',
        titleEn: 'Assign invigilators & relief monitors for Dec 15–24 sessions',
        titleKu: 'دیارکرنا چاڤدێرێن هۆلێن ئەزموونان بۆ رۆژێن ١٥–٢٤/١٢',
        titleAr: 'توزيع جدول المراقبة والاحتياط لفترة ١٥–٢٤ كانون الأول',
        dueDate: '2026-12-14',
        completed: false,
      },
      {
        id: 't-exam-3',
        titleEn: 'Ensure exam halls seating tags & supplies checklist completed',
        titleKu: 'بەرهەڤکرنا ناڤێن قوتابیان ل سەر مێزێن ئەزموونان',
        titleAr: 'تجهيز أرقام الجلوس ومستلزمات القاعات الامتحانية',
        dueDate: '2026-12-15',
        completed: false,
      },
    ],
    guidelinesEn: [
      'Exam envelopes must be collected from the Principal Office 15 minutes prior to start time (08:15 AM).',
      'Subject teachers verify clarity of printed questions during the first 10 minutes only.',
      'All answer booklets must be counted and signed off before handing over to the Checking Committee.',
    ],
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'com-checking-2026',
    category: 'checking',
    nameEn: 'Checking & Grade Auditing Committee',
    nameKu: 'لژنەیا پشکنین و وردبینییا نمران',
    nameAr: 'لجنة الفحص والتدقيق للدرجات',
    descriptionEn:
      'Audits daily student records, exam grading totals, 40% + 60% additions, and Ministry Report Card accuracy prior to official release.',
    descriptionKu:
      'پشکنین و وردبینییا تۆمارێن رۆژانە، کۆمکرنا نمرێن ئەزموونان (٤٠٪ + ٦٠٪) و پشتراستکرنا کارنامەیێن وەزارەتێ بەری چاپکرنێ.',
    descriptionAr:
      'تدقيق سجلات المتابعة اليومية وجمع درجات الاختبارات (٤٠٪ + ٦٠٪) ومطابقة الشهادات المدرسية الرسمية قبل الإصدار.',
    academicYear: '2026–2027',
    status: 'active',
    visibleToTeachers: true,
    meetingSchedule: 'Daily during Exam Weeks • 12:30 PM',
    members: [
      {
        teacherId: 'T-03',
        teacherName: 'Samah Ali Khurshid',
        role: 'Chairperson',
        responsibilityNote: 'Report Card Final Verification',
      },
      {
        teacherId: 'T-15',
        teacherName: 'Zhin Nizar Yasin',
        role: 'Deputy Chair',
        responsibilityNote: 'Math & Science Addition Audit',
      },
      {
        teacherId: 'T-01',
        teacherName: 'Manar Imad Sadiq',
        role: 'Member',
        responsibilityNote: 'Arabic & Humanities Checking',
      },
      {
        teacherId: 'T-06',
        teacherName: 'Vindar Anwar Mohammed Khalid',
        role: 'Member',
        responsibilityNote: 'Kurdish Scripts Audit',
      },
      {
        teacherId: 'T-14',
        teacherName: 'Fanar Sardar Ahmed',
        role: 'Secretary',
        responsibilityNote: 'Grades 1–3 (/25) Audit Ledger',
      },
    ],
    tasks: [
      {
        id: 't-chk-1',
        titleEn: 'Cross-check Grades 1–3 Evaluation 1–3 totals (/25 each) against teacher sheets',
        titleKu: 'وردبینیکرنا نمرێن هەڵسەنگاندنا ١–٣ یێن پۆلێن ١–٣',
        titleAr: 'مطابقة درجات التقييمات ١–٣ للصفوف ١–٣ مع قوائم المعلمين',
        dueDate: '2026-12-18',
        completed: true,
      },
      {
        id: 't-chk-2',
        titleEn: 'Double-check answer paper summations before entering Final /60 marks',
        titleKu: 'پشکنینا دووەم یا کاغەزێن ئەزموونێ بەری تۆمارکرنا نمرێن ٦٠٪',
        titleAr: 'المراجعة المزدوجة لجمع الدرجات على الدفاتر الامتحانية قبل رصد النهائي (٦٠٪)',
        dueDate: '2026-12-26',
        completed: false,
      },
    ],
    guidelinesEn: [
      'Every marked paper is checked by two committee members (red pen grading + green pen audit signature).',
      'Any 1-mark discrepancy must be logged and countersigned by the Subject Teacher and Committee Chair.',
    ],
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'com-registration-2026',
    category: 'registration',
    nameEn: 'Registration & Student Records Committee',
    nameKu: 'لژنەیا تۆمارکرن و دۆسیێن قوتابیان',
    nameAr: 'لجنة التسجيل وشؤون القبول',
    descriptionEn:
      'Manages student enrollment files, class section placement (1A–9A), transfer documents, and Kurdish/English name accuracy across portals.',
    descriptionKu:
      'بڕێڤەبرنا تۆمارێن قوتابیان، دابەشکرنا پۆلان (1A–9A)، بەلگەنامێن ڤەگوهاستنێ و دروستیا ناڤێن کوردی و ئینگلیزی.',
    descriptionAr:
      'إدارة ملفات تسجيل الطلاب، توزيع الشعب (1A–9A)، وثائق النقل، وتدقيق كتابة الأسماء بالكردية والإنجليزية.',
    academicYear: '2026–2027',
    status: 'active',
    visibleToTeachers: true,
    meetingSchedule: 'Tuesdays • 10:40 AM',
    members: [
      {
        teacherId: 'T-09',
        teacherName: 'Aza Samir Sadiq',
        role: 'Chairperson',
        responsibilityNote: 'Class Placement & Transfers',
      },
      {
        teacherId: 'T-24',
        teacherName: 'Arin Harikar Amin',
        role: 'Secretary',
        responsibilityNote: 'Digital Roster & Portal Sync',
      },
      {
        teacherId: 'T-07',
        teacherName: 'Helz Hussein Mohammed Tahir',
        role: 'Member',
        responsibilityNote: 'Kurdish Name Spelling Verification',
      },
      {
        teacherId: 'T-12',
        teacherName: 'Dalin Sarwar Saeed',
        role: 'Member',
        responsibilityNote: 'Primary Intake Interviews',
      },
    ],
    tasks: [
      {
        id: 't-reg-1',
        titleEn: 'Verify Kurdish & English student full names on Ministry Report Card registry',
        titleKu: 'پشتراستکرنا ناڤێن کوردی و ئینگلیزی بۆ کارنامێن قوتابیان',
        titleAr: 'تدقيق الأسماء الثلاثية الكردية والإنجليزية في سجل الشهادات',
        dueDate: '2026-12-20',
        completed: true,
      },
      {
        id: 't-reg-2',
        titleEn: 'Prepare Semester 2 new student intake assessment schedule',
        titleKu: 'بەرهەڤکرنا خشتەیێ چاڤپێکەفتنا قوتابیێن نوی بۆ وەرزێ دووێ',
        titleAr: 'إعداد جدول مقابلات الطلبة الجدد للفصل الدراسي الثاني',
        dueDate: '2027-01-02',
        completed: false,
      },
    ],
    guidelinesEn: [
      'Confirm mother name and official civil ID spelling before finalizing student class transfers.',
      'Sync all approved section transfers immediately in Class Control.',
    ],
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'com-discipline-2026',
    category: 'discipline',
    nameEn: 'Student Behaviour & Mentoring Committee',
    nameKu: 'لژنەیا رەوشت و چاڤدێریا قوتابیان',
    nameAr: 'لجنة الانضباط والإرشاد التربوي',
    descriptionEn:
      'Coordinates Class Mentors across 1A–9A, tracks monthly behaviour reports, attendance follow-ups, and constructive parent communication.',
    descriptionKu:
      'هەماهەنگیا ڕابەرێن پۆلان (1A–9A)، پێداچوونا راپۆرتێن رەوشتی و پەیوەندیکرنا بەردەوام دگەل دایک و بابان.',
    descriptionAr:
      'تنسيق عمل مرشدي الصفوف (1A–9A)، متابعة تقارير السلوك الشهرية والغياب والتواصل البناء مع أولياء الأمور.',
    academicYear: '2026–2027',
    status: 'active',
    visibleToTeachers: true,
    meetingSchedule: 'Thursdays • 01:20 PM',
    members: [
      {
        teacherId: 'T-23',
        teacherName: 'Cesar Samir Sabri',
        role: 'Chairperson',
        responsibilityNote: 'Grades 4–9 Behaviour Lead',
      },
      {
        teacherId: 'T-22',
        teacherName: 'Isra Ghanim Sadiq',
        role: 'Deputy Chair',
        responsibilityNote: 'Counseling & Primary Mentorship',
      },
      {
        teacherId: 'T-19',
        teacherName: 'Warvin Sherwan Abdullah Tahir',
        role: 'Member',
        responsibilityNote: 'Grade 3 Mentoring Liaison',
      },
      {
        teacherId: 'T-13',
        teacherName: 'Helbin Mustafa Saeed',
        role: 'Member',
        responsibilityNote: 'Grade 1 Attendance Follow-up',
      },
    ],
    tasks: [
      {
        id: 't-dis-1',
        titleEn: 'Complete December Monthly Behaviour Reports for all mentors',
        titleKu: 'تەمامکرنا راپۆرتێن هەیڤا ١٢ یێن رەوشتی ژ لایێ هەمی ڕابەران ڤە',
        titleAr: 'إكمال تقارير السلوك لشهر كانون الأول من قبل جميع مرشدي الصفوف',
        dueDate: '2026-12-24',
        completed: false,
      },
    ],
    guidelinesEn: [
      'Mentors review attendance flags (2+ consecutive absences) weekly and coordinate guardian call.',
    ],
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
  {
    id: 'com-safety-2026',
    category: 'activities',
    nameEn: 'Bus Safety, Health & School Activities Committee',
    nameKu: 'لژنەیا سەلامەتیا پاسان و چالاکیێن قوتابخانێ',
    nameAr: 'لجنة سلامة الحافلات والأنشطة المدرسية',
    descriptionEn:
      'Supervises morning/afternoon bus boarding safety, playground supervision, cafeteria hygiene, and national & seasonal school events.',
    descriptionKu:
      'چاڤدێریا سەلامەتیا سواربوون و داکەفتنا پاسان، گۆڕەپانا قوتابخانێ، پاقژیا کافتریایێ و بیرهاتنێن نەتەوەیی.',
    descriptionAr:
      'الإشراف على سلامة صعود ونزول الحافلات المدرسية، مناوبة الساحة، نظافة المقصف والفعاليات المدرسية.',
    academicYear: '2026–2027',
    status: 'active',
    visibleToTeachers: true,
    meetingSchedule: 'Mondays • 09:30 AM',
    members: [
      {
        teacherId: 'T-25',
        teacherName: 'Ahmed Fuad Ahmed',
        role: 'Chairperson',
        responsibilityNote: 'Bus Departure & Sports Safety',
      },
      {
        teacherId: 'T-26',
        teacherName: 'Payam Hussein Ali',
        role: 'Deputy Chair',
        responsibilityNote: 'Playground & Recess Supervision',
      },
      {
        teacherId: 'T-27',
        teacherName: 'Sipan Sabah Rasool',
        role: 'Member',
        responsibilityNote: 'Campus Events & Art Decor',
      },
      {
        teacherId: 'T-29',
        teacherName: 'Rikar Wasfi Hassan',
        role: 'Member',
        responsibilityNote: 'Morning Assembly & Sound System',
      },
    ],
    tasks: [
      {
        id: 't-saf-1',
        titleEn: 'Inspect afternoon bus boarding duty schedule during exam week early dismissal',
        titleKu: 'رێکخستنا سەرپەرشتیا پاسان ل دەمێ دەرکەفتنا پێشوەخت ل حەفتیا ئەزموونان',
        titleAr: 'متابعة جدول إشراف الحافلات أثناء الانصراف المبكر في أسبوع الامتحانات',
        dueDate: '2026-12-15',
        completed: false,
      },
    ],
    guidelinesEn: [
      'Duty teachers must be at the main bus gate 10 minutes before dismissal bell.',
    ],
    updatedAt: '2026-12-10T09:00:00.000Z',
  },
];

export function loadStoredCommittees(): SchoolCommittee[] {
  try {
    const raw = localStorage.getItem(COMMITTEES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return SEEDED_COMMITTEES;
}

export function saveStoredCommittees(committees: SchoolCommittee[]): void {
  try {
    localStorage.setItem(COMMITTEES_STORAGE_KEY, JSON.stringify(committees));
  } catch (err) {
    console.warn('Could not persist committees:', err);
  }
}
