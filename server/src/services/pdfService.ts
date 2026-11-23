import PDFDocument from 'pdfkit';
import { describeAiOrigin, type HealthHistoryPoint, type RepositoryAnalysis, type SignalStatus } from '@devpulse/shared';

/**
 * Server-side PDF report generation with pdfkit.
 *
 * We draw directly with vector primitives (rects, arcs, lines) so the report
 * uses the DevPulse brand colors and can render lightweight charts without
 * any headless-browser dependency.
 */

const C = {
  accent: '#7C3AED',
  accentLight: '#A78BFA',
  ink: '#18181B',
  dark: '#0B0B10',
  muted: '#6B7280',
  light: '#F4F4F5',
  border: '#E4E4E7',
  white: '#FFFFFF',
  success: '#059669',
  warning: '#B45309',
  danger: '#B91C1C',
};

const PAGE_WIDTH = 595.28;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

type Doc = PDFKit.PDFDocument;

function clampPct(n: number): number {
  return Math.max(0, Math.min(100, n));
}

function sectionTitle(doc: Doc, label: string) {
  ensureSpace(doc, 90); // never leave a heading alone at the bottom of a page
  doc.font('Helvetica-Bold').fontSize(15).fillColor(C.ink).text(label.toUpperCase(), MARGIN, doc.y + 18, { characterSpacing: 0.4 });
  doc.moveTo(MARGIN, doc.y + 4).lineTo(PAGE_WIDTH - MARGIN, doc.y + 4).lineWidth(1).strokeColor(C.border).stroke();
  doc.moveDown(1.2);
}

function kvRow(doc: Doc, label: string, value: string) {
  ensureSpace(doc, 20);
  const y = doc.y + 2;
  // Two separate text calls at the same y (no `continued`), then advance by the taller one.
  doc.font('Helvetica').fontSize(9.5).fillColor(C.muted).text(label, MARGIN, y, { width: 140 });
  doc.font('Helvetica-Bold').fontSize(9.5).fillColor(C.ink).text(value || '—', MARGIN + 145, y, { width: CONTENT_WIDTH - 145 });
  doc.y = Math.max(doc.y, y + 12) + 4;
}

function hbar(doc: Doc, x: number, y: number, width: number, label: string, valueLabel: string, pct: number, color: string) {
  // Callers pass the current doc.y. If a new page was needed, draw at its top instead.
  ensureSpace(doc, 30);
  y = Math.min(y, doc.y);
  const barHeight = 9;
  doc.font('Helvetica').fontSize(9).fillColor(C.ink).text(label, x, y, { width: 190 });
  doc.font('Helvetica-Bold').fontSize(9).fillColor(C.muted).text(valueLabel, x + 200, y, { width: width - 200, align: 'right' });
  const barY = y + 13;
  doc.roundedRect(x, barY, width, barHeight, 3).fill(C.light);
  const fillW = Math.max(2, (clampPct(pct) / 100) * width);
  doc.roundedRect(x, barY, fillW, barHeight, 3).fill(color);
  doc.moveDown(1.4);
}

/** Approximate a circular arc with a polyline (avoids pdfkit's missing arc API). */
function arcSegment(doc: Doc, cx: number, cy: number, r: number, startRad: number, endRad: number) {
  const steps = Math.max(2, Math.ceil(Math.abs(endRad - startRad) / 0.04));
  for (let i = 0; i <= steps; i += 1) {
    const a = startRad + (endRad - startRad) * (i / steps);
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    if (i === 0) doc.moveTo(x, y);
    else doc.lineTo(x, y);
  }
  return doc;
}

function drawGauge(doc: Doc, cx: number, cy: number, r: number, value: number, color: string) {
  const thickness = 13;
  const start = -Math.PI / 2;
  const fullEnd = start + 2 * Math.PI;
  arcSegment(doc, cx, cy, r, start, fullEnd).lineWidth(thickness).strokeColor(C.light).stroke();
  if (value > 0) {
    const end = start + 2 * Math.PI * (clampPct(value) / 100);
    arcSegment(doc, cx, cy, r, start, end).lineWidth(thickness).strokeColor(color).stroke();
  }
}

