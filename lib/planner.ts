// The day planner's engine: pure functions, no React, no DOM. Used by the
// planner component, by "Print / Save as PDF" and "Export .ics", and by the
// site's own measurement scripts (checks/measure-*.mjs).

export type PlannerBlock = {
  id: string;
  title: string;
  /** Minutes from midnight. */
  start: number;
  /** Minutes from midnight, strictly after `start`. */
  end: number;
};

export type ParseResult = {
  blocks: PlannerBlock[];
  /** Lines that could not be read as a task, kept verbatim for the visitor. */
  bad: string[];
};

/** Pixels per hour on the day grid. A 25-minute block (the ADHD sample's "Start: one task") needs at least 44px so the title is not clipped. 88px/hour paints that block at 36.7px, then the 44px floor holds the title; 108px/hour made a 9-hour home grid 972px and pushed the tool off a 900px screen. */
export const HOUR_PX = 88;

export function fmtTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}:${String(m).padStart(2, "0")}`;
}

export function fmtRange(block: Pick<PlannerBlock, "start" | "end">): string {
  return `${fmtTime(block.start)}–${fmtTime(block.end)}`;
}

/** Day bounds in whole hours: 0–23 for the start, 1–24 for the end, end > start. */
export function parseDayBounds(
  startRaw: string,
  endRaw: string,
): { startHour: number; endHour: number } | { error: "missing" | "invalid" } {
  const start = Number.parseInt(startRaw, 10);
  const end = Number.parseInt(endRaw, 10);
  if (startRaw.trim() === "" || endRaw.trim() === "" || Number.isNaN(start) || Number.isNaN(end)) {
    return { error: "missing" };
  }
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > 23 || end < 1 || end > 24 || end <= start) {
    return { error: "invalid" };
  }
  return { startHour: start, endHour: end };
}

const RANGE_RE = /^(\d{1,2})(?::(\d{2}))?\s*(?:-|–|—|to)\s*(\d{1,2})(?::(\d{2}))?\s*(.*)$/i;
const START_ONLY_RE = /^(\d{1,2})(?::(\d{2}))?\s+(.+)$/;

let idSeed = 0;
function newId(): string {
  idSeed += 1;
  return `b${Date.now().toString(36)}${idSeed.toString(36)}`;
}

function overlaps(a: Pick<PlannerBlock, "start" | "end">, start: number, end: number): boolean {
  return a.start < end && start < a.end;
}

/**
 * Read the visitor's "one task per line" text into blocks.
 *  - "9:00-10:30 Deep work" → a block at that range (en dash and "to" work too).
 *  - "14:00 Gym"            → a block starting then, one hour long (or until the next block starts).
 *  - "Deep work"            → placed into the first free hour of the day, in order.
 * Lines that cannot be read (bad times, outside the day) come back in `bad`.
 */
export function parseTasks(text: string, startHour: number, endHour: number, existing: PlannerBlock[] = []): ParseResult {
  const dayStart = startHour * 60;
  const dayEnd = endHour * 60;
  const placed: PlannerBlock[] = [];
  const bad: string[] = [];
  const unplaced: string[] = [];

  const exists = (title: string, start: number, end: number) =>
    existing.some((b) => b.title.trim().toLowerCase() === title.trim().toLowerCase() && b.start === start && b.end === end);

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const range = line.match(RANGE_RE);
    if (range) {
      const h1 = Number(range[1]);
      const m1 = Number(range[2] ?? "0");
      const h2 = Number(range[3]);
      const m2 = Number(range[4] ?? "0");
      const title = (range[5] ?? "").trim() || "New block";
      const start = h1 * 60 + m1;
      const end = h2 * 60 + m2;
      if (Number.isNaN(start) || Number.isNaN(end) || m1 > 59 || m2 > 59 || h1 > 24 || h2 > 24 || end <= start || start < dayStart || end > dayEnd) {
        bad.push(line);
        continue;
      }
      if (!exists(title, start, end)) placed.push({ id: newId(), title, start, end });
      continue;
    }
    const startOnly = line.match(START_ONLY_RE);
    if (startOnly) {
      const h = Number(startOnly[1]);
      const m = Number(startOnly[2] ?? "0");
      const title = (startOnly[3] ?? "").trim();
      const start = h * 60 + m;
      if (Number.isNaN(start) || m > 59 || h > 24 || start < dayStart || start >= dayEnd) {
        bad.push(line);
        continue;
      }
      placed.push({ id: newId(), title, start, end: Math.min(start + 60, dayEnd) });
      continue;
    }
    unplaced.push(line);
  }

  // A bare start time ends where the next scheduled start begins, so
  // "9 Deep work / 10:30 Gym" reads the way the visitor means it.
  for (const b of placed) {
    if (b.end === Math.min(b.start + 60, dayEnd)) {
      const next = placed
        .filter((o) => o !== b && o.start > b.start)
        .sort((x, y) => x.start - y.start)[0];
      if (next && next.start > b.start && next.start - b.start <= 120) b.end = next.start;
    }
  }

  // Tasks with no time go into the first free hour, in the order written.
  for (const title of unplaced) {
    let placedAt = false;
    for (let t = dayStart; t + 60 <= dayEnd; t += 15) {
      const busy = placed.some((b) => overlaps(b, t, t + 60));
      if (!busy) {
        placed.push({ id: newId(), title, start: t, end: t + 60 });
        placedAt = true;
        break;
      }
    }
    if (!placedAt) bad.push(`${title} — the day is full`);
  }

  placed.sort((a, b) => a.start - b.start || a.end - b.end);
  return { blocks: placed, bad };
}

export type GridCol = { block: PlannerBlock; col: number; cols: number };

/** Lay overlapping blocks side by side: each gets a column inside its overlap group. */
export function layoutColumns(blocks: PlannerBlock[]): GridCol[] {
  const sorted = [...blocks].sort((a, b) => a.start - b.start || a.end - b.end);
  const result: GridCol[] = [];
  let group: GridCol[] = [];
  let groupEnd = -1;
  const flush = () => {
    const cols = group.reduce((max, item) => Math.max(max, item.col + 1), 0);
    for (const item of group) result.push({ block: item.block, col: item.col, cols });
    group = [];
    groupEnd = -1;
  };
  for (const block of sorted) {
    if (group.length && block.start >= groupEnd) flush();
    let col = 0;
    while (group.some((item) => item.col === col && item.block.end > block.start)) col += 1;
    group.push({ block, col, cols: 1 });
    groupEnd = Math.max(groupEnd, block.end);
  }
  flush();
  return result;
}

/* ---------- exports ---------- */

function icsEsc(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function icsFold(line: string): string {
  const chunks: string[] = [];
  let rest = line;
  let first = true;
  while (rest.length > 0) {
    const limit = first ? 74 : 73;
    let cut = Math.min(limit, rest.length);
    while (cut < rest.length && /[\uD800-\uDBFF]/.test(rest[cut - 1] ?? "")) cut -= 1;
    chunks.push((first ? "" : " ") + rest.slice(0, cut));
    rest = rest.slice(cut);
    first = false;
  }
  return chunks.join("\r\n");
}

function stamp(date: Date, minutes: number): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mi = String(minutes % 60).padStart(2, "0");
  return `${y}${mo}${d}T${h}${mi}00`;
}

/** A floating-time .ics calendar (local times, no time zone offset) for today's blocks. */
export function buildIcs(blocks: PlannerBlock[], date: Date): string {
  const now = new Date();
  const ds = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}T${String(now.getUTCHours()).padStart(2, "0")}${String(now.getUTCMinutes()).padStart(2, "0")}00Z`;
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Timeblockplanner//Day planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEsc(`Time blocks ${day}`)}`,
  ];
  for (const block of blocks) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${block.id}@timeblockplanner`,
      `DTSTAMP:${ds}`,
      `DTSTART:${stamp(date, block.start)}`,
      `DTEND:${stamp(date, block.end)}`,
      `SUMMARY:${icsEsc(block.title)}`,
      "DESCRIPTION:Laid out with Timeblockplanner.",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(icsFold).join("\r\n") + "\r\n";
}

export function planFileName(date: Date, ext: string): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `timeblock-plan-${y}-${mo}-${d}.${ext}`;
}
