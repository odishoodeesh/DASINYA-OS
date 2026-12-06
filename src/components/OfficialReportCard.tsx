/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Official Ministry of Education Report Card Component (Exact Portrait A4: 210mm x 297mm / 794px x 1123px)
 * Guarantees every table row, summary box, and Principal signature fits 100% inside 1 Portrait A4 page.
 */

import React from 'react';
import { StudentRecord } from '../data/importedStudents';
import { DailySubjectRecord } from '../data/teacherPortal';
import {
  StudentReportCardOverride,
  computeGrade13ReportData,
  computeGrade49ReportData,
  formatScoreValue,
  isReportCardPrimary13,
} from '../data/reportCards';

export interface OfficialReportCardProps {
  student: StudentRecord;
  dailyRecords: Record<string, DailySubjectRecord>;
  gradeCurriculum?: Record<string, Array<{ name: string; code: string; category: string }>>;
  override?: StudentReportCardOverride;
  schoolLogoUrl?: string;
  elementId?: string;
  academicYearLabel?: string;
}

export const A4_SHEET_WIDTH_PX = 794;  // 210mm at 96 DPI
export const A4_SHEET_HEIGHT_PX = 1123; // 297mm at 96 DPI

/**
 * Responsive viewer wrapper that automatically scales the exact 794x1123 Portrait A4 sheet
 * down smoothly when the container is narrower than 794px so the entire A4 page is visible
 * without horizontal clipping, while rendering at full crisp 794x1123 for PDF & print.
 */