function healthColor(score: number): string {
  if (score >= 75) return C.success;
  if (score >= 50) return C.warning;
  return C.danger;
}

/** Starts a new page when fewer than `needed` points remain, so a block is not split awkwardly. */
function ensureSpace(doc: Doc, needed: number) {
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (doc.y + needed > bottom) doc.addPage();
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });

/** "Health over time": a line chart of saved snapshots, or an honest note when there are too few. */
function renderHealthTrend(doc: Doc, points: HealthHistoryPoint[]) {
  if (points.length === 0) return;

  ensureSpace(doc, 170);
  sectionTitle(doc, 'Health over time');

  if (points.length < 2) {
    doc.font('Helvetica').fontSize(9.5).fillColor(C.ink).text(
      `Tracking started ${shortDate(points[0].takenAt)} at ${points[0].score}/100. The trend line appears once this repository has been analysed on more than one day.`,
      MARGIN, doc.y, { width: CONTENT_WIDTH },
    );
    doc.moveDown(1);
    return;
  }

  const first = points[0];
  const last = points[points.length - 1];
  const delta = last.score - first.score;
  const deltaText = delta === 0 ? 'No change' : `${delta > 0 ? '+' : ''}${delta} points`;
  doc.font('Helvetica').fontSize(9).fillColor(C.muted).text(
    `${points.length} snapshots from ${shortDate(first.takenAt)} to ${shortDate(last.takenAt)} · `,
    MARGIN, doc.y, { width: CONTENT_WIDTH, continued: true },
  );
  doc.font('Helvetica-Bold').fillColor(delta > 0 ? C.success : delta < 0 ? C.danger : C.muted).text(deltaText);
  doc.moveDown(0.8);

  const chartLeft = MARGIN + 28;
  const chartW = CONTENT_WIDTH - 36;
  const chartH = 90;
  const top = doc.y + 4;
  const yFor = (score: number) => top + chartH - (clampPct(score) / 100) * chartH;

  for (const tick of [0, 50, 100]) {
    const y = yFor(tick);
    doc.moveTo(chartLeft, y).lineTo(chartLeft + chartW, y).lineWidth(0.5).strokeColor(C.border).stroke();
    doc.font('Helvetica').fontSize(7.5).fillColor(C.muted).text(String(tick), MARGIN, y - 4, { width: 22, align: 'right' });
  }

  const t0 = new Date(first.takenAt).getTime();
  const span = Math.max(1, new Date(last.takenAt).getTime() - t0);
  const xFor = (iso: string) => chartLeft + ((new Date(iso).getTime() - t0) / span) * chartW;

  points.forEach((p, i) => {
    const x = xFor(p.takenAt);
    const y = yFor(p.score);
    if (i === 0) doc.moveTo(x, y);
    else doc.lineTo(x, y);
  });
  doc.lineWidth(2).strokeColor(C.accent).stroke();
  points.forEach((p) => doc.circle(xFor(p.takenAt), yFor(p.score), 2.5).fill(C.accent));

  const labelY = top + chartH + 6;
  doc.font('Helvetica').fontSize(7.5).fillColor(C.muted).text(shortDate(first.takenAt), chartLeft, labelY, { width: 120 });
  doc.font('Helvetica').fontSize(7.5).fillColor(C.muted).text(shortDate(last.takenAt), chartLeft + chartW - 120, labelY, { width: 120, align: 'right' });
  doc.y = labelY + 22;
}

