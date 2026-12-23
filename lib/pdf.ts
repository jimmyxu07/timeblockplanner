// A small PDF writer for "Print / Save as PDF": one A4 page with the day's
// hour grid and its blocks, drawn with the base-14 Helvetica fonts so the
// file opens anywhere. No dependencies; pure bytes.

import { fmtRange, type PlannerBlock } from "./planner";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 56;

function esc(text: string): string {
  let out = "";
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 32;
    if (ch === "(" || ch === ")" || ch === "\\") out += `\\${ch}`;
    else if (c >= 32 && c <= 126) out += ch;
    else if (c === 0x2013 || c === 0x2014) out += "-";
    else if (c === 0x2019) out += "'";
    else if (c === 0x201c || c === 0x201d) out += '"';
    else out += "?";
  }
  return out;
}

function truncate(text: string, maxChars: number): string {
  const clean = esc(text);
  return clean.length <= maxChars ? clean : `${clean.slice(0, Math.max(1, maxChars - 1))}…`.replace("…", "..");
}

const n = (value: number) => value.toFixed(2);

export function buildPlannerPdf(opts: {
  heading: string;
  sub: string;
  startHour: number;
  endHour: number;
  blocks: PlannerBlock[];
}): Uint8Array {
  const ops: string[] = [];
  ops.push(`BT /F1 18 Tf 0.118 0.165 0.141 rg 1 0 0 1 ${MARGIN} 792 Tm (${esc(opts.heading)}) Tj ET`);
  ops.push(`BT /F2 10 Tf 0.318 0.380 0.341 rg 1 0 0 1 ${MARGIN} 772 Tm (${esc(opts.sub)}) Tj ET`);

  const hours = Math.max(1, opts.endHour - opts.startHour);
  const top = 748;
  const bottomEdge = 96;
  const rowH = Math.max(16, Math.min(30, (top - bottomEdge) / hours));
  const railW = 54;
  const laneX = MARGIN + railW;
  const right = PAGE_W - MARGIN;
  const gridBottom = top - hours * rowH;

  // hour row lines and labels (the day grid's own lines)
  ops.push(`0.843 0.867 0.827 RG 0.8 w`);
  for (let i = 1; i <= hours; i++) {
    const y = top - i * rowH;
    ops.push(`${n(laneX)} ${n(y)} m ${n(right)} ${n(y)} l S`);
  }
  ops.push(`${n(laneX)} ${n(gridBottom)} m ${n(laneX)} ${n(top)} l S`);
  ops.push(`${n(right)} ${n(gridBottom)} m ${n(right)} ${n(top)} l S`);
  for (let i = 0; i < hours; i++) {
    const label = `${opts.startHour + i}:00`;
    const x = MARGIN + railW - 10 - label.length * 4.4;
    ops.push(`BT /F2 8 Tf 0.318 0.380 0.341 rg 1 0 0 1 ${n(x)} ${n(top - i * rowH + 4)} Tm (${label}) Tj ET`);
  }
  const endLabel = `${opts.endHour}:00`;
  ops.push(`BT /F2 8 Tf 0.318 0.380 0.341 rg 1 0 0 1 ${n(MARGIN + railW - 10 - endLabel.length * 4.4)} ${n(gridBottom - 12)} Tm (${endLabel}) Tj ET`);

  // the blocks
  for (const block of opts.blocks) {
    const yTop = top - ((block.start - opts.startHour * 60) / 60) * rowH;
    const h = Math.max(10, ((block.end - block.start) / 60) * rowH - 2);
    const y = Math.max(bottomEdge, yTop - h);
    const w = right - laneX - 8;
    ops.push(`q 0.090 0.349 0.290 rg ${n(laneX + 4)} ${n(y)} ${n(w)} ${n(h)} re f Q`);
    const maxChars = Math.floor((w - 14) / 4.6);
    if (h >= 24) {
      ops.push(`BT /F1 8.5 Tf 1 1 1 rg 1 0 0 1 ${n(laneX + 11)} ${n(y + h - 12)} Tm (${truncate(block.title, maxChars)}) Tj ET`);
      if (h >= 36) {
        ops.push(`BT /F2 7.5 Tf 0.90 0.94 0.91 rg 1 0 0 1 ${n(laneX + 11)} ${n(y + h - 23)} Tm (${esc(fmtRange(block))}) Tj ET`);
      }
    } else {
      ops.push(`BT /F1 7.5 Tf 1 1 1 rg 1 0 0 1 ${n(laneX + 9)} ${n(y + h / 2 - 2.5)} Tm (${truncate(block.title, Math.max(6, maxChars - 10))}) Tj ET`);
    }
  }

  const content = ops.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefPos = body.length;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) xref += `${String(off).padStart(10, "0")} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return new TextEncoder().encode(body + xref);
}
