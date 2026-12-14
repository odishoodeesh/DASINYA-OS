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
  app.use(express.json({ limit: '25mb' }));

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