const STATUS_STYLE: Record<SignalStatus, { label: string; color: string; tint: string }> = {
  good: { label: 'GOOD', color: C.success, tint: '#D1FAE5' },
  warn: { label: 'WATCH', color: C.warning, tint: '#FEF3C7' },
  bad: { label: 'RISK', color: C.danger, tint: '#FEE2E2' },
  unknown: { label: 'UNKNOWN', color: C.muted, tint: C.light },
};

/** "Risk and trust signals": one row per check with a coloured status pill. */
function renderSignals(doc: Doc, signals: RepositoryAnalysis['signals']) {
  if (!signals || signals.length === 0) return;

  ensureSpace(doc, 110);
  sectionTitle(doc, 'Risk and trust signals');
  doc.font('Helvetica-Oblique').fontSize(8.5).fillColor(C.muted).text(
    'These checks explain the health picture. They do not change the health score.',
    MARGIN, doc.y, { width: CONTENT_WIDTH },
  );
  doc.moveDown(0.8);

  for (const signal of signals) {
    const style = STATUS_STYLE[signal.status];
    doc.font('Helvetica').fontSize(8.5);
    const detailH = doc.heightOfString(signal.detail, { width: CONTENT_WIDTH });
    ensureSpace(doc, 20 + detailH + 12);

    const y = doc.y;
    const pillW = 58;
    doc.font('Helvetica-Bold').fontSize(10).fillColor(C.ink).text(signal.label, MARGIN, y, { width: 190 });
    doc.font('Helvetica-Bold').fontSize(10).fillColor(C.ink).text(signal.value, MARGIN + 195, y, {
      width: CONTENT_WIDTH - 195 - pillW - 10,
    });
    doc.roundedRect(PAGE_WIDTH - MARGIN - pillW, y - 2, pillW, 15, 7).fill(style.tint);
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(style.color).text(style.label, PAGE_WIDTH - MARGIN - pillW, y + 2, {
      width: pillW,
      align: 'center',
      characterSpacing: 0.4,
    });

    doc.font('Helvetica').fontSize(8.5).fillColor(C.muted).text(signal.detail, MARGIN, y + 17, { width: CONTENT_WIDTH });
    doc.y += 10;
  }
  doc.moveDown(0.4);
}

function stars(doc: Doc, x: number, y: number, count: number) {
  const r = 4.5;
  for (let i = 0; i < 5; i += 1) {
    doc.circle(x + i * 22, y, r).fill(i < count ? C.accent : '#D4D4D8');
  }
}

/**
 * Generate the full PDF report for a repository analysis.
 *
 * The document is rendered into a Buffer (rather than streaming straight to
 * the response) so any drawing error surfaces *before* HTTP headers are sent
 * and can be handled by the normal error middleware.
 */
export function generatePdfReport(analysis: RepositoryAnalysis, history: HealthHistoryPoint[] = []): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 48, right: MARGIN, bottom: 56, left: MARGIN },
      bufferPages: true,
      info: { Title: `DevPulse — ${analysis.overview.fullName}`, Author: 'DevPulse', Subject: 'Repository Health Report' },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    renderReport(doc, analysis, history);

    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
      doc.switchToPage(range.start + i);
      // The footer sits inside the bottom margin. Without this, pdfkit treats text
      // there as overflow and appends a blank page for every footer line.
      doc.page.margins.bottom = 0;
      doc.rect(0, 841.89 - 36, PAGE_WIDTH, 36).fill(C.white);
      doc.moveTo(MARGIN, 841.89 - 36).lineTo(PAGE_WIDTH - MARGIN, 841.89 - 36).lineWidth(0.75).strokeColor(C.border).stroke();
      doc.font('Helvetica').fontSize(8).fillColor(C.muted).text('Generated by DevPulse — github.com/DegaMihir/devpulse', MARGIN, 841.89 - 26, { width: CONTENT_WIDTH / 2 });
      doc.font('Helvetica').fontSize(8).fillColor(C.muted).text(`Page ${i + 1} of ${range.count}`, MARGIN + CONTENT_WIDTH / 2, 841.89 - 26, { width: CONTENT_WIDTH / 2, align: 'right' });
    }

    doc.end();
  });
}

