/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Dasinya Private School — HR & Recruitment Section
 * 1. Public Online Application Form (Teachers & Employees + CV Upload + Auto Screening)
 * 2. Admin Recruitment & Candidate Filtering Workbench (Multi-filter, CV download, Status, AI CV Review)
 */

import React, { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  HR_POSITIONS,
  HR_QUALIFICATIONS,
  HR_TEACHING_SUBJECTS,
  HrApplication,
  HrApplicationStatus,
  HrFilterCriteria,
  HrPositionType,
  HrQualification,
  evaluateHrCandidate,
  filterHrApplications,
  loadStoredHrApplications,
  saveStoredHrApplications,
} from '../data/hrRecruitment';
import { Language } from '../lib/translations';
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Download,
  FileText,
  Filter,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = typeof reader.result === 'string' ? reader.result : '';
      const idx = s.indexOf(',');
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    reader.onerror = () => reject(new Error('Could not read CV file.'));
    reader.readAsDataURL(file);
  });
}

async function safeParseJsonResponse<T>(resp: Response): Promise<{ parsed: T | null; rawText: string }> {
  const rawText = await resp.text().catch(() => '');
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { parsed: null, rawText };
  }
  try {
    return { parsed: JSON.parse(trimmed) as T, rawText };
  } catch {
    return { parsed: null, rawText };
  }
}

// ============================================================================
// 1. PUBLIC HR ONLINE APPLICATION PORTAL (TEACHERS & EMPLOYEES + CV UPLOAD)
// ============================================================================

interface PublicHrApplicationViewProps {
  language: Language;
  isRtl: boolean;
  onSubmitted?: (app: HrApplication) => void;
  onBackToLogin?: () => void;
}

