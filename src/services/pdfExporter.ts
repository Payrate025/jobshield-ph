import { jsPDF } from 'jspdf';
import { INPUT_MODE_LABEL } from './notices';
import type { AssessmentReport, DimensionResult, Finding, RiskTier } from '../types';
import { checksum, displayDateTime, fileStamp } from '../utils/format';
import { tierRangeLabel } from './config';
import { DISCLAIMER, METHODOLOGY_OVERVIEW, PRIVACY_NOTICE } from './notices';

/**
 * PDFExporter.generatePdf (UC-06). Builds the report from the SAME
 * AssessmentReport object the dashboard renders, so scores always match.
 */

const NAVY: [number, number, number] = [15, 31, 61];
const TEAL: [number, number, number] = [11, 114, 104];
const INK: [number, number, number] = [26, 35, 50];
const MUTED: [number, number, number] = [90, 99, 115];
const RULE: [number, number, number] = [221, 218, 210];
const TIER_RGB: Record<RiskTier, [number, number, number]> = {
  Low: [46, 125, 79],
  Moderate: [183, 121, 31],
  High: [192, 57, 43],
};

// The built-in PDF fonts only cover Latin-1/WinAnsi, so swap a few symbols.
function safe(text: string): string {
  return text
    .replace(/₱/g, 'PHP ')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/↔/g, '<->')
    .replace(/→/g, '->')
    .replace(/[‐‑]/g, '-')
    .replace(/[^\x00-\xFF‘’“”–—…•]/g, '?');
}

export interface PdfResult {
  blob: Blob;
  filename: string;
}