export const A4PaperPreviewFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = React.useState<number>(1);

  React.useEffect(() => {
    const updateScale = () => {
      const el = containerRef.current;
      if (!el) return;
      const avail = el.clientWidth;
      if (avail > 0 && avail < A4_SHEET_WIDTH_PX) {
        setScale(Math.max(0.35, avail / A4_SHEET_WIDTH_PX));
      } else {
        setScale(1);
      }
    };
    updateScale();
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      const ro = new ResizeObserver(updateScale);
      ro.observe(containerRef.current);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const scaledWidth = Math.round(A4_SHEET_WIDTH_PX * scale);
  const scaledHeight = Math.round(A4_SHEET_HEIGHT_PX * scale);

  return (
    <div ref={containerRef} className="w-full flex justify-center">
      <div
        style={{
          width: `${scaledWidth}px`,
          height: `${scaledHeight}px`,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          boxShadow: '0 10px 30px rgba(14, 123, 156, 0.12)',
        }}
      >
        <div
          style={{
            width: `${A4_SHEET_WIDTH_PX}px`,
            height: `${A4_SHEET_HEIGHT_PX}px`,
            transform: scale < 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

const TEAL = '#0E7B9C';
const TEAL_BORDER = '#1382A3';
const CELL_BORDER = '#A8B7C2';
const HEADER_ICE = '#EBF4F7';
const ALT_ROW_ICE = '#EBF4F7';
const DARK_INK = '#111827';
const SERIF_FONT = "'Georgia', 'Times New Roman', serif";

export const DASINYA_REPORT_CREST_SVG =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <text x="60" y="13" text-anchor="middle" font-family="Georgia, serif" font-size="12" font-weight="bold" fill="#222222">DASINYA</text>
      <text x="60" y="23" text-anchor="middle" font-family="Georgia, serif" font-size="7.5" fill="#444444">Private School</text>
      <rect x="33" y="27" width="54" height="58" rx="4" fill="#FFFFFF" stroke="#222222" stroke-width="3.5"/>
      <rect x="38" y="32" width="44" height="48" fill="#2B3137"/>
      <circle cx="55" cy="48" r="10" fill="#0E7B9C"/>
      <text x="55" y="53" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="900" fill="#FFFFFF">&amp;</text>
      <path d="M22 83 Q60 103 98 83 L95 94 Q60 112 25 94 Z" fill="#4B5563" stroke="#1F2937" stroke-width="1.5"/>
      <text x="60" y="95" text-anchor="middle" font-family="Arial, sans-serif" font-size="7" font-weight="bold" fill="#FFFFFF">DASINYA SCHOOL</text>
    </svg>`
  );

interface RotatedLabelProps {
  lines: string[];
  color?: string;
  fontSize?: number;
  maxSpanPx?: number;
}

const RotatedHeaderText: React.FC<RotatedLabelProps> = ({
  lines,
  color = DARK_INK,
  fontSize = 9,
  maxSpanPx = 104,
}) => (
  <div
    style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      minHeight: `${maxSpanPx + 4}px`,
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: `${maxSpanPx}px`,
        transform: 'translate(-50%, -50%) rotate(-90deg)',
        textAlign: 'center',
        fontFamily: SERIF_FONT,
        fontWeight: 700,
        fontSize: `${fontSize}px`,
        lineHeight: 1.1,
        color,
        whiteSpace: 'normal',
        wordBreak: 'normal',
      }}
    >
      {lines.map((line, idx) => (
        <div key={idx}>{line}</div>
      ))}
    </div>
  </div>
);

export const OfficialReportCard: React.FC<OfficialReportCardProps> = ({
  student,
  dailyRecords,
  gradeCurriculum = {},
  override,
  schoolLogoUrl,
  elementId,
  academicYearLabel,
}) => {
  const isPrimary13 = isReportCardPrimary13(student.grade);
  const yearBadge = override?.academicYearLabel || academicYearLabel || '(2027-2026)';
  const classDisplay = `${student.grade} - ${student.section}`;
  const logoSrc = schoolLogoUrl || DASINYA_REPORT_CREST_SVG;

  const a4SheetStyle: React.CSSProperties = {
    width: `${A4_SHEET_WIDTH_PX}px`,
    minWidth: `${A4_SHEET_WIDTH_PX}px`,
    maxWidth: `${A4_SHEET_WIDTH_PX}px`,
    minHeight: `${A4_SHEET_HEIGHT_PX}px`,
    height: `${A4_SHEET_HEIGHT_PX}px`,
    margin: '0 auto',
    backgroundColor: '#FFFFFF',
    color: DARK_INK,
    fontFamily: SERIF_FONT,
    padding: '22px 28px 24px 28px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    overflow: 'hidden',
  };

  // ==========================================================================
  // RENDER TEMPLATE 1: GRADES 1 - 3 (کلێشە بازنێ ئێکێ — Full Portrait A4)
  // Inner printable width = 794 - 56 = 738px
  // ==========================================================================
  if (isPrimary13) {
    const g13Data = computeGrade13ReportData(student, dailyRecords, override);
    const rightLabelColor = TEAL;

    return (
      <div
        id={elementId}
        dir="ltr"
        data-official-report-card="true"
        data-report-template="g13"
        style={a4SheetStyle}
      >
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          {/* Top Ministry & Student Info Box */}
          <div
            style={{
              border: `1.5px solid ${TEAL_BORDER}`,
              padding: '10px 14px 8px 14px',
              marginBottom: '18px',
              display: 'grid',
              gridTemplateColumns: '1.22fr 0.68fr 1.2fr',
              gap: '8px',
              alignItems: 'center',
              backgroundColor: '#FFFFFF',
            }}
          >
            {/* Left Ministry Column */}
            <div style={{ fontSize: '11.5px', lineHeight: 1.38, fontWeight: 700, color: DARK_INK }}>
              <div style={{ color: TEAL, fontSize: '12.5px', fontWeight: 700 }}>
                Ministry of Education
              </div>
              <div>General Administration of Education /</div>
              <div>Duhok</div>
              <div style={{ marginTop: '6px' }}>The West administration of Education</div>
              <div style={{ marginTop: '6px' }}>Dasinya Private Basic School – 312097</div>
              <div>Phone number: 07509285007</div>
            </div>

            {/* Center Crest + Year */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#1F2937',
                  letterSpacing: '0.4px',
                  lineHeight: 1.05,
                }}
              >
                DASINYA
              </div>
              <div style={{ fontSize: '8.5px', color: '#374151', marginBottom: '3px' }}>
                Private School
              </div>
              <img
                src={logoSrc}
                alt="Dasinya Private School Crest"
                crossOrigin="anonymous"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = DASINYA_REPORT_CREST_SVG;
                }}
                style={{
                  width: '68px',
                  height: '68px',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
              <div
                style={{
                  marginTop: '3px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: TEAL,
                }}
              >
                {yearBadge}
              </div>
            </div>

            {/* Right Student Identity Column */}
            <div
              style={{
                fontSize: '11px',
                lineHeight: 1.66,
                fontWeight: 700,
                paddingLeft: '6px',
              }}
            >
              <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
                <span style={{ color: rightLabelColor, flexShrink: 0 }}>Name:</span>
                <span dir="auto" style={{ color: DARK_INK, fontWeight: 700 }}>
                  {student.name}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
                <span style={{ color: rightLabelColor, flexShrink: 0 }}>Serial code:</span>
                <span style={{ color: DARK_INK, fontFamily: 'monospace', fontSize: '10.5px' }}>
                  {student.id}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
                <span style={{ color: rightLabelColor, flexShrink: 0 }}>Class:</span>
                <span style={{ color: DARK_INK }}>{classDisplay}</span>
              </div>
              <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
                <span style={{ color: rightLabelColor, flexShrink: 0 }}>Num/general register:</span>
                <span style={{ color: DARK_INK, fontFamily: 'monospace', fontSize: '10.5px' }}>
                  {student.rollNumber}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
                <span style={{ color: rightLabelColor, flexShrink: 0 }}>Gender:</span>
                <span style={{ color: DARK_INK }}>{student.gender}</span>
              </div>
            </div>
          </div>

          {/* Grades 1-3 Marks Table — colgroup sums cleanly to 738px (100% of printable A4 width) */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
              fontFamily: SERIF_FONT,
            }}
          >
            <colgroup>
              <col style={{ width: '116px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '39px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '35px' }} />
              <col style={{ width: '39px' }} />
              <col style={{ width: '40px' }} />
              <col style={{ width: '37px' }} />
              <col style={{ width: '39px' }} />
              <col style={{ width: '39px' }} />
              <col style={{ width: '37px' }} />
              <col style={{ width: '72px' }} />
            </colgroup>
            <thead>
              {/* Header Row 1 */}
              <tr>
                <th
                  rowSpan={3}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: '#FFFFFF',
                  }}
                />
                <th
                  colSpan={10}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '5px 2px',
                    textAlign: 'center',
                  }}
                >
                  First Attempt
                </th>
                <th
                  rowSpan={3}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    padding: 0,
                    height: '164px',
                  }}
                >
                  <RotatedHeaderText
                    lines={['The sum of the semester']}
                    color="#FFFFFF"
                    fontSize={9.5}
                    maxSpanPx={154}
                  />
                </th>
                <th
                  rowSpan={3}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: HEADER_ICE,
                    color: DARK_INK,
                    padding: 0,
                    height: '164px',
                  }}
                >
                  <RotatedHeaderText
                    lines={['Level']}
                    color={DARK_INK}
                    fontSize={10}
                    maxSpanPx={154}
                  />
                </th>
                <th
                  colSpan={2}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '5px 2px',
                    textAlign: 'center',
                  }}
                >
                  A1+A2
                </th>
                <th
                  rowSpan={3}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: HEADER_ICE,
                    color: DARK_INK,
                    padding: 0,
                    height: '164px',
                  }}
                >
                  <RotatedHeaderText
                    lines={['Level']}
                    color={DARK_INK}
                    fontSize={10}
                    maxSpanPx={154}
                  />
                </th>
                <th
                  rowSpan={3}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: HEADER_ICE,
                    color: DARK_INK,
                    padding: 0,
                    height: '164px',
                  }}
                >
                  <RotatedHeaderText
                    lines={['Note']}
                    color={DARK_INK}
                    fontSize={10}
                    maxSpanPx={154}
                  />
                </th>
              </tr>

              {/* Header Row 2 */}
              <tr>
                <th
                  colSpan={5}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '4px 2px',
                    textAlign: 'center',
                  }}
                >
                  First Course
                </th>
                <th
                  colSpan={5}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '4px 2px',
                    textAlign: 'center',
                  }}
                >
                  Second Course
                </th>
                <th
                  colSpan={2}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '4px 2px',
                    textAlign: 'center',
                  }}
                >
                  2
                </th>
              </tr>

              {/* Header Row 3 (Vertical Subheaders) */}
              <tr>
                {[
                  ['First Evaluation'],
                  ['Second Evaluation'],
                  ['third Evaluation'],
                  ['Fourth Evaluation'],
                  ['First Course', 'Result'],
                  ['First Evaluation'],
                  ['Second Evaluation'],
                  ['Third Evaluation'],
                  ['fourth Evaluation'],
                  ['Second Course', 'Result'],
                  ['Second Attempt', 'Exam'],
                  ['Final Result'],
                ].map((lines, idx) => (
                  <th
                    key={idx}
                    style={{
                      border: `1px solid ${CELL_BORDER}`,
                      backgroundColor: HEADER_ICE,
                      padding: 0,
                      height: '112px',
                    }}
                  >
                    <RotatedHeaderText
                      lines={lines}
                      color={DARK_INK}
                      fontSize={9}
                      maxSpanPx={104}
                    />
                  </th>
                ))}
              </tr>

              {/* Header Row 4 (Max Marks Teal Strip) */}
              <tr>
                <th
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '6px 4px',
                    textAlign: 'center',
                  }}
                >
                  SUBJECT
                </th>
                {['25', '25', '25', '25', '100', '25', '25', '25', '25', '100', '100', '', '100', '100', '', ''].map(
                  (maxVal, idx) => (
                    <th
                      key={idx}
                      style={{
                        border: `1px solid ${CELL_BORDER}`,
                        backgroundColor: TEAL,
                        color: '#FFFFFF',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '6px 2px',
                        textAlign: 'center',
                      }}
                    >
                      {maxVal}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {g13Data.rows.map((row, idx) => {
                const rowBg = idx % 2 === 0 ? '#FFFFFF' : ALT_ROW_ICE;
                const cellStyle: React.CSSProperties = {
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: rowBg,
                  textAlign: 'center',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: DARK_INK,
                  height: '42px',
                  padding: '2px 2px',
                };

                return (
                  <tr key={row.subjectKey}>
                    <td
                      style={{
                        ...cellStyle,
                        fontSize: '10px',
                        fontWeight: 700,
                        letterSpacing: '0.1px',
                        whiteSpace: 'nowrap',
                        padding: '2px 4px',
                      }}
                    >
                      {row.displayLabel}
                    </td>
                    <td style={cellStyle}>{formatScoreValue(row.c1e1)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c1e2)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c1e3)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c1e4)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c1Result)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c2e1)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c2e2)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c2e3)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c2e4)}</td>
                    <td style={cellStyle}>{formatScoreValue(row.c2Result)}</td>

                    {idx === 0 && (
                      <>
                        <td
                          rowSpan={g13Data.rows.length}
                          style={{
                            border: `1px solid ${CELL_BORDER}`,
                            backgroundColor: ALT_ROW_ICE,
                            textAlign: 'center',
                            verticalAlign: 'middle',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: DARK_INK,
                            padding: '4px 2px',
                          }}
                        >
                          {formatScoreValue(g13Data.overallSemesterAvg)}
                        </td>
                        <td
                          rowSpan={g13Data.rows.length}
                          style={{
                            border: `1px solid ${CELL_BORDER}`,
                            backgroundColor: ALT_ROW_ICE,
                            textAlign: 'center',
                            verticalAlign: 'middle',
                            fontSize: '10px',
                            fontWeight: 700,
                            color: DARK_INK,
                            padding: '4px 2px',
                          }}
                        >
                          {g13Data.overallLevel}
                        </td>
                      </>
                    )}

                    <td style={cellStyle}>{formatScoreValue(row.secondAttemptExam)}</td>
                    <td style={cellStyle}>
                      {row.secondAttemptExam !== null || g13Data.overallSemesterAvg !== null
                        ? formatScoreValue(row.finalResult)
                        : ''}
                    </td>
                    <td style={{ ...cellStyle, fontSize: '8.5px' }}>
                      {row.secondAttemptExam !== null || g13Data.overallSemesterAvg !== null
                        ? row.finalLevel
                        : ''}
                    </td>
                    <td style={{ ...cellStyle, fontSize: '9px' }}>{row.note}</td>
                  </tr>
                );
              })}

              {/* TOTAL Row */}
              <tr>
                <td
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#000000',
                    textAlign: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                    height: '38px',
                    padding: '4px 4px',
                  }}
                >
                  TOTAL
                </td>
                {[
                  g13Data.totals.c1e1,
                  g13Data.totals.c1e2,
                  g13Data.totals.c1e3,
                  g13Data.totals.c1e4,
                  g13Data.totals.c1Result,
                  g13Data.totals.c2e1,
                  g13Data.totals.c2e2,
                  g13Data.totals.c2e3,
                  g13Data.totals.c2e4,
                  g13Data.totals.c2Result,
                  g13Data.totals.semesterSum,
                  null,
                  g13Data.totals.secondAttemptExam,
                  g13Data.totals.finalResult !== null &&
                  (g13Data.totals.secondAttemptExam !== null || g13Data.overallSemesterAvg !== null)
                    ? g13Data.totals.finalResult
                    : null,
                  null,
                  null,
                ].map((val, idx) => (
                  <td
                    key={idx}
                    style={{
                      border: `1px solid ${CELL_BORDER}`,
                      backgroundColor: ALT_ROW_ICE,
                      textAlign: 'center',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      color: DARK_INK,
                      height: '38px',
                      padding: '2px',
                    }}
                  >
                    {typeof val === 'number' ? formatScoreValue(val) : ''}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>

          {/* First Attempt Result Summary Box */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
              marginTop: '22px',
              fontFamily: SERIF_FONT,
            }}
          >
            <colgroup>
              <col style={{ width: '50%' }} />
              <col style={{ width: '50%' }} />
            </colgroup>
            <thead>
              <tr>
                <th
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#000000',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '6px 8px',
                    textAlign: 'center',
                  }}
                >
                  First Attempt Result
                </th>
                <th
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#000000',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '6px 8px',
                  }}
                />
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: '#FFFFFF',
                    height: '62px',
                    textAlign: 'center',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: DARK_INK,
                  }}
                >
                  {g13Data.firstAttemptResultText}
                </td>
                <td
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: '#FFFFFF',
                    height: '62px',
                    textAlign: 'center',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: DARK_INK,
                  }}
                />
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer: Principal & Signature */}
        <div
          style={{
            marginTop: '14px',
            padding: '0 4px 2px 4px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '24px',
            fontSize: '14px',
            fontWeight: 700,
          }}
        >
          <div style={{ color: DARK_INK }}>Principal: Maryam Nizar Muhammad</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
            <span style={{ color: TEAL }}>Signature:</span>
            <span
              style={{
                display: 'inline-block',
                width: '215px',
                borderBottom: `1.5px solid ${DARK_INK}`,
                marginBottom: '2px',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // RENDER TEMPLATE 2: GRADES 4 - 9 (کلێشە بازنێ دووێ — Full Portrait A4)
  // Inner printable width = 794 - 56 = 738px
  // Vertical budget carefully engineered ~980px so all 13 rows + bottom tables + signature fit 100% inside 1123px A4!
  // ==========================================================================
  const g49Data = computeGrade49ReportData(
    student,
    dailyRecords,
    gradeCurriculum[student.grade] || [],
    override
  );

  const failedRows = [0, 1, 2].map((i) => ({
    s1: g49Data.failedFirstSemester[i] || '',
    s2: g49Data.failedSecondSemester[i] || '',
  }));

  return (
    <div
      id={elementId}
      dir="ltr"
      data-official-report-card="true"
      data-report-template="g49"
      style={a4SheetStyle}
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        {/* Top Ministry & Student Info Box */}
        <div
          style={{
            border: `1.5px solid ${TEAL_BORDER}`,
            padding: '9px 14px 7px 14px',
            marginBottom: '12px',
            display: 'grid',
            gridTemplateColumns: '1.22fr 0.68fr 1.2fr',
            gap: '8px',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
          }}
        >
          {/* Left Ministry Column */}
          <div style={{ fontSize: '11px', lineHeight: 1.32, fontWeight: 700, color: DARK_INK }}>
            <div style={{ color: TEAL, fontSize: '12px', fontWeight: 700 }}>
              Ministry Of Education
            </div>
            <div>General Administration of Education</div>
            <div>/ Duhok</div>
            <div style={{ marginTop: '4px' }}>The West Administration of Education</div>
            <div style={{ marginTop: '4px' }}>Dasinya Private Basic School –</div>
            <div>312097</div>
            <div style={{ marginTop: '3px' }}>Phone Number: 07509285007</div>
          </div>

          {/* Center Crest + Year */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#1F2937',
                letterSpacing: '0.4px',
                lineHeight: 1.05,
              }}
            >
              DASINYA
            </div>
            <div style={{ fontSize: '8px', color: '#374151', marginBottom: '3px' }}>
              Private School
            </div>
            <img
              src={logoSrc}
              alt="Dasinya Private School Crest"
              crossOrigin="anonymous"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = DASINYA_REPORT_CREST_SVG;
              }}
              style={{
                width: '64px',
                height: '64px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
            <div
              style={{
                marginTop: '3px',
                fontSize: '11.5px',
                fontWeight: 700,
                color: TEAL,
              }}
            >
              {yearBadge}
            </div>
          </div>

          {/* Right Student Identity Column */}
          <div
            style={{
              fontSize: '10.8px',
              lineHeight: 1.62,
              fontWeight: 700,
              paddingLeft: '6px',
            }}
          >
            <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
              <span style={{ color: DARK_INK, flexShrink: 0 }}>Name:</span>
              <span dir="auto" style={{ color: DARK_INK, fontWeight: 700 }}>
                {student.name}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
              <span style={{ color: DARK_INK, flexShrink: 0 }}>Serial code:</span>
              <span style={{ color: DARK_INK, fontFamily: 'monospace', fontSize: '10.5px' }}>
                {student.id}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
              <span style={{ color: DARK_INK, flexShrink: 0 }}>Class:</span>
              <span style={{ color: DARK_INK }}>{classDisplay}</span>
            </div>
            <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
              <span style={{ color: DARK_INK, flexShrink: 0 }}>Num/general register:</span>
              <span style={{ color: DARK_INK, fontFamily: 'monospace', fontSize: '10.5px' }}>
                {student.rollNumber}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '5px', alignItems: 'baseline' }}>
              <span style={{ color: DARK_INK, flexShrink: 0 }}>Gender:</span>
              <span style={{ color: DARK_INK }}>{student.gender}</span>
            </div>
          </div>
        </div>

        {/* Grades 4-9 Marks Table — colgroup sums to 738px (100% of printable A4 width) */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
            fontFamily: SERIF_FONT,
          }}
        >
          <colgroup>
            <col style={{ width: '112px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '37px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '34px' }} />
            <col style={{ width: '37px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '36px' }} />
            <col style={{ width: '64px' }} />
          </colgroup>
          <thead>
            {/* Header Row 1 */}
            <tr>
              <th
                rowSpan={3}
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: '#FFFFFF',
                }}
              />
              <th
                colSpan={10}
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#FFFFFF',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '4px 2px',
                  textAlign: 'center',
                }}
              >
                First Attempt
              </th>
              <th
                rowSpan={3}
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#FFFFFF',
                  padding: 0,
                  height: '146px',
                }}
              >
                <RotatedHeaderText
                  lines={['First Attempt Total Result']}
                  color="#FFFFFF"
                  fontSize={9}
                  maxSpanPx={136}
                />
              </th>
              <th
                colSpan={5}
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#FFFFFF',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '4px 2px',
                  textAlign: 'center',
                }}
              >
                Second Attempt
              </th>
              <th
                rowSpan={3}
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: HEADER_ICE,
                  color: DARK_INK,
                  fontSize: '10.5px',
                  fontWeight: 700,
                  textAlign: 'center',
                  verticalAlign: 'middle',
                }}
              >
                Note
              </th>
            </tr>

            {/* Header Row 2 */}
            <tr>
              <th
                colSpan={5}
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '3px 2px',
                  textAlign: 'center',
                }}
              >
                First Semester
              </th>
              <th
                colSpan={5}
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '3px 2px',
                  textAlign: 'center',
                }}
              >
                Second Semester
              </th>

              {[
                ['First Semester', 'Examination'],
                ['First Semester', 'Result'],
                ['Second Semester', 'Examination'],
                ['Second Semester', 'Result'],
                ['Second Attempt', 'Total Result'],
              ].map((lines, idx) => (
                <th
                  key={idx}
                  rowSpan={2}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: HEADER_ICE,
                    padding: 0,
                    height: '122px',
                  }}
                >
                  <RotatedHeaderText
                    lines={lines}
                    color={DARK_INK}
                    fontSize={8.5}
                    maxSpanPx={114}
                  />
                </th>
              ))}
            </tr>

            {/* Header Row 3 */}
            <tr>
              {[
                ['First Evaluation'],
                ['Midterm', 'Examination'],
                ['Second', 'Evaluation'],
                ['First Semester', 'Examination'],
                ['First Semester', 'Result'],
                ['First Evaluation'],
                ['Midterm', 'Examination'],
                ['Second', 'Evaluation'],
                ['Second Semester', 'Examination'],
                ['Second Semester', 'Result'],
              ].map((lines, idx) => (
                <th
                  key={idx}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: HEADER_ICE,
                    padding: 0,
                    height: '98px',
                  }}
                >
                  <RotatedHeaderText
                    lines={lines}
                    color={DARK_INK}
                    fontSize={8.5}
                    maxSpanPx={92}
                  />
                </th>
              ))}
            </tr>

            {/* Header Row 4 (Max Marks Teal Strip) */}
            <tr>
              <th
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#FFFFFF',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '4px 4px',
                  textAlign: 'center',
                }}
              >
                SUBJECT
              </th>
              {[
                '10',
                '20',
                '10',
                '60',
                '100',
                '10',
                '20',
                '10',
                '60',
                '100',
                '100',
                '80',
                '100',
                '80',
                '100',
                '100',
                '',
              ].map((maxVal, idx) => (
                <th
                  key={idx}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: TEAL,
                    color: '#FFFFFF',
                    fontSize: '9.5px',
                    fontWeight: 700,
                    padding: '4px 1px',
                    textAlign: 'center',
                  }}
                >
                  {maxVal}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {g49Data.rows.map((row, idx) => {
              const rowBg = idx % 2 === 0 ? '#FFFFFF' : ALT_ROW_ICE;
              const cellStyle: React.CSSProperties = {
                border: `1px solid ${CELL_BORDER}`,
                backgroundColor: rowBg,
                textAlign: 'center',
                fontSize: '10px',
                fontWeight: 700,
                color: DARK_INK,
                height: '26px',
                padding: '1px 2px',
              };

              return (
                <tr key={row.subjectKey || `empty-${idx}`}>
                  <td
                    style={{
                      ...cellStyle,
                      fontSize: '9px',
                      fontWeight: 700,
                      letterSpacing: '0.1px',
                      whiteSpace: 'nowrap',
                      padding: '1px 4px',
                    }}
                  >
                    {row.displayLabel}
                  </td>
                  <td style={cellStyle}>{formatScoreValue(row.s1Eval1)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s1Midterm)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s1Eval2)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s1Exam60)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s1Result)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s2Eval1)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s2Midterm)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s2Eval2)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s2Exam60)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.s2Result)}</td>

                  {idx === 0 && (
                    <td
                      rowSpan={g49Data.rows.length}
                      style={{
                        border: `1px solid ${CELL_BORDER}`,
                        backgroundColor: ALT_ROW_ICE,
                        textAlign: 'center',
                        verticalAlign: 'middle',
                        fontSize: '11px',
                        fontWeight: 700,
                        color: DARK_INK,
                        padding: '2px',
                      }}
                    >
                      {formatScoreValue(g49Data.firstAttemptTotalAvg)}
                    </td>
                  )}

                  <td style={cellStyle}>{formatScoreValue(row.saSem1Exam)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.saSem1Result)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.saSem2Exam)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.saSem2Result)}</td>
                  <td style={cellStyle}>{formatScoreValue(row.saTotalResult)}</td>
                  <td style={{ ...cellStyle, fontSize: '8.5px' }}>{row.note}</td>
                </tr>
              );
            })}

            {/* Total score Row */}
            <tr>
              <td
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#000000',
                  textAlign: 'center',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  height: '28px',
                  padding: '2px 4px',
                }}
              >
                Total score
              </td>
              {[
                g49Data.totals.s1Eval1,
                g49Data.totals.s1Midterm,
                g49Data.totals.s1Eval2,
                g49Data.totals.s1Exam60,
                g49Data.totals.s1Result,
                g49Data.totals.s2Eval1,
                g49Data.totals.s2Midterm,
                g49Data.totals.s2Eval2,
                g49Data.totals.s2Exam60,
                g49Data.totals.s2Result,
                g49Data.firstAttemptTotalAvg !== null ? g49Data.totals.firstAttemptTotal : null,
                g49Data.totals.saSem1Exam,
                g49Data.totals.saSem1Result,
                g49Data.totals.saSem2Exam,
                g49Data.totals.saSem2Result,
                g49Data.totals.saTotalResult,
                null,
              ].map((val, idx) => (
                <td
                  key={idx}
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: ALT_ROW_ICE,
                    textAlign: 'center',
                    fontSize: '10px',
                    fontWeight: 700,
                    color: DARK_INK,
                    height: '28px',
                    padding: '2px',
                  }}
                >
                  {typeof val === 'number' ? formatScoreValue(val) : ''}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        {/* Bottom Summary Mini-Tables (Added Marks / Granted Marks / Semester Results) */}
        <div
          style={{
            marginTop: '14px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '34px',
            alignItems: 'start',
          }}
        >
          {/* Left 3-row mini table */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
              fontFamily: SERIF_FONT,
            }}
          >
            <colgroup>
              <col style={{ width: '64%' }} />
              <col style={{ width: '36%' }} />
            </colgroup>
            <tbody>
              {[
                { label: 'First semester result', value: g49Data.firstSemesterResultText },
                { label: 'added marks - first semester', value: g49Data.addedMarksSem1Text },
                { label: 'Granted Marks', value: g49Data.grantedMarksText },
              ].map((item, idx) => (
                <tr key={idx}>
                  <td
                    style={{
                      border: `1px solid ${CELL_BORDER}`,
                      backgroundColor: TEAL,
                      color: '#000000',
                      fontSize: '10px',
                      fontWeight: 700,
                      textAlign: 'center',
                      height: '25px',
                      padding: '2px 6px',
                    }}
                  >
                    {item.label}
                  </td>
                  <td
                    style={{
                      border: `1px solid ${CELL_BORDER}`,
                      backgroundColor: '#FFFFFF',
                      color: DARK_INK,
                      fontSize: '10px',
                      fontWeight: 700,
                      textAlign: 'center',
                      height: '25px',
                      padding: '2px 6px',
                    }}
                  >
                    {item.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Right 2-row mini table */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
              fontFamily: SERIF_FONT,
            }}
          >
            <colgroup>
              <col style={{ width: '64%' }} />
              <col style={{ width: '36%' }} />
            </colgroup>
            <tbody>
              {[
                { label: 'added marks - second semester', value: g49Data.addedMarksSem2Text },
                { label: 'second semester result', value: g49Data.secondSemesterResultText },
              ].map((item, idx) => (
                <tr key={idx}>
                  <td
                    style={{
                      border: `1px solid ${CELL_BORDER}`,
                      backgroundColor: TEAL,
                      color: '#000000',
                      fontSize: '10px',
                      fontWeight: 700,
                      textAlign: 'center',
                      height: '25px',
                      padding: '2px 6px',
                    }}
                  >
                    {item.label}
                  </td>
                  <td
                    style={{
                      border: `1px solid ${CELL_BORDER}`,
                      backgroundColor: '#FFFFFF',
                      color: DARK_INK,
                      fontSize: '10px',
                      fontWeight: 700,
                      textAlign: 'center',
                      height: '25px',
                      padding: '2px 6px',
                    }}
                  >
                    {item.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Failed Subjects Table */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
            marginTop: '12px',
            fontFamily: SERIF_FONT,
          }}
        >
          <colgroup>
            <col style={{ width: '50%' }} />
            <col style={{ width: '50%' }} />
          </colgroup>
          <thead>
            <tr>
              <th
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#000000',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '4px 6px',
                  textAlign: 'center',
                }}
              >
                Failed subject first semester
              </th>
              <th
                style={{
                  border: `1px solid ${CELL_BORDER}`,
                  backgroundColor: TEAL,
                  color: '#000000',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  padding: '4px 6px',
                  textAlign: 'center',
                }}
              >
                Failed subject second semester
              </th>
            </tr>
          </thead>
          <tbody>
            {failedRows.map((fr, idx) => (
              <tr key={idx}>
                <td
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: '#FFFFFF',
                    height: '24px',
                    textAlign: 'center',
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#991B1B',
                    padding: '2px 6px',
                  }}
                >
                  {fr.s1}
                </td>
                <td
                  style={{
                    border: `1px solid ${CELL_BORDER}`,
                    backgroundColor: '#FFFFFF',
                    height: '24px',
                    textAlign: 'center',
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#991B1B',
                    padding: '2px 6px',
                  }}
                >
                  {fr.s2}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer: Principal & Signature */}
      <div
        style={{
          marginTop: '12px',
          padding: '0 4px 2px 4px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '24px',
          fontSize: '14px',
          fontWeight: 700,
        }}
      >
        <div style={{ color: DARK_INK }}>Principal: Maryam Nizar Muhammad</div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px' }}>
          <span style={{ color: TEAL }}>Signature:</span>
          <span
            style={{
              display: 'inline-block',
              width: '215px',
              borderBottom: `1.5px solid ${DARK_INK}`,
              marginBottom: '2px',
            }}
          />
        </div>
      </div>
    </div>
  );
};