export const PublicHrApplicationView: React.FC<PublicHrApplicationViewProps> = ({
  language,
  isRtl,
  onSubmitted,
  onBackToLogin,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Duhok');
  const [positionType, setPositionType] = useState<HrPositionType>('Teacher');
  const [subjectSpecialty, setSubjectSpecialty] = useState('English');
  const [gradeCyclePreference, setGradeCyclePreference] =
    useState<HrApplication['gradeCyclePreference']>('All Grades (1-9)');
  const [yearsExperience, setYearsExperience] = useState<number>(2);
  const [qualification, setQualification] =
    useState<HrQualification>("Bachelor's Degree");
  const [languages, setLanguages] = useState<string[]>(['Kurdish', 'English']);
  const [availability, setAvailability] =
    useState<HrApplication['availability']>('Immediate');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [coverSummary, setCoverSummary] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receiptApp, setReceiptApp] = useState<HrApplication | null>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);

  const isTeacherRole =
    positionType === 'Teacher' || positionType === 'School Counselor / Mentor';

  const liveFitPreview = useMemo(
    () =>
      evaluateHrCandidate({
        positionType,
        subjectSpecialty: isTeacherRole ? subjectSpecialty : positionType,
        yearsExperience,
        qualification,
        languages,
        hasCvFile: Boolean(cvFile),
        coverSummary,
      }),
    [
      positionType,
      isTeacherRole,
      subjectSpecialty,
      yearsExperience,
      qualification,
      languages,
      cvFile,
      coverSummary,
    ]
  );

  const toggleLanguage = (langLabel: string) => {
    setLanguages((prev) =>
      prev.includes(langLabel)
        ? prev.filter((l) => l !== langLabel)
        : [...prev, langLabel]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setErrorMsg('Please fill in your Full Name, Email, and Phone Number.');
      return;
    }
    if (!cvFile) {
      setErrorMsg('Please upload your CV (PDF, Word document, or image).');
      return;
    }
    if (cvFile.size > 10 * 1024 * 1024) {
      setErrorMsg('CV file exceeds the 10 MB limit. Please upload a smaller file.');
      return;
    }

    setSubmitting(true);
    try {
      const cvBase64 = await readFileAsBase64(cvFile);
      const payload = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim() || 'Duhok',
        positionType,
        subjectSpecialty: isTeacherRole ? subjectSpecialty : positionType,
        gradeCyclePreference: isTeacherRole ? gradeCyclePreference : 'Non-Teaching',
        yearsExperience: Number(yearsExperience) || 0,
        qualification,
        languages: languages.length > 0 ? languages : ['Kurdish'],
        availability,
        expectedSalary: expectedSalary.trim(),
        coverSummary: coverSummary.trim(),
        cvFileName: cvFile.name,
        cvMimeType: cvFile.type || 'application/octet-stream',
        cvSizeKb: Math.max(1, Math.round(cvFile.size / 1024)),
        cvBase64,
      };

      let savedApp: HrApplication | null = null;
      let shouldFallbackLocal = false;

      try {
        const resp = await fetch('/api/hr-applications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (resp.status === 413) {
          throw new Error(
            'CV file is too large for the upload limit. Please compress or upload a CV under 5 MB.'
          );
        }

        const { parsed } = await safeParseJsonResponse<{
          ok?: boolean;
          application?: HrApplication;
          error?: string;
        }>(resp);

        if (resp.ok && parsed?.ok && parsed.application) {
          savedApp = parsed.application;
        } else if (parsed?.error) {
          throw new Error(parsed.error);
        } else if (resp.status === 404 || resp.status === 405 || resp.status >= 500 || !parsed) {
          // Proxy / static build / pre-restart empty response: persist locally instead of crashing
          shouldFallbackLocal = true;
        } else {
          throw new Error(`Failed to submit HR application (HTTP ${resp.status}).`);
        }
      } catch (networkOrHttpErr) {
        if (
          networkOrHttpErr instanceof TypeError ||
          (networkOrHttpErr instanceof Error &&
            networkOrHttpErr.message.toLowerCase().includes('fetch'))
        ) {
          shouldFallbackLocal = true;
        } else if (!shouldFallbackLocal) {
          throw networkOrHttpErr;
        }
      }

      if (!savedApp && shouldFallbackLocal) {
        const localEval = evaluateHrCandidate({
          positionType,
          subjectSpecialty: payload.subjectSpecialty,
          yearsExperience: payload.yearsExperience,
          qualification,
          languages: payload.languages,
          hasCvFile: true,
          coverSummary: payload.coverSummary,
        });
        const localApp: HrApplication = {
          id: `HR-${Date.now().toString(36).toUpperCase()}-LOC`,
          submittedAt: new Date().toISOString(),
          fullName: payload.fullName,
          email: payload.email,
          phone: payload.phone,
          city: payload.city,
          positionType,
          subjectSpecialty: payload.subjectSpecialty,
          gradeCyclePreference,
          yearsExperience: payload.yearsExperience,
          qualification,
          languages: payload.languages,
          availability,
          expectedSalary: payload.expectedSalary || undefined,
          coverSummary: payload.coverSummary,
          cvFileName: cvFile.name,
          cvMimeType: payload.cvMimeType,
          cvSizeKb: payload.cvSizeKb,
          cvDataUrl:
            cvFile.size <= 1.5 * 1024 * 1024
              ? `data:${payload.cvMimeType};base64,${cvBase64}`
              : undefined,
          hasCvFile: true,
          matchScore: localEval.matchScore,
          filterFlags: localEval.filterFlags,
          status: 'new',
        };
        const existing = loadStoredHrApplications();
        saveStoredHrApplications([localApp, ...existing]);
        savedApp = localApp;
      }

      if (!savedApp) {
        throw new Error('Failed to submit HR application.');
      }

      setReceiptApp(savedApp);
      if (onSubmitted) onSubmitted(savedApp);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit application right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (receiptApp) {
    return (
      <div className="bg-white border border-[#E1E9FF] rounded-3xl p-6 sm:p-8 shadow-[0_12px_32px_rgba(0,135,165,0.08)] max-w-2xl mx-auto text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="space-y-1.5">
          <span className="inline-block px-3 py-1 rounded-full bg-[#EEF0FF] text-[#1A1D4E] font-mono text-xs font-extrabold">
            Application ID: {receiptApp.id}
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-[#1A1D4E]">
            {language === 'ku'
              ? 'داخوازیناما تە ب سەرکەفتی هاتە هنارتن!'
              : language === 'ar'
              ? 'تم استلام طلب التوظيف بنجاح!'
              : 'Application & CV Submitted Successfully!'}
          </h3>
          <p className="text-xs sm:text-sm text-[#6B70A6] max-w-md mx-auto">
            Thank you, <strong className="text-[#1A1D4E]">{receiptApp.fullName}</strong>. Your
            profile and CV (<strong>{receiptApp.cvFileName}</strong>) have been received by the
            Dasinya HR Recruitment Office for <strong>{receiptApp.positionType}</strong>
            {receiptApp.positionType === 'Teacher' ? ` (${receiptApp.subjectSpecialty})` : ''}.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 bg-[#F8FAFF] border border-[#E1E9FF] rounded-2xl p-4 text-left">
          <div>
            <div className="text-[10px] font-bold text-[#6B70A6] uppercase">Fit Score</div>
            <div className="text-base font-black text-[#00A887]">{receiptApp.matchScore}%</div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-[#6B70A6] uppercase">Experience</div>
            <div className="text-base font-black text-[#1A1D4E]">
              {receiptApp.yearsExperience} yrs
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold text-[#6B70A6] uppercase">Status</div>
            <div className="text-base font-black text-[#0087A5] uppercase">
              {receiptApp.status}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setReceiptApp(null);
              setFullName('');
              setEmail('');
              setPhone('');
              setCoverSummary('');
              setCvFile(null);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#0087A5] text-white text-xs font-extrabold cursor-pointer"
          >
            Submit Another Application
          </button>
          {onBackToLogin && (
            <button
              type="button"
              onClick={onBackToLogin}
              className="px-4 py-2.5 rounded-xl bg-[#EEF0FF] text-[#1A1D4E] text-xs font-extrabold cursor-pointer"
            >
              Back to School Portals
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-full max-w-3xl mx-auto bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-8 shadow-[0_12px_32px_rgba(0,135,165,0.08)] space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E1E9FF]">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF7F2A] to-[#1A1D4E] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-[#1A1D4E]">
              {language === 'ku'
                ? 'پۆڕتاڵێ دامەزراندنێ و پێشکەشکرنا CV'
                : language === 'ar'
                ? 'بوابة التوظيف والتقديم الإلكتروني (HR)'
                : 'Dasinya HR & Careers — Online Application'}
            </h3>
            <p className="text-xs text-[#6B70A6]">
              {language === 'ku'
                ? 'فۆرما ئۆنلاین پڕبکە بۆ پۆستێن مامۆستا یان فەرمانبەرێن قوتابخانێ و CV یا خۆ باربکە.'
                : language === 'ar'
                ? 'قدم كمعلم أو موظف إداري عبر تعبئة الاستمارة الإلكترونية وإرفاق السيرة الذاتية (CV).'
                : 'Apply as a Subject Teacher or School Staff Member by completing this form and uploading your CV.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1 rounded-full bg-[#E6FAF6] border border-[#B6EADF] text-[#00876A] text-xs font-extrabold">
            Auto Screening: {liveFitPreview.matchScore}%
          </span>
          {onBackToLogin && (
            <button
              type="button"
              onClick={onBackToLogin}
              className="px-3 py-1.5 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] text-[#1A1D4E] text-xs font-bold cursor-pointer"
            >
              Back
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Role Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-extrabold text-[#1A1D4E]">
            Applying For Position *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {HR_POSITIONS.map((pos) => {
              const active = positionType === pos.value;
              return (
                <button
                  key={pos.value}
                  type="button"
                  onClick={() => setPositionType(pos.value)}
                  className={`p-2.5 rounded-2xl border text-left text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1A1D4E] text-white border-[#1A1D4E] shadow-xs'
                      : 'bg-[#F8FAFF] text-[#454A87] border-[#E1E9FF] hover:border-[#0087A5]'
                  }`}
                >
                  {language === 'ku' ? pos.ku : language === 'ar' ? pos.ar : pos.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Contact & Personal Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Shilan Azad Mohammed"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-semibold text-[#1A1D4E] focus:outline-none focus:border-[#0087A5]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="applicant@email.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-semibold text-[#1A1D4E] focus:outline-none focus:border-[#0087A5]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">Phone Number *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0750 XXX XXXX"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-semibold text-[#1A1D4E] focus:outline-none focus:border-[#0087A5]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">City / District</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Duhok"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-semibold text-[#1A1D4E] focus:outline-none focus:border-[#0087A5]"
            />
          </div>
        </div>

        {/* Teacher-Specific & Academic Credentials */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F8FAFF] border border-[#E1E9FF] p-4 rounded-2xl">
          {isTeacherRole && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#454A87] mb-1">
                  Subject Specialty
                </label>
                <select
                  value={subjectSpecialty}
                  onChange={(e) => setSubjectSpecialty(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
                >
                  {HR_TEACHING_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#454A87] mb-1">
                  Preferred Grades
                </label>
                <select
                  value={gradeCyclePreference}
                  onChange={(e) =>
                    setGradeCyclePreference(
                      e.target.value as HrApplication['gradeCyclePreference']
                    )
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
                >
                  <option value="All Grades (1-9)">All Grades (1–9)</option>
                  <option value="Grades 1-3">Grades 1–3 (Primary)</option>
                  <option value="Grades 4-9">Grades 4–9 (Upper Basic)</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">
              Highest Qualification
            </label>
            <select
              value={qualification}
              onChange={(e) => setQualification(e.target.value as HrQualification)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              {HR_QUALIFICATIONS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">
              Years of Experience
            </label>
            <input
              type="number"
              min={0}
              max={45}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D8E1FF] bg-white text-xs font-mono font-bold text-[#1A1D4E]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">Availability</label>
            <select
              value={availability}
              onChange={(e) =>
                setAvailability(e.target.value as HrApplication['availability'])
              }
              className="w-full px-3 py-2.5 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value="Immediate">Immediate</option>
              <option value="Within 2 Weeks">Within 2 Weeks</option>
              <option value="Next Semester">Next Semester</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">
              Languages Spoken
            </label>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['Kurdish', 'English', 'Arabic'].map((lang) => {
                const active = languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      active
                        ? 'bg-[#0087A5] text-white border-[#0087A5]'
                        : 'bg-white text-[#454A87] border-[#D8E1FF]'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cover Summary & Expected Salary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#454A87] mb-1">
              Teaching / Work Experience Summary
            </label>
            <textarea
              rows={3}
              value={coverSummary}
              onChange={(e) => setCoverSummary(e.target.value)}
              placeholder="Briefly describe your previous schools, classroom skills, certifications, or driving/admin experience..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-medium text-[#1A1D4E] focus:outline-none focus:border-[#0087A5]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#454A87] mb-1">
              Expected Monthly Salary (Optional)
            </label>
            <input
              type="text"
              value={expectedSalary}
              onChange={(e) => setExpectedSalary(e.target.value)}
              placeholder="e.g., Negotiable / IQD"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8E1FF] bg-[#F8FAFF] text-xs font-semibold text-[#1A1D4E] focus:outline-none focus:border-[#0087A5]"
            />
          </div>
        </div>

        {/* CV Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-extrabold text-[#1A1D4E]">
            Upload CV / Resume (PDF, DOC, DOCX, Image — Max 10MB) *
          </label>
          <input
            ref={cvInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt,image/*"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setCvFile(f);
              setErrorMsg(null);
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => cvInputRef.current?.click()}
            className="w-full border-2 border-dashed border-[#B9C5F5] hover:border-[#0087A5] rounded-2xl bg-[#F8FAFF] hover:bg-[#F0F8FA] transition-all p-5 flex flex-col sm:flex-row items-center justify-center gap-3 cursor-pointer"
          >
            <Upload className="w-6 h-6 text-[#0087A5] shrink-0" />
            <div className="text-center sm:text-left">
              <div className="text-xs font-extrabold text-[#1A1D4E]">
                {cvFile ? cvFile.name : 'Click to attach your CV file'}
              </div>
              <div className="text-[11px] text-[#6B70A6]">
                {cvFile
                  ? `${Math.max(1, Math.round(cvFile.size / 1024))} KB • Ready to upload`
                  : 'Accepted formats: .pdf, .doc, .docx, .png, .jpg, .txt'}
              </div>
            </div>
            {cvFile && (
              <span
                onClick={(ev) => {
                  ev.stopPropagation();
                  setCvFile(null);
                  if (cvInputRef.current) cvInputRef.current.value = '';
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-bold hover:bg-rose-100"
              >
                Remove
              </span>
            )}
          </button>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#0087A5] to-[#1A1D4E] hover:opacity-95 text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Uploading CV &amp; Screening Application...</span>
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" />
              <span>Submit Application &amp; CV</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// 2. ADMIN HR & CANDIDATE FILTERING WORKBENCH
// ============================================================================

interface HrAdminDashboardViewProps {
  applications: HrApplication[];
  onRefresh: () => void;
  onUpdateApplication: (id: string, patch: Partial<HrApplication>) => Promise<void>;
  onDeleteApplication: (id: string) => Promise<void>;
  onOpenPublicFormModal?: () => void;
  language: Language;
}

export const HrAdminDashboardView: React.FC<HrAdminDashboardViewProps> = ({
  applications,
  onRefresh,
  onUpdateApplication,
  onDeleteApplication,
  language,
}) => {
  const [filters, setFilters] = useState<HrFilterCriteria>({
    search: '',
    positionType: 'ALL',
    subjectSpecialty: 'ALL',
    minExperience: 0,
    qualification: 'ALL',
    language: 'ALL',
    status: 'ALL',
    onlyWithCv: false,
    minMatchScore: 0,
    sortBy: 'match_desc',
  });
  const [showPublicModal, setShowPublicModal] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [screeningId, setScreeningId] = useState<string | null>(null);
  const [screenError, setScreenError] = useState<string | null>(null);

  const filteredApps = useMemo(
    () => filterHrApplications(applications, filters),
    [applications, filters]
  );

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  const stats = useMemo(() => {
    const teachers = applications.filter((a) => a.positionType === 'Teacher').length;
    const shortlisted = applications.filter(
      (a) => a.status === 'shortlisted' || a.status === 'interview'
    ).length;
    const hired = applications.filter((a) => a.status === 'hired').length;
    return { total: applications.length, teachers, shortlisted, hired };
  }, [applications]);

  const handleExportFilteredExcel = () => {
    const rows = filteredApps.map((a, i) => ({
      '#': i + 1,
      ID: a.id,
      Name: a.fullName,
      Position: a.positionType,
      Specialty: a.subjectSpecialty,
      Qualification: a.qualification,
      'Experience (Yrs)': a.yearsExperience,
      Languages: a.languages.join(', '),
      'Match Score %': a.matchScore,
      Status: a.status.toUpperCase(),
      'CV Attached': a.hasCvFile ? a.cvFileName || 'Yes' : 'No',
      Email: a.email,
      Phone: a.phone,
      City: a.city,
      Submitted: a.submittedAt.slice(0, 10),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'HR_Candidates');
    XLSX.writeFile(wb, `Dasinya_HR_Candidates_${filteredApps.length}.xlsx`);
  };

  const handleRunAiScreen = async (app: HrApplication) => {
    setScreeningId(app.id);
    setScreenError(null);
    try {
      const resp = await fetch(`/api/hr-applications/${encodeURIComponent(app.id)}/ai-screen`, {
        method: 'POST',
      });
      const { parsed } = await safeParseJsonResponse<{
        ok?: boolean;
        application?: HrApplication;
        error?: string;
      }>(resp);
      if (!resp.ok || !parsed?.ok || !parsed.application) {
        throw new Error(
          parsed?.error || `AI CV analysis unavailable right now (HTTP ${resp.status}).`
        );
      }
      await onUpdateApplication(app.id, {
        aiSummary: parsed.application.aiSummary,
        matchScore: parsed.application.matchScore,
        filterFlags: parsed.application.filterFlags,
      });
    } catch (err) {
      setScreenError(err instanceof Error ? err.message : 'Could not analyze CV.');
    } finally {
      setScreeningId(null);
    }
  };

  const statusBadgeStyle = (st: HrApplicationStatus) => {
    switch (st) {
      case 'shortlisted':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'interview':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'hired':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Header */}
      <div className="bg-white border border-[#E1E9FF] rounded-3xl p-5 sm:p-6 shadow-[0_6px_22px_rgba(0,135,165,0.06)] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF7F2A] to-[#1A1D4E] text-white flex items-center justify-center shrink-0">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[#1A1D4E]">
                HR Recruitment &amp; Candidate Screening Center
              </h3>
              <p className="text-xs text-[#6B70A6] mt-0.5">
                Filter teacher &amp; employee applicants by role, subject, degree, experience, language, CV attachment, and automatic fit score.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPublicModal(true)}
              className="px-3.5 py-2 rounded-xl bg-[#0087A5] hover:bg-[#00738D] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Add / Open Applicant Form</span>
            </button>
            <button
              type="button"
              onClick={handleExportFilteredExcel}
              disabled={filteredApps.length === 0}
              className="px-3.5 py-2 rounded-xl bg-[#00A887] hover:bg-[#008F72] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Filtered ({filteredApps.length})</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-[#F8FAFF] border border-[#E1E9FF]">
            <div className="text-[11px] font-bold text-[#6B70A6]">Total Applications</div>
            <div className="text-2xl font-black text-[#1A1D4E] mt-0.5">{stats.total}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F0F8FA] border border-[#C8E5EC]">
            <div className="text-[11px] font-bold text-[#0087A5]">Teacher Candidates</div>
            <div className="text-2xl font-black text-[#1A1D4E] mt-0.5">{stats.teachers}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200">
            <div className="text-[11px] font-bold text-purple-800">Shortlisted / Interview</div>
            <div className="text-2xl font-black text-purple-950 mt-0.5">{stats.shortlisted}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
            <div className="text-[11px] font-bold text-emerald-700">Hired</div>
            <div className="text-2xl font-black text-emerald-950 mt-0.5">{stats.hired}</div>
          </div>
        </div>

        {/* Multi-Criteria Filter Bar */}
        <div className="bg-[#F8FAFF] border border-[#E1E9FF] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#1A1D4E] flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-[#0087A5]" />
              <span>Filter Results ({filteredApps.length} of {applications.length})</span>
            </span>
            <button
              type="button"
              onClick={() =>
                setFilters({
                  search: '',
                  positionType: 'ALL',
                  subjectSpecialty: 'ALL',
                  minExperience: 0,
                  qualification: 'ALL',
                  language: 'ALL',
                  status: 'ALL',
                  onlyWithCv: false,
                  minMatchScore: 0,
                  sortBy: 'match_desc',
                })
              }
              className="text-[11px] font-bold text-[#0087A5] hover:underline cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B70A6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                placeholder="Search name, subject, city, CV..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-semibold text-[#1A1D4E]"
              />
            </div>

            <select
              value={filters.positionType}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  positionType: e.target.value as HrFilterCriteria['positionType'],
                }))
              }
              className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value="ALL">All Positions (Teachers &amp; Staff)</option>
              {HR_POSITIONS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.en}
                </option>
              ))}
            </select>

            <select
              value={filters.subjectSpecialty}
              onChange={(e) =>
                setFilters((f) => ({ ...f, subjectSpecialty: e.target.value }))
              }
              className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value="ALL">All Specialties / Subjects</option>
              {HR_TEACHING_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  status: e.target.value as HrFilterCriteria['status'],
                }))
              }
              className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value="ALL">All Statuses</option>
              <option value="new">New</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="interview">Interview</option>
              <option value="hired">Hired</option>
              <option value="rejected">Filtered Out / Rejected</option>
            </select>

            <select
              value={filters.qualification}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  qualification: e.target.value as HrFilterCriteria['qualification'],
                }))
              }
              className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value="ALL">Min Qualification: Any</option>
              {HR_QUALIFICATIONS.map((q) => (
                <option key={q} value={q}>
                  {q}+
                </option>
              ))}
            </select>

            <select
              value={filters.minExperience}
              onChange={(e) =>
                setFilters((f) => ({ ...f, minExperience: Number(e.target.value) }))
              }
              className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value={0}>Experience: Any (0+ yrs)</option>
              <option value={1}>1+ Years Experience</option>
              <option value={2}>2+ Years Experience</option>
              <option value={3}>3+ Years Experience</option>
              <option value={5}>5+ Years Experience</option>
            </select>

            <select
              value={filters.minMatchScore}
              onChange={(e) =>
                setFilters((f) => ({ ...f, minMatchScore: Number(e.target.value) }))
              }
              className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value={0}>Fit Score: Show All</option>
              <option value={50}>50%+ Strong Candidates</option>
              <option value={70}>70%+ Top Matches Only</option>
              <option value={80}>80%+ Exceptional Fit</option>
            </select>

            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  sortBy: e.target.value as HrFilterCriteria['sortBy'],
                }))
              }
              className="px-3 py-2 rounded-xl border border-[#D8E1FF] bg-white text-xs font-bold text-[#1A1D4E]"
            >
              <option value="match_desc">Sort: Highest Match Score</option>
              <option value="experience_desc">Sort: Most Experience</option>
              <option value="newest">Sort: Newest First</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1A1D4E] cursor-pointer">
              <input
                type="checkbox"
                checked={filters.onlyWithCv}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, onlyWithCv: e.target.checked }))
                }
                className="rounded accent-[#0087A5]"
              />
              <span>Only show applicants with CV uploaded</span>
            </label>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-[#454A87]">Language:</span>
              {(['ALL', 'English', 'Kurdish', 'Arabic'] as const).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, language: lng }))}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    filters.language === lng
                      ? 'bg-[#1A1D4E] text-white'
                      : 'bg-white text-[#454A87] border border-[#D8E1FF]'
                  }`}
                >
                  {lng}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {screenError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between">
          <span>{screenError}</span>
          <button
            type="button"
            onClick={() => setScreenError(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Results Table */}
      <div className="bg-white border border-[#E1E9FF] rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs border-collapse">
            <thead className="bg-[#F0F8FA] border-b border-[#C8E5EC] text-[#0D2D35] font-extrabold">
              <tr>
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-3">Role &amp; Specialty</th>
                <th className="py-3 px-3">Qualification &amp; Exp</th>
                <th className="py-3 px-3 text-center">Fit Score</th>
                <th className="py-3 px-3">CV File</th>
                <th className="py-3 px-3">Pipeline Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E1E9FF]">
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#6B70A6]">
                    No candidates match your current filter criteria. Try lowering the minimum experience or fit score.
                  </td>
                </tr>
              ) : (
                filteredApps.map((app) => (
                  <tr
                    key={app.id}
                    className={`hover:bg-[#F5F7FF] transition-colors ${
                      app.status === 'rejected' ? 'opacity-65' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setSelectedAppId(app.id)}
                        className="text-left group cursor-pointer"
                      >
                        <div className="font-black text-[#1A1D4E] group-hover:text-[#0087A5]">
                          {app.fullName}
                        </div>
                        <div className="text-[11px] text-[#6B70A6] flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {app.email}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {app.phone}
                          </span>
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-extrabold text-[#1A1D4E] block">
                        {app.positionType}
                      </span>
                      <span className="text-[11px] text-[#0087A5] font-semibold">
                        {app.subjectSpecialty} • {app.gradeCyclePreference}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-[#1A1D4E]">{app.qualification}</div>
                      <div className="text-[11px] text-[#6B70A6]">
                        {app.yearsExperience} yrs • {app.languages.join(', ')}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-mono font-black text-xs border ${
                          app.matchScore >= 75
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : app.matchScore >= 55
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {app.matchScore}%
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {app.hasCvFile ? (
                        <a
                          href={app.cvDataUrl || `/api/hr-applications/${encodeURIComponent(app.id)}/cv`}
                          download={app.cvFileName || 'candidate-cv'}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#EEF0FF] hover:bg-[#D8E1FF] text-[#1A1D4E] text-[11px] font-bold"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#0087A5]" />
                          <span className="max-w-[110px] truncate">
                            {app.cvFileName || 'Download CV'}
                          </span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">No file</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <select
                        value={app.status}
                        onChange={(e) =>
                          onUpdateApplication(app.id, {
                            status: e.target.value as HrApplicationStatus,
                          })
                        }
                        className={`px-2.5 py-1 rounded-xl border text-[11px] font-extrabold cursor-pointer ${statusBadgeStyle(
                          app.status
                        )}`}
                      >
                        <option value="new">New</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="interview">Interview</option>
                        <option value="hired">Hired</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {app.hasCvFile && (
                        <button
                          type="button"
                          onClick={() => handleRunAiScreen(app)}
                          disabled={screeningId === app.id}
                          className="p-1.5 rounded-lg bg-[#F3EEFF] hover:bg-[#E4D9FF] text-[#5B35A8] mr-1 cursor-pointer disabled:opacity-50"
                          title="Analyze CV with AI"
                        >
                          {screeningId === app.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedAppId(app.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#0087A5] text-white text-[11px] font-bold mr-1 cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteApplication(app.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete application"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Candidate Detail Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1D4E]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedAppId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E1E9FF] rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E1E9FF]">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-lg font-black text-[#1A1D4E]">
                    {selectedApp.fullName}
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black">
                    Fit {selectedApp.matchScore}%
                  </span>
                </div>
                <p className="text-xs text-[#0087A5] font-bold mt-0.5">
                  {selectedApp.positionType} — {selectedApp.subjectSpecialty} (
                  {selectedApp.gradeCyclePreference})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                className="p-2 rounded-xl bg-[#F5F6FF] hover:bg-[#E1E9FF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-[#F8FAFF] p-3.5 rounded-2xl border border-[#E1E9FF]">
              <div>
                <span className="text-[#6B70A6] block text-[10px] font-bold">Phone</span>
                <span className="font-bold text-[#1A1D4E]">{selectedApp.phone}</span>
              </div>
              <div>
                <span className="text-[#6B70A6] block text-[10px] font-bold">Email</span>
                <span className="font-bold text-[#1A1D4E] break-all">{selectedApp.email}</span>
              </div>
              <div>
                <span className="text-[#6B70A6] block text-[10px] font-bold">City</span>
                <span className="font-bold text-[#1A1D4E] inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {selectedApp.city}
                </span>
              </div>
              <div>
                <span className="text-[#6B70A6] block text-[10px] font-bold">
                  Qualification
                </span>
                <span className="font-bold text-[#1A1D4E]">
                  <GraduationCap className="w-3 h-3 inline mr-1" />
                  {selectedApp.qualification}
                </span>
              </div>
              <div>
                <span className="text-[#6B70A6] block text-[10px] font-bold">Experience</span>
                <span className="font-bold text-[#1A1D4E]">
                  {selectedApp.yearsExperience} Years
                </span>
              </div>
              <div>
                <span className="text-[#6B70A6] block text-[10px] font-bold">Availability</span>
                <span className="font-bold text-[#1A1D4E]">{selectedApp.availability}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-[#1A1D4E]">
                Candidate Experience Summary
              </div>
              <p className="text-xs text-[#454A87] bg-[#F8FAFF] p-3.5 rounded-2xl border border-[#E1E9FF] whitespace-pre-line">
                {selectedApp.coverSummary || 'No cover summary provided.'}
              </p>
            </div>

            {selectedApp.aiSummary && (
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-[#5B35A8] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI CV Screening Notes</span>
                </div>
                <p className="text-xs text-[#3B2172] bg-[#F3EEFF] p-3.5 rounded-2xl border border-[#D8CEFA] whitespace-pre-line">
                  {selectedApp.aiSummary}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {selectedApp.filterFlags.map((flg) => (
                <span
                  key={flg}
                  className="px-2.5 py-1 rounded-full bg-[#EEF0FF] text-[#1A1D4E] text-[10px] font-extrabold"
                >
                  {flg}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E1E9FF]">
              {selectedApp.hasCvFile ? (
                <a
                  href={selectedApp.cvDataUrl || `/api/hr-applications/${encodeURIComponent(selectedApp.id)}/cv`}
                  download={selectedApp.cvFileName || 'candidate-cv'}
                  className="px-4 py-2 rounded-xl bg-[#0087A5] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CV ({selectedApp.cvFileName})</span>
                </a>
              ) : (
                <span className="text-xs text-slate-400">No CV attached</span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateApplication(selectedApp.id, { status: 'shortlisted' })
                  }
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Shortlist</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateApplication(selectedApp.id, { status: 'rejected' })
                  }
                  className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                >
                  Filter Out
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Quick-Open Public HR Application Modal */}
      {showPublicModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1D4E]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPublicModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl"
          >
            <PublicHrApplicationView
              language={language}
              isRtl={language === 'ku' || language === 'ar'}
              onSubmitted={() => {
                onRefresh();
              }}
              onBackToLogin={() => setShowPublicModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
