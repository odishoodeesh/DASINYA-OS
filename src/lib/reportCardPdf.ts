/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Individual & Bulk Portrait A4 PDF Exporter for Official Ministry Report Cards
 * Preserves the exact Grades 1-3 and Grades 4-9 template design across single & multi-page PDFs.
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { StudentRecord } from '../data/importedStudents';
import { DailySubjectRecord } from '../data/teacherPortal';
import { StudentReportCardOverride } from '../data/reportCards';
import {
  DASINYA_REPORT_CREST_SVG,
  OfficialReportCard,
} from '../components/OfficialReportCard';

function stripUnsupportedColorFunctions(css: string): string {
  if (!css.includes('oklch(') && !css.includes('oklab(') && !css.includes('color-mix(')) {
    return css;
  }
  return css
    .replace(/oklch\([^()]*\)/g, '#334155')
    .replace(/oklab\([^()]*\)/g, '#334155')
    .replace(/color-mix\([^()]*\)/g, '#E6EEF8')
    .replace(/color-mix\([^()]*\)/g, '#E6EEF8');
}

function collectSanitizedProdCssFromLiveDocument(): string | null {
  try {
    const chunks: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
      if (sheet.ownerNode instanceof HTMLLinkElement) {
        try {
          const rules = Array.from(sheet.cssRules || []);
          chunks.push(rules.map((r) => r.cssText).join('\n'));
        } catch {
          // Cross-origin Google Font sheets cannot be inspected; keep <link>
        }
      }
    }
    if (chunks.length === 0) return null;
    return stripUnsupportedColorFunctions(chunks.join('\n'));
  } catch {
    return null;
  }
}

function sanitizeClonedStylesheets(clonedDoc: Document, sanitizedProdCss: string | null): void {
  const styleTags = Array.from(clonedDoc.querySelectorAll('style'));
  for (const st of styleTags) {
    if (st.textContent) {
      st.textContent = stripUnsupportedColorFunctions(st.textContent);
    }
  }
  if (sanitizedProdCss) {
    const links = Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]'));
    for (const lnk of links) {
      const href = lnk.getAttribute('href') || '';
      if (href.startsWith('/') || href.startsWith(window.location.origin)) {
        lnk.remove();
      }
    }
    const inlineStyle = clonedDoc.createElement('style');
    inlineStyle.textContent = sanitizedProdCss;
    clonedDoc.head.appendChild(inlineStyle);
  }
}

async function resolveSafeLogoDataUrl(src?: string): Promise<string> {
  if (!src) return DASINYA_REPORT_CREST_SVG;
  if (src.startsWith('data:')) return src;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(src, { mode: 'cors', cache: 'force-cache', signal: controller.signal });
    if (!res.ok) return DASINYA_REPORT_CREST_SVG;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
          resolve(reader.result);
        } else {
          resolve(DASINYA_REPORT_CREST_SVG);
        }
      };
      reader.onerror = () => resolve(DASINYA_REPORT_CREST_SVG);
      reader.readAsDataURL(blob);
    });
  } catch {
    return DASINYA_REPORT_CREST_SVG;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ReportCardPdfProgress {
  current: number;
  total: number;
  studentName: string;
}

export interface BulkReportCardPdfOptions {
  students: StudentRecord[];
  dailyRecords: Record<string, DailySubjectRecord>;
  gradeCurriculum?: Record<string, Array<{ name: string; code: string; category: string }>>;
  overridesByStudent?: Record<string, StudentReportCardOverride>;
  schoolLogoUrl?: string;
  filename?: string;
  academicYearLabel?: string;
  onProgress?: (progress: ReportCardPdfProgress) => void;
}

const CAPTURE_WIDTH_PX = 794;
const CAPTURE_HEIGHT_PX = 1123;

async function captureReportCardElementToPdfPage(
  element: HTMLElement,
  pdf: jsPDF,
  isFirstPage: boolean,
  sanitizedProdCss: string | null,
  safeLogoDataUrl: string
): Promise<void> {
  const measuredW = Math.max(CAPTURE_WIDTH_PX, element.scrollWidth);
  const measuredH = Math.max(CAPTURE_HEIGHT_PX, element.scrollHeight);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#ffffff',
    logging: false,
    width: measuredW,
    height: measuredH,
    windowWidth: measuredW,
    windowHeight: measuredH,
    onclone: (clonedDoc, clonedEl) => {
      sanitizeClonedStylesheets(clonedDoc, sanitizedProdCss);
      clonedDoc.documentElement.style.backgroundColor = '#ffffff';
      clonedDoc.body.style.backgroundColor = '#ffffff';
      clonedEl.style.width = `${CAPTURE_WIDTH_PX}px`;
      clonedEl.style.maxWidth = `${CAPTURE_WIDTH_PX}px`;
      clonedEl.style.minWidth = `${CAPTURE_WIDTH_PX}px`;
      clonedEl.style.minHeight = `${CAPTURE_HEIGHT_PX}px`;
      clonedEl.style.height = 'auto';
      clonedEl.style.overflow = 'visible';
      clonedEl.style.transform = 'none';
      clonedEl.style.margin = '0';

      const imgs = Array.from(clonedEl.querySelectorAll('img'));
      imgs.forEach((img) => {
        img.removeAttribute('crossorigin');
        img.src = safeLogoDataUrl;
      });
    },
  });

  if (!isFirstPage) {
    pdf.addPage('a4', 'portrait');
  }

  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdfWidth = pdf.internal.pageSize.getWidth();   // 210mm
  const pdfHeight = pdf.internal.pageSize.getHeight(); // 297mm
  const safeMarginMm = 3;
  const availW = pdfWidth - safeMarginMm * 2;
  const availH = pdfHeight - safeMarginMm * 2;

  // Uniform proportional fit inside 1 single Portrait A4 sheet with zero clipping
  const ratio = Math.min(availW / canvas.width, availH / canvas.height);
  const drawW = canvas.width * ratio;
  const drawH = canvas.height * ratio;
  const offsetX = (pdfWidth - drawW) / 2;
  const offsetY = (pdfHeight - drawH) / 2;

  pdf.addImage(imgData, 'PNG', offsetX, offsetY, drawW, drawH);
}

