/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type } from '@google/genai';
import * as XLSX from 'xlsx';

export type TripDirection = 'pickup' | 'dropoff';
export type StudentBoardingStatus = 'waiting' | 'boarded' | 'dropped_off' | 'absent';
export type GpsSource = 'device_gps' | 'stop_checkin';

export interface LiveBusState {
  driverId: string;
  active: boolean;
  direction: TripDirection;
  lat: number | null;
  lng: number | null;
  heading: number | null;
  speedKmh: number | null;
  accuracy: number | null;
  updatedAt: string | null;
  tripStartedAt: string | null;
  currentStopId: string | null;
  gpsSource: GpsSource | null;
  studentStatuses: Record<string, StudentBoardingStatus>;
}

type IncomingMessage =
  | { type: 'subscribe' }
  | {
      type: 'driver:start_trip';
      driverId: string;
      direction: TripDirection;
      lat?: number | null;
      lng?: number | null;
      gpsSource?: GpsSource | null;
    }
  | { type: 'driver:stop_trip'; driverId: string }
  | {
      type: 'driver:location';
      driverId: string;
      lat: number;
      lng: number;
      heading?: number | null;
      speedKmh?: number | null;
      accuracy?: number | null;
      gpsSource?: GpsSource;
      currentStopId?: string | null;
    }
  | {
      type: 'driver:student_status';
      driverId: string;
      stopId: string;
      status: StudentBoardingStatus;
      checkInLat?: number | null;
      checkInLng?: number | null;
    }
  | { type: 'driver:reset_statuses'; driverId: string };

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Official Dasinya Private School Location (Origin for Drop-off, Destination for Pickup)
export const SCHOOL_COORDS = {
  lat: 36.8611058,
  lng: 42.9783187,
} as const;

// Server-authoritative live state keyed by driverId
const fleetState = new Map<string, LiveBusState>();

// Persistent student -> driverId ('NONE' for unassigned) overrides managed by Admin Bus Control
const BUS_ASSIGNMENTS_DIR = path.resolve(process.cwd(), 'server-data');
const BUS_ASSIGNMENTS_FILE = path.join(BUS_ASSIGNMENTS_DIR, 'bus-assignments.json');