function renderReport(doc: Doc, analysis: RepositoryAnalysis, history: HealthHistoryPoint[]): void {
  const { overview, healthScore, aiSummary, languages, contributors, commitActivity, issues, pullRequests, releases } = analysis;

  // ── Header band ──────────────────────────────────────────────────────────
  doc.rect(0, 0, PAGE_WIDTH, 150).fill(C.dark);
  doc.rect(0, 0, PAGE_WIDTH, 6).fill(C.accent);

  doc.font('Helvetica-Bold').fontSize(9).fillColor('#A78BFA').text('DEVPULSE · REPOSITORY HEALTH REPORT', MARGIN, 34, { characterSpacing: 1.2 });
  doc.font('Helvetica-Bold').fontSize(26).fillColor(C.white).text(overview.fullName, MARGIN, 50, { width: CONTENT_WIDTH - 120 });
  doc.font('Helvetica').fontSize(11).fillColor('#D4D4D8').text(
    overview.description ? (overview.description.length > 130 ? `${overview.description.slice(0, 130)}…` : overview.description) : 'No description provided.',
    MARGIN, doc.y + 4, { width: CONTENT_WIDTH - 120 },
  );

  const healthNumberX = PAGE_WIDTH - MARGIN - 84;
  doc.font('Helvetica-Bold').fontSize(40).fillColor(healthColor(healthScore.score)).text(String(healthScore.score), healthNumberX, 40, { width: 84, align: 'right' });
  doc.font('Helvetica').fontSize(9).fillColor('#D4D4D8').text(healthScore.label, healthNumberX, 88, { width: 84, align: 'right' });
  stars(doc, PAGE_WIDTH - MARGIN - 88, 108, healthScore.stars);

  doc.font('Helvetica').fontSize(8.5).fillColor('#8B8B94').text(
    `Analyzed ${new Date(analysis.analyzedAt).toLocaleString()} · Summary: ${describeAiOrigin(aiSummary)}`,
    MARGIN, 136, { width: CONTENT_WIDTH },
  );

  doc.y = 172;

  // ── Overview ─────────────────────────────────────────────────────────────
  sectionTitle(doc, 'Overview');
  kvRow(doc, 'Owner', overview.owner);
  kvRow(doc, 'Default branch', overview.defaultBranch);
  kvRow(doc, 'Primary language', overview.primaryLanguage ?? '—');
  kvRow(doc, 'License', overview.license?.name ?? 'None');
  kvRow(doc, 'Created', new Date(overview.createdAt).toLocaleDateString());
  kvRow(doc, 'Last push', new Date(overview.pushedAt).toLocaleDateString());
  doc.moveDown(0.6);

  const metricW = (CONTENT_WIDTH - 3 * 12) / 4;
  const metricData = [
    ['Stars', overview.stars.toLocaleString()],
    ['Forks', overview.forks.toLocaleString()],
    ['Open issues', overview.openIssues.toLocaleString()],
    ['Contributors', contributors.length.toLocaleString()],
  ];
  // Fix the row's top once: each text() call below moves doc.y, which used to
  // push every following box further down the page.
  const boxTop = doc.y + 4;
  metricData.forEach(([label, value], i) => {
    const x = MARGIN + i * (metricW + 12);
    doc.roundedRect(x, boxTop, metricW, 52, 6).fill(C.light);
    doc.font('Helvetica').fontSize(8).fillColor(C.muted).text(label.toUpperCase(), x + 12, boxTop + 9, { characterSpacing: 0.4 });
    doc.font('Helvetica-Bold').fontSize(18).fillColor(C.ink).text(value, x + 12, boxTop + 23);
  });
  doc.y = boxTop + 52 + 10;

  // ── Health score breakdown ───────────────────────────────────────────────
  ensureSpace(doc, 190); // keep the gauge and its first bars together
  sectionTitle(doc, 'Health score breakdown');
  const gaugeX = MARGIN + 55;
  const gaugeTop = doc.y;
  const gaugeCy = gaugeTop + 54;
  drawGauge(doc, gaugeX, gaugeCy, 46, healthScore.score, healthColor(healthScore.score));
  doc.font('Helvetica-Bold').fontSize(28).fillColor(C.ink).text(String(healthScore.score), gaugeX - 31, gaugeCy - 18, { width: 62, align: 'center' });
  doc.font('Helvetica').fontSize(9).fillColor(C.muted).text(healthScore.label, gaugeX - 31, gaugeCy + 14, { width: 62, align: 'center' });

  // Bars sit to the right of the gauge, starting at its top.
  doc.y = gaugeTop + 6;
  const barsX = MARGIN + 130;
  const barsW = CONTENT_WIDTH - 130;
  healthScore.components.forEach((c) => {
    hbar(doc, barsX, doc.y, barsW, `${c.label}  ·  ${Math.round(c.weight * 100)}% weight`, `${c.score}/100`, c.score, healthColor(c.score));
  });
  doc.y = Math.max(doc.y, gaugeTop + 118);
  doc.moveDown(0.5);
  doc.font('Helvetica-Oblique').fontSize(8.5).fillColor(C.muted).text(healthScore.summary, MARGIN, doc.y, { width: CONTENT_WIDTH });
  doc.moveDown(1);

  // ── Health over time and risk/trust signals ──────────────────────────────
  renderHealthTrend(doc, history);
  renderSignals(doc, analysis.signals);

  // ── Languages ────────────────────────────────────────────────────────────
  if (languages.length > 0) {
    sectionTitle(doc, 'Language breakdown');
    const langColors = ['#7C3AED', '#0EA5E9', '#F59E0B', '#10B981', '#EF4444', '#EC4899', '#8B5CF6', '#14B8A6', '#64748B'];
    languages.slice(0, 8).forEach((lang, i) => {
      hbar(doc, MARGIN, doc.y, CONTENT_WIDTH, lang.name, `${lang.percentage}%`, lang.percentage, langColors[i % langColors.length]);
    });
    doc.moveDown(0.5);
  }

  // ── Top contributors ─────────────────────────────────────────────────────
  if (contributors.length > 0) {
    sectionTitle(doc, 'Top contributors');
    const maxCommits = Math.max(1, contributors[0]?.totalCommits ?? 1);
    contributors.slice(0, 8).forEach((c) => {
      hbar(doc, MARGIN, doc.y, CONTENT_WIDTH, `@${c.login}`, `${c.totalCommits.toLocaleString()} commits`, (c.totalCommits / maxCommits) * 100, C.accent);
    });
    doc.moveDown(0.5);
  }

  // ── Commit activity ──────────────────────────────────────────────────────
  if (commitActivity.weeks.length > 0) {
    sectionTitle(doc, 'Commit activity (last 52 weeks)');
    const chartH = 90;
    const baselineY = doc.y + chartH;
    const max = Math.max(1, ...commitActivity.weeks.map((w) => w.commits));
    doc.font('Helvetica').fontSize(8.5).fillColor(C.muted).text(`Total commits in period: ${commitActivity.totalCommits.toLocaleString()} · average ${commitActivity.avgPerWeek}/week`, MARGIN, doc.y, { width: CONTENT_WIDTH });
    doc.moveDown(1);
    const barW = (CONTENT_WIDTH - 40) / Math.max(1, commitActivity.weeks.length);
    commitActivity.weeks.forEach((w, i) => {
      const h = Math.max(1, (w.commits / max) * chartH);
      doc.rect(MARGIN + 20 + i * barW, baselineY - h, Math.max(1, barW - 1), h).fill(C.accent);
    });
    doc.moveTo(MARGIN, baselineY).lineTo(PAGE_WIDTH - MARGIN, baselineY).lineWidth(1).strokeColor(C.border).stroke();
    doc.moveDown(2);
  }

  // ── Issues & pull requests ───────────────────────────────────────────────
  sectionTitle(doc, 'Issues & pull requests');
  kvRow(doc, 'Open issues', issues.open.toLocaleString());
  kvRow(doc, 'Resolved issues', issues.closed.toLocaleString());
  kvRow(doc, 'Issue close rate', `${Math.round(issues.closeRate * 100)}%`);
  kvRow(doc, 'Avg issue close time', issues.avgCloseTimeHours === null ? '—' : formatHours(issues.avgCloseTimeHours));
  kvRow(doc, 'PRs merged', pullRequests.merged.toLocaleString());
  kvRow(doc, 'PR merge rate', `${Math.round(pullRequests.mergeRate * 100)}%`);
  kvRow(doc, 'Avg time-to-merge', pullRequests.avgMergeTimeHours === null ? '—' : formatHours(pullRequests.avgMergeTimeHours));
  doc.moveDown(0.5);

  // ── Releases ─────────────────────────────────────────────────────────────
  if (releases.length > 0) {
    sectionTitle(doc, 'Recent releases');
    releases.slice(0, 10).forEach((r) => {
      const y = doc.y;
      doc.circle(MARGIN + 3, y + 4, 2.5).fill(C.accent);
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor(C.ink).text(`${r.tagName}${r.isPrerelease ? ' (pre-release)' : ''}`, MARGIN + 14, y, { width: CONTENT_WIDTH - 14 });
      doc.font('Helvetica').fontSize(8.5).fillColor(C.muted).text(
        `${r.publishedAt ? new Date(r.publishedAt).toLocaleDateString() : 'unpublished'}${r.name ? ` · ${r.name}` : ''}`,
        MARGIN + 14, doc.y + 1, { width: CONTENT_WIDTH - 14 },
      );
      doc.moveDown(0.8);
    });
  }

  // ── AI summary ───────────────────────────────────────────────────────────
  sectionTitle(doc, 'AI health summary');
  doc.roundedRect(MARGIN, doc.y, CONTENT_WIDTH, 64, 6).fill(C.light);
  doc.font('Helvetica').fontSize(9.5).fillColor(C.ink).text(aiSummary.summary, MARGIN + 14, doc.y + 10, { width: CONTENT_WIDTH - 28 });
  doc.moveDown(3.5);

  if (aiSummary.strengths.length > 0) {
    sectionTitle(doc, 'Strengths');
    aiSummary.strengths.forEach((s) => {
      doc.font('Helvetica').fontSize(9).fillColor(C.ink).text(`✓  ${s}`, MARGIN + 8, doc.y, { width: CONTENT_WIDTH - 8 });
      doc.moveDown(0.7);
    });
    doc.moveDown(0.4);
  }

  if (aiSummary.weaknesses.length > 0) {
    sectionTitle(doc, 'Weaknesses / risks');
    aiSummary.weaknesses.forEach((w) => {
      doc.font('Helvetica').fontSize(9).fillColor(C.ink).text(`⚠  ${w}`, MARGIN + 8, doc.y, { width: CONTENT_WIDTH - 8 });
      doc.moveDown(0.7);
    });
    doc.moveDown(0.4);
  }

  doc.roundedRect(MARGIN, doc.y, CONTENT_WIDTH, 40, 6).fill(C.dark);
  doc.font('Helvetica-Bold').fontSize(10).fillColor(C.accentLight).text(aiSummary.recommendation, MARGIN + 14, doc.y + 13, { width: CONTENT_WIDTH - 28 });
}

function formatHours(hours: number): string {
  if (hours < 48) return `${hours} hours`;
  const days = Math.round((hours / 24) * 10) / 10;
  return `${days} days`;
}