export function generatePdf(report: AssessmentReport): PdfResult {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const CW = W - M * 2;
  let y = 0;

  const ensure = (needed: number) => {
    if (y + needed > H - 56) {
      doc.addPage();
      y = M;
    }
  };

  const text = (str: string, opts: { size?: number; bold?: boolean; color?: [number, number, number]; x?: number; width?: number; gap?: number } = {}) => {
    const size = opts.size ?? 10;
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...(opts.color ?? INK));
    const lines = doc.splitTextToSize(safe(str), opts.width ?? CW) as string[];
    const lh = size * 1.35;
    for (const line of lines) {
      ensure(lh);
      doc.text(line, opts.x ?? M, y + size);
      y += lh;
    }
    y += opts.gap ?? 4;
  };

  const heading = (str: string) => {
    ensure(40);
    y += 10;
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.8);
    doc.line(M, y, W - M, y);
    y += 14;
    text(str.toUpperCase(), { size: 10, bold: true, color: TEAL, gap: 6 });
  };

  const verification = checksum(
    JSON.stringify({
      id: report.reportId,
      t: report.timestamp.toISOString(),
      s: [report.fraud.score, report.privacy.score, report.consistency.score],
      o: report.overall.finalTier,
    }),
  );

  // Header band
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, W, 92, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('JobShield PH', M, 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text('Job Posting Risk Assessment Report', M, 60);
  doc.setFontSize(8.5);
  doc.setTextColor(190, 205, 225);
  doc.text('Academic prototype · SADL05C System Analysis and Design · Lyceum of the Philippines University', M, 76);
  y = 116;

  // Meta
  const meta: [string, string][] = [
    ['Report ID', report.reportId],
    ['Assessed', displayDateTime(report.timestamp)],
    ['Input mode', INPUT_MODE_LABEL[report.inputMode]],
    ['Verification checksum', `${verification} (integrity check, not a signature)`],
  ];
  doc.setFontSize(9);
  meta.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = M + col * (CW / 2);
    const yy = y + row * 28;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...MUTED);
    doc.text(k.toUpperCase(), x, yy);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    doc.text(safe(v), x, yy + 12);
  });
  y += 60;

  // Overall box
  const o = report.overall;
  const tierColor = TIER_RGB[o.finalTier];
  ensure(110);
  doc.setDrawColor(...RULE);
  doc.setFillColor(248, 247, 243);
  doc.roundedRect(M, y, CW, 98, 6, 6, 'FD');
  doc.setFillColor(...tierColor);
  doc.rect(M, y, 6, 98, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text('OVERALL RISK RATING', M + 22, y + 22);
  doc.setFontSize(26);
  doc.setTextColor(...tierColor);
  doc.text(o.finalTier, M + 22, y + 54);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...INK);
  doc.text(safe(`Base = max(Fraud ${report.fraud.score}, Privacy ${report.privacy.score}, Consistency ${report.consistency.score}) = ${o.baseScore} -> ${o.baseTier}`), M + 22, y + 74);
  const noteLines = doc.splitTextToSize(safe(o.escalationNote), CW / 2 - 10) as string[];
  doc.setTextColor(...MUTED);
  doc.text(noteLines.slice(0, 5), M + CW / 2 + 10, y + 26);
  y += 112;

  // Dimension table
  heading('Dimension scores');
  const dims = [report.fraud, report.privacy, report.consistency];
  for (const d of dims) {
    ensure(34);
    const c = TIER_RGB[d.tier];
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...INK);
    doc.text(d.name, M, y + 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(safe(`${d.tier} (${tierRangeLabel(d.tier, report.configSnapshot)})`), M, y + 25);
    const bx = M + 170;
    const bw = CW - 170 - 60;
    doc.setFillColor(232, 230, 224);
    doc.roundedRect(bx, y + 6, bw, 10, 5, 5, 'F');
    doc.setFillColor(...c);
    if (d.score > 0) doc.roundedRect(bx, y + 6, Math.max(10, (bw * d.score) / 100), 10, 5, 5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...c);
    doc.text(`${d.score}/100`, W - M, y + 15, { align: 'right' });
    y += 36;
  }
  if (report.configSnapshot.customized)
    text('Note: scored with administrator-adjusted demonstration settings.', { size: 8.5, color: MUTED });

  // Findings
  const findingLine = (f: Finding) => {
    const tag =
      f.kind === 'context'
        ? 'Not counted'
        : f.kind === 'reassuring'
          ? `Reassuring${f.points ? ` (${f.points} pts)` : ''}`
          : f.kind === 'missing'
            ? `Missing info · +${f.points} pts`
            : f.kind === 'anomaly'
              ? `Anomaly to verify · ${f.severity} · +${f.points} pts`
              : f.kind === 'possible'
                ? `Possible · ${f.severity} · +${f.points} pts`
                : `${f.severity} · +${f.points} pts`;
    ensure(30);
    text(`• ${f.label}  [${tag}]`, { size: 9.5, bold: true, gap: 1 });
    if (f.evidence) text(`Evidence: “${f.evidence}”`, { size: 8.5, color: MUTED, x: M + 10, width: CW - 10, gap: 1 });
    text(f.explanation, { size: 9, x: M + 10, width: CW - 10, gap: 1 });
    if (f.citation) text(f.citation, { size: 8, color: MUTED, x: M + 10, width: CW - 10, gap: 1 });
    y += 4;
  };

  const dimSection = (d: DimensionResult) => {
    heading(`${d.name} — ${d.score}/100 (${d.tier})`);
    text(d.summary, { size: 9.5, gap: 6 });
    if (d.findings.length === 0) text('No indicators triggered.', { size: 9, color: MUTED });
    d.findings.forEach(findingLine);
    if (d.suggestedActions.length) {
      text('Suggested actions', { size: 9.5, bold: true, gap: 1 });
      d.suggestedActions.forEach((a) => text(`– ${a}`, { size: 9, x: M + 10, width: CW - 10, gap: 1 }));
    }
    text(`Method: ${d.methodology}`, { size: 8, color: MUTED, gap: 2 });
  };
  dims.forEach(dimSection);

  // Checklist
  heading('Safety checklist — what to verify next');
  report.checklist.forEach((item) => {
    ensure(24);
    doc.setDrawColor(...INK);
    doc.setLineWidth(0.8);
    doc.rect(M, y + 2, 9, 9);
    text(`${item.priority === 'essential' ? '[Essential] ' : ''}${item.text}`, { size: 9.5, x: M + 18, width: CW - 18, gap: 1 });
    text(item.reason, { size: 8, color: MUTED, x: M + 18, width: CW - 18, gap: 4 });
  });

  heading('Methodology');
  text(METHODOLOGY_OVERVIEW, { size: 8.5 });
  heading('Privacy notice');
  text(PRIVACY_NOTICE, { size: 8.5 });
  heading('Disclaimer');
  text(DISCLAIMER, { size: 8.5 });

  // Footer on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(safe(`JobShield PH · ${report.reportId} · Screening indicators only, not proof of fraud or legitimacy`), M, H - 28);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 28, { align: 'right' });
  }

  const filename = `JobShield_Report_${fileStamp(report.timestamp)}.pdf`;
  return { blob: doc.output('blob'), filename };
}