/**
 * Generates a Portrait A4 PDF for 1 or N students using the exact OfficialReportCard template.
 */
export async function exportReportCardsPdf({
  students,
  dailyRecords,
  gradeCurriculum = {},
  overridesByStudent = {},
  schoolLogoUrl,
  filename,
  academicYearLabel,
  onProgress,
}: BulkReportCardPdfOptions): Promise<void> {
  if (!students || students.length === 0) {
    throw new Error('No students selected for report card export.');
  }

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const safeLogoDataUrl = await resolveSafeLogoDataUrl(schoolLogoUrl);
  const sanitizedProdCss = collectSanitizedProdCssFromLiveDocument();

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-14000px';
  host.style.top = '0';
  host.style.width = `${CAPTURE_WIDTH_PX}px`;
  host.style.backgroundColor = '#ffffff';
  host.style.zIndex = '-1';
  document.body.appendChild(host);

  const root = createRoot(host);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  try {
    for (let i = 0; i < students.length; i++) {
      const st = students[i];
      onProgress?.({
        current: i + 1,
        total: students.length,
        studentName: st.name,
      });

      const cardId = `offscreen-report-card-${i}`;
      root.render(
        React.createElement(OfficialReportCard, {
          student: st,
          dailyRecords,
          gradeCurriculum,
          override: overridesByStudent[st.id],
          schoolLogoUrl: safeLogoDataUrl,
          elementId: cardId,
          academicYearLabel,
        })
      );

      // Wait for React commit + layout frame
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 40)));

      const cardEl = host.firstElementChild as HTMLElement | null;
      if (cardEl) {
        await captureReportCardElementToPdfPage(
          cardEl,
          pdf,
          i === 0,
          sanitizedProdCss,
          safeLogoDataUrl
        );
      }
    }

    const defaultName =
      students.length === 1
        ? `${(students[0].name || 'Student').trim().replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_')}_Report_Card.pdf`
        : `Dasinya_Report_Cards_${students.length}_Students_${new Date().toISOString().slice(0, 10)}.pdf`;

    pdf.save(filename || defaultName);
  } finally {
    try {
      root.unmount();
    } catch {
      // ignore unmount error
    }
    host.remove();
  }
}

export function printSingleReportCardElement(elementId: string): void {
  const sourceEl = document.getElementById(elementId);
  if (!sourceEl) return;

  const existingMount = document.getElementById('dasinya-reportcard-print-root');
  if (existingMount) existingMount.remove();

  const mount = document.createElement('div');
  mount.id = 'dasinya-reportcard-print-root';
  mount.style.backgroundColor = '#ffffff';

  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.style.margin = '0 auto';
  clone.style.transform = 'none';
  mount.appendChild(clone);

  const styleTag = document.createElement('style');
  styleTag.id = 'dasinya-reportcard-print-style';
  styleTag.textContent = `
    @page { size: A4 portrait; margin: 4mm; }
    @media print {
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      body > *:not(#dasinya-reportcard-print-root) { display: none !important; }
      #dasinya-reportcard-print-root {
        display: flex !important;
        justify-content: center !important;
        align-items: flex-start !important;
        width: 100% !important;
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }
      #dasinya-reportcard-print-root > [data-official-report-card="true"] {
        zoom: 0.94;
      }
    }
  `;
  document.head.appendChild(styleTag);
  document.body.appendChild(mount);

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    mount.remove();
    styleTag.remove();
  };

  window.addEventListener('afterprint', cleanup, { once: true });
  window.setTimeout(cleanup, 60000);

  try {
    window.print();
  } catch (err) {
    cleanup();
    console.error('Print dialog error:', err);
  }
}