function loadBusAssignmentsFromDisk(): Record<string, string> {
  try {
    if (fs.existsSync(BUS_ASSIGNMENTS_FILE)) {
      const raw = fs.readFileSync(BUS_ASSIGNMENTS_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    }
  } catch {
    // Fallback to empty overrides if file is unreadable
  }
  return {};
}

function saveBusAssignmentsToDisk(assignments: Record<string, string>) {
  try {
    fs.mkdirSync(BUS_ASSIGNMENTS_DIR, { recursive: true });
    fs.writeFileSync(BUS_ASSIGNMENTS_FILE, JSON.stringify(assignments, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist bus-assignments.json:', err);
  }
}

let busAssignments: Record<string, string> = loadBusAssignmentsFromDisk();

// Persistent Exam System tables managed by Admin
const EXAM_SYSTEM_FILE = path.join(BUS_ASSIGNMENTS_DIR, 'exam-system.json');

function loadExamSystemFromDisk(): unknown[] | null {
  try {
    if (fs.existsSync(EXAM_SYSTEM_FILE)) {
      const raw = fs.readFileSync(EXAM_SYSTEM_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore unreadable file and let frontend seed initial data
  }
  return null;
}

function saveExamSystemToDisk(tables: unknown[]) {
  try {
    fs.mkdirSync(BUS_ASSIGNMENTS_DIR, { recursive: true });
    fs.writeFileSync(EXAM_SYSTEM_FILE, JSON.stringify(tables, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist exam-system.json:', err);
  }
}

let persistedExamTables: unknown[] | null = loadExamSystemFromDisk();

// Persistent HR Applications & CV Uploads
const HR_APPLICATIONS_FILE = path.join(BUS_ASSIGNMENTS_DIR, 'hr-applications.json');
const HR_CVS_DIR = path.resolve(BUS_ASSIGNMENTS_DIR, 'hr-cvs');

interface ServerHrApplication {
  id: string;
  submittedAt: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  positionType: string;
  subjectSpecialty: string;
  gradeCyclePreference: string;
  yearsExperience: number;
  qualification: string;
  languages: string[];
  availability: string;
  expectedSalary?: string;
  coverSummary: string;
  cvFileName?: string;
  cvStoredName?: string;
  cvMimeType?: string;
  cvSizeKb?: number;
  hasCvFile: boolean;
  matchScore: number;
  filterFlags: string[];
  aiSummary?: string;
  status: string;
  adminNotes?: string;
}

function loadHrApplicationsFromDisk(): ServerHrApplication[] {
  try {
    if (fs.existsSync(HR_APPLICATIONS_FILE)) {
      const raw = fs.readFileSync(HR_APPLICATIONS_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveHrApplicationsToDisk(apps: ServerHrApplication[]) {
  try {
    fs.mkdirSync(BUS_ASSIGNMENTS_DIR, { recursive: true });
    fs.writeFileSync(HR_APPLICATIONS_FILE, JSON.stringify(apps, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist hr-applications.json:', err);
  }
}

function resolveSafeCvPath(storedFileName: string): string | null {
  const base = path.basename(storedFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!base) return null;
  const resolved = path.resolve(HR_CVS_DIR, base);
  if (!resolved.startsWith(HR_CVS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function computeServerHrScore(app: {
  positionType: string;
  yearsExperience: number;
  qualification: string;
  languages: string[];
  hasCvFile: boolean;
  coverSummary: string;
}): { matchScore: number; filterFlags: string[] } {
  let score = 20;
  const flags: string[] = [];
  if (app.hasCvFile) {
    score += 20;
    flags.push('CV Uploaded');
  } else {
    flags.push('No CV Attached');
  }
  const qMap: Record<string, number> = {
    'High School': 1,
    Diploma: 2,
    "Bachelor's Degree": 3,
    "Master's Degree": 4,
    PhD: 5,
  };
  const qRank = qMap[app.qualification] || 1;
  if (app.positionType === 'Teacher' || app.positionType === 'School Counselor / Mentor') {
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

  const exp = Math.max(0, Number(app.yearsExperience) || 0);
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

  const langs = (app.languages || []).map((l) => l.toLowerCase());
  if (langs.includes('english') && (langs.includes('kurdish') || langs.includes('arabic'))) {
    score += 12;
    flags.push('Bilingual / English');
  } else if (langs.length >= 1) {
    score += 6;
  }
  if ((app.coverSummary || '').trim().length >= 30) score += 6;
  return { matchScore: Math.min(100, Math.max(10, score)), filterFlags: flags };
}

let hrApplications: ServerHrApplication[] = loadHrApplicationsFromDisk();

// Persistent Published Class Timetables
const CLASS_TIMETABLES_FILE = path.join(BUS_ASSIGNMENTS_DIR, 'published-timetables.json');

function loadPublishedTimetablesFromDisk(): Record<string, unknown> | null {
  try {
    if (fs.existsSync(CLASS_TIMETABLES_FILE)) {
      const raw = fs.readFileSync(CLASS_TIMETABLES_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return null;
}

function savePublishedTimetablesToDisk(timetables: Record<string, unknown> | null) {
  try {
    if (!timetables) {
      if (fs.existsSync(CLASS_TIMETABLES_FILE)) fs.unlinkSync(CLASS_TIMETABLES_FILE);
      return;
    }
    fs.mkdirSync(BUS_ASSIGNMENTS_DIR, { recursive: true });
    fs.writeFileSync(CLASS_TIMETABLES_FILE, JSON.stringify(timetables, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist published-timetables.json:', err);
  }
}

let persistedTimetables: Record<string, unknown> | null = loadPublishedTimetablesFromDisk();

// Persistent School Committees (لجنة)
const COMMITTEES_FILE = path.join(BUS_ASSIGNMENTS_DIR, 'school-committees.json');

function loadCommitteesFromDisk(): unknown[] | null {
  try {
    if (fs.existsSync(COMMITTEES_FILE)) {
      const raw = fs.readFileSync(COMMITTEES_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return null;
}

function saveCommitteesToDisk(committees: unknown[]) {
  try {
    fs.mkdirSync(BUS_ASSIGNMENTS_DIR, { recursive: true });
    fs.writeFileSync(COMMITTEES_FILE, JSON.stringify(committees, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist school-committees.json:', err);
  }
}

let persistedCommittees: unknown[] | null = loadCommitteesFromDisk();

function getOrCreateBus(driverId: string): LiveBusState {
  const existing = fleetState.get(driverId);
  if (existing) return existing;
  const fresh: LiveBusState = {
    driverId,
    active: false,
    direction: 'pickup',
    lat: null,
    lng: null,
    heading: null,
    speedKmh: null,
    accuracy: null,
    updatedAt: null,
    tripStartedAt: null,
    currentStopId: null,
    gpsSource: null,
    studentStatuses: {},
  };
  fleetState.set(driverId, fresh);
  return fresh;
}

function serializeFleet(): Record<string, LiveBusState> {
  const out: Record<string, LiveBusState> = {};
  for (const [id, state] of fleetState.entries()) {
    out[id] = state;
  }
  return out;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/config', (_req, res) => {
    res.json({
      googleMapsApiKey:
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '',
    });
  });

  app.get('/api/buses', (_req, res) => {
    res.json({ buses: serializeFleet(), busAssignments });
  });

  app.get('/api/bus-assignments', (_req, res) => {
    res.json({ ok: true, assignments: busAssignments });
  });

  app.get('/api/exam-system', (_req, res) => {
    res.json({ ok: true, tables: persistedExamTables });
  });

  app.put('/api/exam-system', (req, res) => {
    const body = req.body as { tables?: unknown[] } | undefined;
    if (!body || !Array.isArray(body.tables)) {
      return res.status(400).json({ ok: false, error: 'tables array is required' });
    }
    persistedExamTables = body.tables;
    saveExamSystemToDisk(body.tables);
    return res.json({ ok: true, tables: persistedExamTables });
  });

  // =========================================================================
  // PUBLISHED CLASS TIMETABLES & SCHOOL COMMITTEES (لجنة) APIs
  // =========================================================================

  app.get('/api/class-timetables', (_req, res) => {
    res.json({ ok: true, timetables: persistedTimetables });
  });

  app.put('/api/class-timetables', (req, res) => {
    const body = req.body as { timetables?: Record<string, unknown> | null } | undefined;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid timetable payload' });
    }
    persistedTimetables =
      body.timetables && typeof body.timetables === 'object' && !Array.isArray(body.timetables)
        ? body.timetables
        : null;
    savePublishedTimetablesToDisk(persistedTimetables);
    return res.json({ ok: true, timetables: persistedTimetables });
  });

  app.get('/api/committees', (_req, res) => {
    res.json({ ok: true, committees: persistedCommittees });
  });

  app.put('/api/committees', (req, res) => {
    const body = req.body as { committees?: unknown[] } | undefined;
    if (!body || !Array.isArray(body.committees)) {
      return res.status(400).json({ ok: false, error: 'committees array is required' });
    }
    persistedCommittees = body.committees;
    saveCommitteesToDisk(body.committees);
    return res.json({ ok: true, committees: persistedCommittees });
  });

  // =========================================================================
  // HR & RECRUITMENT (ONLINE TEACHER/STAFF APPLICATIONS + CV STORAGE)
  // =========================================================================

  app.get('/api/hr-applications', (_req, res) => {
    const sanitized = hrApplications.map(({ cvStoredName: _hidden, ...rest }) => rest);
    res.json({ ok: true, applications: sanitized });
  });

  app.post('/api/hr-applications', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid application payload.' });
    }

    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 140);
    const phone = String(body.phone || '').trim().slice(0, 40);
    if (!fullName || !email || !phone) {
      return res
        .status(400)
        .json({ ok: false, error: 'Full Name, Email, and Phone are required.' });
    }

    const id = `HR-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 5)
      .toUpperCase()}`;

    let cvStoredName: string | undefined;
    let cvFileName: string | undefined;
    let cvMimeType: string | undefined;
    let cvSizeKb: number | undefined;
    let hasCvFile = false;

    const rawBase64 = typeof body.cvBase64 === 'string' ? body.cvBase64.trim() : '';
    const rawFileName = typeof body.cvFileName === 'string' ? body.cvFileName.trim() : '';

    if (rawBase64 && rawFileName) {
      const buf = Buffer.from(rawBase64, 'base64');
      if (buf.length > 10 * 1024 * 1024) {
        return res
          .status(400)
          .json({ ok: false, error: 'Uploaded CV exceeds the 10 MB size limit.' });
      }
      const cleanName = path.basename(rawFileName).replace(/[^a-zA-Z0-9._-]/g, '_');
      const storedName = `${id}_${cleanName}`;
      const safePath = resolveSafeCvPath(storedName);
      if (!safePath) {
        return res.status(400).json({ ok: false, error: 'Invalid CV filename.' });
      }
      fs.mkdirSync(HR_CVS_DIR, { recursive: true });
      fs.writeFileSync(safePath, buf);
      cvStoredName = storedName;
      cvFileName = cleanName;
      cvMimeType = String(body.cvMimeType || 'application/octet-stream').slice(0, 100);
      cvSizeKb = Math.max(1, Math.round(buf.length / 1024));
      hasCvFile = true;
    }

    const positionType = String(body.positionType || 'Teacher').slice(0, 60);
    const subjectSpecialty = String(body.subjectSpecialty || 'General / Any').slice(0, 60);
    const gradeCyclePreference = String(body.gradeCyclePreference || 'All Grades (1-9)').slice(0, 40);
    const yearsExperience = Math.max(0, Math.min(50, Number(body.yearsExperience) || 0));
    const qualification = String(body.qualification || "Bachelor's Degree").slice(0, 40);
    const languages = Array.isArray(body.languages)
      ? body.languages.map((l) => String(l).trim().slice(0, 30)).filter(Boolean)
      : ['Kurdish'];
    const availability = String(body.availability || 'Immediate').slice(0, 40);
    const expectedSalary = String(body.expectedSalary || '').trim().slice(0, 60);
    const coverSummary = String(body.coverSummary || '').trim().slice(0, 2000);
    const city = String(body.city || 'Duhok').trim().slice(0, 60);

    const scoring = computeServerHrScore({
      positionType,
      yearsExperience,
      qualification,
      languages,
      hasCvFile,
      coverSummary,
    });

    const record: ServerHrApplication = {
      id,
      submittedAt: new Date().toISOString(),
      fullName,
      email,
      phone,
      city,
      positionType,
      subjectSpecialty,
      gradeCyclePreference,
      yearsExperience,
      qualification,
      languages,
      availability,
      expectedSalary: expectedSalary || undefined,
      coverSummary,
      cvFileName,
      cvStoredName,
      cvMimeType,
      cvSizeKb,
      hasCvFile,
      matchScore: scoring.matchScore,
      filterFlags: scoring.filterFlags,
      status: 'new',
    };

    hrApplications = [record, ...hrApplications];
    saveHrApplicationsToDisk(hrApplications);

    const { cvStoredName: _hidden, ...publicRecord } = record;
    return res.status(201).json({ ok: true, application: publicRecord });
  });

  app.get('/api/hr-applications/:id/cv', (req, res) => {
    const appId = String(req.params.id || '').trim();
    const found = hrApplications.find((a) => a.id === appId);
    if (!found || !found.cvStoredName) {
      return res.status(404).json({ ok: false, error: 'CV file not found.' });
    }
    const safePath = resolveSafeCvPath(found.cvStoredName);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ ok: false, error: 'CV file missing from storage.' });
    }
    const downloadName = path
      .basename(found.cvFileName || 'candidate_cv')
      .replace(/[^a-zA-Z0-9._-]/g, '_');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    return res.sendFile(safePath);
  });

  app.patch('/api/hr-applications/:id', (req, res) => {
    const appId = String(req.params.id || '').trim();
    const idx = hrApplications.findIndex((a) => a.id === appId);
    if (idx < 0) {
      return res.status(404).json({ ok: false, error: 'Application not found.' });
    }
    const body = (req.body || {}) as Partial<ServerHrApplication>;
    const allowedStatuses = new Set(['new', 'shortlisted', 'interview', 'hired', 'rejected']);
    const existing = hrApplications[idx];
    const updated: ServerHrApplication = {
      ...existing,
      status:
        typeof body.status === 'string' && allowedStatuses.has(body.status)
          ? body.status
          : existing.status,
      adminNotes:
        typeof body.adminNotes === 'string'
          ? body.adminNotes.slice(0, 1500)
          : existing.adminNotes,
      aiSummary:
        typeof body.aiSummary === 'string'
          ? body.aiSummary.slice(0, 2000)
          : existing.aiSummary,
      matchScore:
        typeof body.matchScore === 'number'
          ? Math.max(0, Math.min(100, Math.round(body.matchScore)))
          : existing.matchScore,
      filterFlags: Array.isArray(body.filterFlags)
        ? body.filterFlags.map((x) => String(x).slice(0, 40)).slice(0, 10)
        : existing.filterFlags,
    };
    hrApplications[idx] = updated;
    saveHrApplicationsToDisk(hrApplications);
    const { cvStoredName: _hidden, ...publicRecord } = updated;
    return res.json({ ok: true, application: publicRecord });
  });

  app.delete('/api/hr-applications/:id', (req, res) => {
    const appId = String(req.params.id || '').trim();
    const found = hrApplications.find((a) => a.id === appId);
    if (!found) {
      return res.status(404).json({ ok: false, error: 'Application not found.' });
    }
    if (found.cvStoredName) {
      const safePath = resolveSafeCvPath(found.cvStoredName);
      if (safePath && fs.existsSync(safePath)) {
        try {
          fs.unlinkSync(safePath);
        } catch {}
      }
    }
    hrApplications = hrApplications.filter((a) => a.id !== appId);
    saveHrApplicationsToDisk(hrApplications);
    return res.json({ ok: true });
  });

  app.post('/api/hr-applications/:id/ai-screen', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const appId = String(req.params.id || '').trim();
    const idx = hrApplications.findIndex((a) => a.id === appId);
    if (idx < 0) {
      return res.status(404).json({ ok: false, error: 'Application not found.' });
    }
    const candidate = hrApplications[idx];
    if (!apiKey) {
      return res.status(500).json({
        ok: false,
        error: 'GEMINI_API_KEY is not configured on the server. Set it in Settings > Secrets for AI CV screening.',
      });
    }
    if (!candidate.cvStoredName) {
      return res.status(400).json({ ok: false, error: 'Candidate has no uploaded CV file.' });
    }
    const safePath = resolveSafeCvPath(candidate.cvStoredName);
    if (!safePath || !fs.existsSync(safePath)) {
      return res.status(404).json({ ok: false, error: 'CV file not found in storage.' });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const mime = (candidate.cvMimeType || '').toLowerCase();
      const lower = (candidate.cvFileName || '').toLowerCase();
      const fileBuf = fs.readFileSync(safePath);
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (mime === 'application/pdf' || lower.endsWith('.pdf') || mime.startsWith('image/')) {
        parts.push({
          inlineData: {
            mimeType: lower.endsWith('.pdf') ? 'application/pdf' : mime || 'image/jpeg',
            data: fileBuf.toString('base64'),
          },
        });
      } else {
        parts.push({
          text: `CV Text Content:\n${fileBuf.toString('utf8').slice(0, 12000)}`,
        });
      }

      parts.push({
        text: `Screen this candidate applying for "${candidate.positionType}" (${candidate.subjectSpecialty}) at Dasinya Private Basic English School.
Applicant Metadata: Qualification=${candidate.qualification}, Experience=${candidate.yearsExperience} yrs, Languages=${candidate.languages.join(', ')}.
Return concise JSON: { "matchScore": integer 0-100, "summary": "2-3 sentences evaluating strengths, teaching/work background, and recommendation", "flags": ["tag1", "tag2"] }.`,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchScore: { type: Type.NUMBER },
              summary: { type: Type.STRING },
              flags: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['matchScore', 'summary', 'flags'],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as {
        matchScore?: number;
        summary?: string;
        flags?: string[];
      };

      const updated: ServerHrApplication = {
        ...candidate,
        matchScore:
          typeof parsed.matchScore === 'number'
            ? Math.max(0, Math.min(100, Math.round(parsed.matchScore)))
            : candidate.matchScore,
        aiSummary: parsed.summary || candidate.aiSummary,
        filterFlags:
          Array.isArray(parsed.flags) && parsed.flags.length > 0
            ? parsed.flags.slice(0, 6)
            : candidate.filterFlags,
      };
      hrApplications[idx] = updated;
      saveHrApplicationsToDisk(hrApplications);
      const { cvStoredName: _hidden, ...publicRecord } = updated;
      return res.json({ ok: true, application: publicRecord });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AI CV screening failed.',
      });
    }
  });

  app.post('/api/exams/ai-parse', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        ok: false,
        error: 'GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.',
      });
    }

    const body = req.body as {
      fileName?: string;
      mimeType?: string;
      base64Data?: string;
      rawText?: string;
      targetMonthHint?: string;
      academicYear?: string;
    };

    if (!body || (!body.base64Data && !body.rawText?.trim())) {
      return res.status(400).json({
        ok: false,
        error: 'Please provide an image, PDF, Excel/CSV file, or timetable text.',
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const fileName = (body.fileName || '').trim();
      const mimeType = (body.mimeType || '').trim().toLowerCase();
      const lowerName = fileName.toLowerCase();
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      let extractedDocumentText = (body.rawText || '').trim();

      // Convert Excel / CSV workbooks into structured text tables via XLSX
      if (
        body.base64Data &&
        (lowerName.endsWith('.xlsx') ||
          lowerName.endsWith('.xls') ||
          lowerName.endsWith('.csv') ||
          mimeType.includes('spreadsheet') ||
          mimeType.includes('excel') ||
          mimeType === 'text/csv')
      ) {
        const buffer = Buffer.from(body.base64Data, 'base64');
        const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
        const sheetChunks: string[] = [];
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false });
          if (csv.trim()) {
            sheetChunks.push(`--- Sheet: ${sheetName} ---\n${csv}`);
          }
        }
        extractedDocumentText = [extractedDocumentText, sheetChunks.join('\n\n')]
          .filter(Boolean)
          .join('\n\n');
      } else if (
        body.base64Data &&
        (mimeType.startsWith('text/') || lowerName.endsWith('.txt'))
      ) {
        const decoded = Buffer.from(body.base64Data, 'base64').toString('utf8');
        extractedDocumentText = [extractedDocumentText, decoded].filter(Boolean).join('\n\n');
      } else if (body.base64Data) {
        const resolvedMime =
          mimeType && mimeType !== 'application/octet-stream'
            ? mimeType
            : lowerName.endsWith('.pdf')
            ? 'application/pdf'
            : lowerName.endsWith('.png')
            ? 'image/png'
            : 'image/jpeg';
        parts.push({
          inlineData: {
            mimeType: resolvedMime,
            data: body.base64Data,
          },
        });
      }

      const instructionPrompt = `You are converting a school exam timetable into Dasinya Private School's structured Exam System (Academic Year ${body.academicYear || '2026-2027'}).

Analyze the uploaded timetable carefully (image, PDF, Excel/CSV, or text — it may be in English, Kurdish, or Arabic) and return clean JSON matching the schema.

School structure rules:
- Valid grades: "Grade 1", "Grade 2", "Grade 3", "Grade 4", "Grade 5", "Grade 6", "Grade 7", "Grade 8", "Grade 9".
- Valid classes/sections:
  - Grade 1, Grade 2: Class A, Class B, Class C
  - Grade 3, Grade 4, Grade 5: Class A, Class B
  - Grade 6, Grade 7, Grade 8, Grade 9: Class A
  - If an exam row applies to all sections of a grade, set section to "ALL". If it specifies a section (e.g., 4A / Class B), set section to "Class A", "Class B", or "Class C".
- Valid canonical subject names: "Religion", "Kurdish", "Arabic", "English", "Math", "Science", "Social Studies", "Moral Values", "PE", "Art", "Conversation", "Music", "IT". If a cell has multiple subjects on one day (e.g. "Moral V. / P.E."), split them into separate entry objects on that same date/grade or keep canonical names clear.
- Academic Year months range from "2026-09" to "2027-07". Derive each table's "monthKey" (YYYY-MM) from its exam dates (or use hint: "${body.targetMonthHint || ''}" if dates lack a month/year).
- Align each exam table with the Report Card slots:
  - Grades 1-3: First Course Evaluation 1-4 ("g13_c1_e1".."g13_c1_e4", outOf 25), Second Course Evaluation 1-4 ("g13_c2_e1".."g13_c2_e4", outOf 25), Second Attempt ("g13_second_attempt", outOf 100).
  - Grades 4-9: First Evaluation ("g49_s1_eval1" / "g49_s2_eval1", outOf 10), Midterm Examination ("g49_s1_midterm" / "g49_s2_midterm", outOf 20), Second Evaluation ("g49_s1_eval2" / "g49_s2_eval2", outOf 10), Semester Final ("g49_s1_final" / "g49_s2_final", outOf 60), Second Attempt ("g49_sa_sem1" / "g49_sa_sem2", outOf 80).
  - Use "custom" if mixed or unclear.
- Dates MUST be formatted as YYYY-MM-DD (using 2026 for Sep-Dec, 2027 for Jan-Jul unless another explicit year is printed).
- Extract every exam slot with accurate grade, section, canonical subject, date, optional timeSlot, outOf grade mark, and optional notes.

${fileName ? `Uploaded file name: ${fileName}\n` : ''}${extractedDocumentText ? `Timetable text/spreadsheet content:\n${extractedDocumentText}` : ''}`;

      parts.push({ text: instructionPrompt });

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tables: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: 'Exam timetable title, e.g. First Semester Final Examinations' },
                    monthKey: { type: Type.STRING, description: 'Academic month in YYYY-MM format (2026-09 to 2027-07)' },
                    semester: { type: Type.STRING, description: 'first, second, or second_attempt' },
                    semesterCourseLabel: { type: Type.STRING, description: 'Human readable semester or course name' },
                    reportCardCycle: { type: Type.STRING, description: 'all, g13, or g49' },
                    reportCardSlot: { type: Type.STRING, description: 'Report card assessment slot identifier' },
                    defaultOutOf: { type: Type.NUMBER, description: 'Default max grade mark for exams in this table' },
                    entries: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          date: { type: Type.STRING, description: 'Exam date YYYY-MM-DD' },
                          timeSlot: { type: Type.STRING, description: 'Optional exam time e.g. 08:30 AM' },
                          grade: { type: Type.STRING, description: 'Grade 1 through Grade 9' },
                          section: { type: Type.STRING, description: 'Class A, Class B, Class C, or ALL' },
                          subject: { type: Type.STRING, description: 'Canonical subject name' },
                          outOf: { type: Type.NUMBER, description: 'Out-of grade mark for this exam' },
                          notes: { type: Type.STRING, description: 'Optional note' },
                        },
                        required: ['date', 'grade', 'section', 'subject', 'outOf'],
                      },
                    },
                  },
                  required: ['title', 'monthKey', 'semester', 'semesterCourseLabel', 'reportCardCycle', 'reportCardSlot', 'defaultOutOf', 'entries'],
                },
              },
            },
            required: ['tables'],
          },
        },
      });

      const rawJson = (aiResponse.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as { tables?: unknown[] };
      if (!parsed || !Array.isArray(parsed.tables)) {
        return res.status(502).json({
          ok: false,
          error: 'AI returned an unexpected structure. Please verify the uploaded timetable and try again.',
        });
      }

      return res.json({ ok: true, tables: parsed.tables });
    } catch (err) {
      console.error('AI Exam Timetable Parse Error:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to convert exam timetable using AI.';
      return res.status(500).json({ ok: false, error: message });
    }
  });

  const server = http.createServer(app);

  // Explicit WebSocket endpoint so Vite HMR websocket paths are untouched
  const wss = new WebSocketServer({ server, path: '/ws/bus-tracking' });

  function broadcast(payload: unknown) {
    const serialized = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  app.put('/api/bus-assignments', (req, res) => {
    const body = req.body as
      | { studentId?: string; driverId?: string | null; updates?: Array<{ studentId: string; driverId: string | null }>; assignments?: Record<string, string> }
      | undefined;

    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid payload' });
    }

    if (body.assignments && typeof body.assignments === 'object' && !Array.isArray(body.assignments)) {
      const cleaned: Record<string, string> = {};
      for (const [sid, did] of Object.entries(body.assignments)) {
        if (typeof sid === 'string' && sid.trim() && typeof did === 'string' && did.trim() && did !== 'DEFAULT') {
          cleaned[sid.trim()] = did.trim();
        }
      }
      busAssignments = cleaned;
    } else if (Array.isArray(body.updates)) {
      const next = { ...busAssignments };
      for (const item of body.updates) {
        if (!item?.studentId || typeof item.studentId !== 'string') continue;
        const sid = item.studentId.trim();
        if (!item.driverId || item.driverId === 'DEFAULT') {
          delete next[sid];
        } else {
          next[sid] = String(item.driverId).trim();
        }
      }
      busAssignments = next;
    } else if (typeof body.studentId === 'string' && body.studentId.trim()) {
      const sid = body.studentId.trim();
      const next = { ...busAssignments };
      if (!body.driverId || body.driverId === 'DEFAULT') {
        delete next[sid];
      } else {
        next[sid] = String(body.driverId).trim();
      }
      busAssignments = next;
    } else {
      return res.status(400).json({ ok: false, error: 'Missing studentId or updates' });
    }

    saveBusAssignmentsToDisk(busAssignments);
    broadcast({ type: 'bus_assignments_update', assignments: busAssignments });
    return res.json({ ok: true, assignments: busAssignments });
  });

  app.post('/api/bus-assignments/reset', (_req, res) => {
    busAssignments = {};
    saveBusAssignmentsToDisk(busAssignments);
    broadcast({ type: 'bus_assignments_update', assignments: busAssignments });
    return res.json({ ok: true, assignments: busAssignments });
  });

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'snapshot', buses: serializeFleet(), busAssignments }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as IncomingMessage;
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'subscribe') {
          ws.send(JSON.stringify({ type: 'snapshot', buses: serializeFleet(), busAssignments }));
          return;
        }

        if (!('driverId' in msg) || typeof msg.driverId !== 'string' || !msg.driverId.trim()) {
          return;
        }

        const driverId = msg.driverId.trim();
        const bus = getOrCreateBus(driverId);
        const nowIso = new Date().toISOString();

        switch (msg.type) {
          case 'driver:start_trip': {
            bus.active = true;
            bus.direction = msg.direction === 'dropoff' ? 'dropoff' : 'pickup';
            bus.tripStartedAt = nowIso;
            bus.updatedAt = nowIso;
            if (typeof msg.lat === 'number' && typeof msg.lng === 'number') {
              bus.lat = msg.lat;
              bus.lng = msg.lng;
              bus.gpsSource = msg.gpsSource || 'device_gps';
            } else if (bus.direction === 'dropoff' && (bus.lat === null || bus.lng === null)) {
              // Leaving school on afternoon drop-off: anchor initial bus pin at school hub
              bus.lat = SCHOOL_COORDS.lat;
              bus.lng = SCHOOL_COORDS.lng;
              bus.currentStopId = 'school-hub';
              bus.gpsSource = 'stop_checkin';
            }
            fleetState.set(driverId, bus);
            broadcast({ type: 'bus_update', driverId, state: bus });
            break;
          }

          case 'driver:stop_trip': {
            bus.active = false;
            bus.updatedAt = nowIso;
            bus.speedKmh = 0;
            if (bus.direction === 'pickup') {
              // Arrived at school after morning pickup
              bus.lat = SCHOOL_COORDS.lat;
              bus.lng = SCHOOL_COORDS.lng;
              bus.currentStopId = 'school-hub';
              bus.gpsSource = 'stop_checkin';
            }
            fleetState.set(driverId, bus);
            broadcast({ type: 'bus_update', driverId, state: bus });
            break;
          }

          case 'driver:location': {
            if (typeof msg.lat !== 'number' || typeof msg.lng !== 'number') return;
            bus.lat = msg.lat;
            bus.lng = msg.lng;
            bus.heading = typeof msg.heading === 'number' ? msg.heading : bus.heading;
            bus.speedKmh = typeof msg.speedKmh === 'number' ? msg.speedKmh : bus.speedKmh;
            bus.accuracy = typeof msg.accuracy === 'number' ? msg.accuracy : bus.accuracy;
            bus.gpsSource = msg.gpsSource || 'device_gps';
            if (msg.currentStopId !== undefined) {
              bus.currentStopId = msg.currentStopId;
            }
            bus.updatedAt = nowIso;
            fleetState.set(driverId, bus);
            broadcast({ type: 'bus_update', driverId, state: bus });
            break;
          }

          case 'driver:student_status': {
            if (!msg.stopId) return;
            bus.studentStatuses[msg.stopId] = msg.status;
            bus.currentStopId = msg.stopId;
            bus.updatedAt = nowIso;
            if (
              typeof msg.checkInLat === 'number' &&
              typeof msg.checkInLng === 'number' &&
              bus.gpsSource !== 'device_gps'
            ) {
              bus.lat = msg.checkInLat;
              bus.lng = msg.checkInLng;
              bus.gpsSource = 'stop_checkin';
            }
            fleetState.set(driverId, bus);
            broadcast({ type: 'bus_update', driverId, state: bus });
            break;
          }

          case 'driver:reset_statuses': {
            bus.studentStatuses = {};
            bus.currentStopId = null;
            bus.updatedAt = nowIso;
            fleetState.set(driverId, bus);
            broadcast({ type: 'bus_update', driverId, state: bus });
            break;
          }
        }
      } catch {
        // Ignore malformed payloads
      }
    });
  });

  app.all('/api/*', (_req, res) => {
    return res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const errObj = err as { status?: number; type?: string; message?: string } | undefined;
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const message =
        errObj?.type === 'entity.too.large' || status === 413
          ? 'Uploaded file payload is too large (max 30 MB JSON / 10 MB CV).'
          : errObj?.message || 'Unexpected server API error.';
      return res.status(status).json({ ok: false, error: message });
    }
    return next(err);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Dasinya School Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
