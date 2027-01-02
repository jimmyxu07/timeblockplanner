"use client";

// The day planner: the site's whole product. Blocks are added by typing one
// task per line (the primary path), or by clicking and dragging on the hour
// grid. "Save plan" keeps the plan in this browser's local storage;
// "Print / Save as PDF" and "Export .ics" hand the plan to the visitor's own
// tools. Nothing leaves the browser.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Field, Fields, PrimaryAction, ToolFrame, type ToolFrameProps } from "@/components/Layout";
import { buildPlannerPdf } from "@/lib/pdf";
import {
  buildIcs,
  fmtRange,
  fmtTime,
  HOUR_PX,
  layoutColumns,
  parseDayBounds,
  parseTasks,
  planFileName,
  type PlannerBlock,
} from "@/lib/planner";
import { track } from "@/lib/shipsite-events";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

export type PlannerLabels = {
  start: string;
  end: string;
  tasks: string;
  tasksPlaceholder: string;
  primary: string;
};

const STORE_KEY = "timeblockplanner.plan.v1";
const SNAP = 15;
/** Shortest painted block. A 14px title at line-height 1.2 plus 6px of padding needs 23px; 44px leaves the title fully inside even a 25-minute block. */
const MIN_BLOCK_PX = 44;
/** Title (up to two wrapped lines at 17px) plus the time range (14px) plus padding only fits once the box is this tall. A 44px box holds the title; the range would spill, so shorter boxes omit it. */
const RANGE_MIN_PX = 56;

type SavedPlan = { start?: number; end?: number; blocks?: PlannerBlock[]; savedAt?: number };

type DragState =
  | { kind: "create"; anchor: number }
  | { kind: "move"; id: string; grabOffset: number; duration: number; moved: boolean }
  | { kind: "resize"; id: string; start: number; moved: boolean };

type Draft = { start: number; end: number };

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function sortBlocks(list: PlannerBlock[]): PlannerBlock[] {
  return [...list].sort((a, b) => a.start - b.start || a.end - b.end);
}

export type PlannerSeed = {
  startHour: number;
  endHour: number;
  blocks: PlannerBlock[];
};

export default function DayPlanner({
  labels,
  t,
  lang,
  printable = false,
  seed,
}: {
  labels: PlannerLabels;
  t: UiStrings;
  lang: string;
  /** /printable/ preset: the print action is always live on a valid range and
   * hands the sheet to the browser's own print dialog, blank sheet included. */
  printable?: boolean;
  /** A page that opens with a ready day. Home and /printable/ pass nothing. */
  seed?: PlannerSeed;
}) {
  const [startText, setStartText] = useState(seed ? String(seed.startHour) : "8");
  const [endText, setEndText] = useState(seed ? String(seed.endHour) : "17");
  // The spec's example input opens the tool already valid: the first press of
  // "Add tasks" renders the plan instead of the empty-field hint.
  const [tasksText, setTasksText] = useState("9:00-10:30 Deep work\n14:00-15:00 Gym");
  const [blocks, setBlocks] = useState<PlannerBlock[]>(seed ? sortBlocks(seed.blocks) : []);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [status, setStatus] = useState<{ text: string; ok: boolean | null }>({ text: "", ok: null });
  // Bumps on every non-live press so a repeated identical message is announced again.
  const [statusTick, setStatusTick] = useState(0);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [runState, setRunState] = useState<"idle" | "success" | "error">(seed?.blocks.length ? "success" : "idle");
  const [gridBounds, setGridBounds] = useState(
    seed ? { startHour: seed.startHour, endHour: seed.endHour } : { startHour: 8, endHour: 17 },
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  // The block a visitor clicked last: it shows the visible selection ring, its
  // resize handle and its always-on delete button until another block, the
  // grid's empty space or Escape takes the selection away.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // False until the visitor types, changes a bound or presses the primary
  // action: the first screen stays the tool's own empty state (folded export
  // controls) even though the example tasks ship pre-filled in the textarea.
  const [touched, setTouched] = useState(false);

  const dragRef = useRef<DragState | null>(null);
  // False until the saved plan has been read (or found absent) after mount, so
  // the autosave below never overwrites a stored plan with the empty initial state.
  const loadedRef = useRef(false);
  const lanesRef = useRef<HTMLDivElement | null>(null);
  const tasksRef = useRef<HTMLTextAreaElement | null>(null);

  // The saved plan is loaded once, after mount: the server render is the empty state.
  // A seeded page already shows its sample day and must not swap it for a saved plan.
  useEffect(() => {
    if (seed) return;
    loadedRef.current = true;
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as SavedPlan;
      if (!saved || !Array.isArray(saved.blocks)) return;
      const clean = saved.blocks.filter(
        (b): b is PlannerBlock => typeof b?.start === "number" && typeof b?.end === "number" && b.end > b.start && typeof b?.title === "string",
      );
      if (clean.length) setBlocks(sortBlocks(clean));
      const bounds = parseDayBounds(String(saved.start ?? 8), String(saved.end ?? 17));
      if (!("error" in bounds)) {
        setGridBounds(bounds);
        setStartText(String(bounds.startHour));
        setEndText(String(bounds.endHour));
      }
      if (typeof saved.savedAt === "number") setSavedAt(saved.savedAt);
    } catch {
      // Corrupt storage: start fresh.
    }
  }, []);

  // The grid follows the day bounds as long as they are readable.
  useEffect(() => {
    const bounds = parseDayBounds(startText, endText);
    if (!("error" in bounds)) setGridBounds(bounds);
  }, [startText, endText]);

  // Autosave: every block change (add, drag, rename, delete) and every valid
  // day-range change writes the plan to localStorage at once, so a visitor who
  // leaves via a guide page (e.g. /time-blocking/) and returns through "Open
  // free planner" sees their previous plan again. Unreadable data or refused
  // storage degrades to a silent skip — nothing leaves the browser.
  useEffect(() => {
    if (!loadedRef.current) return;
    try {
      const at = Date.now();
      window.localStorage.setItem(
        STORE_KEY,
        JSON.stringify({ start: gridBounds.startHour, end: gridBounds.endHour, blocks, savedAt: at }),
      );
      setSavedAt(at);
    } catch {
      // Storage refused (private window, full quota): the manual "Save plan" still reports failures.
    }
  }, [blocks, gridBounds]);

  const tasksReady = tasksText.trim().length > 0;
  const hasBlocks = blocks.length > 0;
  const dayStart = gridBounds.startHour * 60;
  const dayEnd = gridBounds.endHour * 60;
  const laneCount = Math.max(1, gridBounds.endHour - gridBounds.startHour);
  const laid = useMemo(() => layoutColumns(blocks), [blocks]);

  // "empty" before any input, "success"/"error" once the primary action has run (or the plan exists).
  const frameState: "empty" | "idle" | "success" | "error" =
    runState === "error" ? "error" : hasBlocks ? "success" : runState === "idle" ? "empty" : "idle";

  function minutesFromEvent(event: ReactPointerEvent<HTMLDivElement>, snap: number): number {
    const lanes = lanesRef.current;
    if (!lanes) return dayStart;
    const rect = lanes.getBoundingClientRect();
    const y = event.clientY - rect.top;
    const raw = dayStart + (y / HOUR_PX) * 60;
    const clamped = Math.max(dayStart, Math.min(dayEnd, raw));
    return Math.round(clamped / snap) * snap;
  }

  function addBlock(title: string, start: number, end: number): void {
    setBlocks((prev) => {
      const same = prev.some((b) => b.title === title && b.start === start && b.end === end);
      if (same) return prev;
      return sortBlocks([...prev, { id: `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, title, start, end }]);
    });
  }

  /* ----- the typed path (primary) ----- */

  const typedIdsRef = useRef<Set<string>>(new Set());

  // The measurement kit reports task_start/task_complete from data-state moves
  // into "working", which this tool never takes (parsing is instant: the state
  // jumps straight to success). The kit's own contract for an instant action is
  // to call its one helper in the action itself — so the site reports the
  // attempt at the press and its outcome at the actual result (never on a
  // render, and never for a plan restored from a saved visit: an end with no
  // start reports nothing).
  const attemptRef = useRef<"idle" | "open" | "done">("idle");

  const applyTasks = (live = false) => {
    if (!live && attemptRef.current === "idle") {
      attemptRef.current = "open";
      track("task_start");
    }
    const bounds = parseDayBounds(startText, endText);
    if ("error" in bounds) {
      const missing = bounds.error === "missing";
      setFieldError(missing ? t.rangeMissing : t.rangeInvalid);
      setErrorCode(missing ? "missing_range" : "invalid_range");
      setRunState("error");
      if (!live && attemptRef.current === "open") {
        attemptRef.current = "done";
        track("task_error", { reason: missing ? "missing_range" : "invalid_range" });
      }
      if (!live) {
        setStatus({ text: missing ? t.rangeMissing : t.rangeInvalid, ok: false });
        setStatusTick((n) => n + 1);
      }
      return;
    }
    setFieldError(null);
    setErrorCode(null);
    // Parse without the current blocks: parseTasks dedupes lines that already
    // exist, which would empty parsed.blocks on a re-press and make the merge
    // below drop every typed block. The merge dedupes by key itself.
    const parsed = parseTasks(tasksText, bounds.startHour, bounds.endHour);
    const keyOf = (b: { title: string; start: number; end: number }) => `${b.title.trim().toLowerCase()}|${b.start}|${b.end}`;
    const typedKeys = new Set(parsed.blocks.map(keyOf));
    // Count against the current plan before setBlocks. The updater may run
    // later (or twice in Strict Mode); reading `added` after it would miss
    // the click message. A live keystroke only adds (deleting a line never
    // silently removes a block the visitor already placed). A press replaces
    // typed blocks that no longer match a line, so the textarea stays the
    // source for tasks that came from it.
    const kept = live
      ? blocks
      : blocks.filter((b) => {
          if (!typedIdsRef.current.has(b.id)) return true;
          return typedKeys.has(keyOf(b));
        });
    const existingKeys = new Set(kept.map(keyOf));
    const fresh = parsed.blocks.filter((b) => !existingKeys.has(keyOf(b)));
    const added = fresh.length;
    for (const b of fresh) typedIdsRef.current.add(b.id);
    if (fresh.length || kept.length !== blocks.length) setBlocks(sortBlocks([...kept, ...fresh]));
    if (!live) {
      const warn = parsed.bad.length
        ? parsed.bad.length === 1 && parsed.bad[0]
          ? formatMessage(t.parseWarn, { count: 1, line: parsed.bad[0].length > 60 ? `${parsed.bad[0].slice(0, 60)}…` : parsed.bad[0] })
          : formatMessage(t.parseWarnMany, { count: parsed.bad.length })
        : "";
      if (added > 0) {
        const addedText = added === 1 ? t.tasksAddedOne : formatMessage(t.tasksAddedMany, { count: added });
        setStatus({ text: warn ? `${warn} ${addedText}` : addedText, ok: true });
      } else if (parsed.blocks.length > 0) {
        setStatus({ text: t.tasksAlreadyOnPlan, ok: false });
      } else if (warn) {
        setStatus({ text: warn, ok: false });
      } else {
        // Zero blocks and zero bad lines (blank or unreadable input): never leave status empty.
        setStatus({ text: t.addTasksHint, ok: null });
      }
      setStatusTick((n) => n + 1);
    }
    setRunState("success");
  };

  const onAdd = () => {
    setTouched(true);
    const bounds = parseDayBounds(startText, endText);
    if ("error" in bounds) {
      // A genuinely invalid day range is the error terminal state, empty
      // tasks field or not.
      applyTasks(false);
      return;
    }
    if (!tasksReady) {
      // An empty tasks field is the tool's own default input, so its first
      // press is a gentle hint, never an error state.
      setFieldError(null);
      setErrorCode(null);
      setStatus({ text: t.addTasksHint, ok: null });
      setStatusTick((n) => n + 1);
      tasksRef.current?.focus();
      return;
    }
    applyTasks(false);
  };

  // The attempt's outcome: the moment the plan exists on the grid after a
  // started press. A plan restored from a saved visit reaches this state
  // without a started attempt, so it reports nothing — matching the kit's own
  // rule that an end with no start is not a run.
  useEffect(() => {
    if (attemptRef.current === "open" && blocks.length > 0) {
      attemptRef.current = "done";
      track("task_complete");
    }
  }, [blocks]);

  /* Typed tasks render live: the plan appears as the visitor types, without a
     press. The effect waits for a first interaction, so a fresh load keeps the
     empty state instead of rendering the example tasks on the visitor's behalf. */
  useEffect(() => {
    if (!touched || !tasksReady) return;
    // Live typing updates the grid only. It must not clear a message a press just set.
    applyTasks(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasksText, startText, endText, touched]);

  /* ----- grid editing: click and drag ----- */

  const onLanesPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current) return;
    if ((event.target as HTMLElement).closest(".planner-block")) return;
    setSelectedId(null);
    const anchor = minutesFromEvent(event, SNAP);
    const end = Math.min(anchor + 60, dayEnd);
    if (end <= anchor) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { kind: "create", anchor };
    setDraft({ start: anchor, end });
  };

  const onBlockPointerDown = (event: ReactPointerEvent<HTMLDivElement>, block: PlannerBlock) => {
    if (editingId === block.id) return;
    if ((event.target as HTMLElement).closest("button, input")) return;
    event.stopPropagation();
    setSelectedId(block.id);
    const grab = minutesFromEvent(event, 1);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { kind: "move", id: block.id, grabOffset: grab - block.start, duration: block.end - block.start, moved: false };
    setDragId(block.id);
  };

  // The handle at a selected block's bottom edge: a vertical resize with live
  // feedback — the block's own edge follows the pointer and its time label
  // updates every snap step, so the change is visible while it happens.
  const onResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>, block: PlannerBlock) => {
    if (dragRef.current) return;
    event.stopPropagation();
    event.preventDefault();
    const lanes = lanesRef.current;
    lanes?.setPointerCapture(event.pointerId);
    dragRef.current = { kind: "resize", id: block.id, start: block.start, moved: false };
    setSelectedId(block.id);
    setDragId(block.id);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === "resize") {
      drag.moved = true;
      const end = Math.max(drag.start + SNAP, Math.min(dayEnd, minutesFromEvent(event, SNAP)));
      setDraft({ start: drag.start, end });
      return;
    }
    if (drag.kind === "create") {
      const cur = minutesFromEvent(event, SNAP);
      const start = Math.max(dayStart, Math.min(drag.anchor, cur));
      const end = Math.min(dayEnd, Math.max(drag.anchor + 60, cur));
      if (end > start) setDraft({ start, end });
      return;
    }
    drag.moved = true;
    const raw = minutesFromEvent(event, SNAP) - drag.grabOffset;
    const start = Math.max(dayStart, Math.min(dayEnd - drag.duration, Math.round(raw / SNAP) * SNAP));
    setDraft({ start, end: start + drag.duration });
  };

  const onPointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) {
      setDraft(null);
      setDragId(null);
      return;
    }
    if (drag.kind === "create") {
      if (draft && draft.end - draft.start >= SNAP) addBlock(t.blockNew, draft.start, draft.end);
    } else if (drag.kind === "move" && drag.moved && draft) {
      setBlocks((prev) => sortBlocks(prev.map((b) => (b.id === drag.id ? { ...b, start: draft.start, end: draft.end } : b))));
    } else if (drag.kind === "resize" && drag.moved && draft) {
      setBlocks((prev) => sortBlocks(prev.map((b) => (b.id === drag.id ? { ...b, end: draft.end } : b))));
    } else if (drag.kind !== "resize") {
      setEditingId(drag.id);
    }
    setDraft(null);
    setDragId(null);
  };

  const onPointerCancel = () => {
    dragRef.current = null;
    setDraft(null);
    setDragId(null);
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
    if (editingId === id) setEditingId(null);
    if (selectedId === id) setSelectedId(null);
  };

  const renameBlock = (id: string, title: string) => {
    const clean = title.trim() || t.blockNew;
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, title: clean } : b)));
    setEditingId(null);
  };

  /* ----- save, print, export ----- */

  const recordExport = (format: string) => {
    track("export", { format, tool: "day-planner" });
  };

  const onSave = () => {
    if (!hasBlocks) return;
    recordExport("plan");
    const at = Date.now();
    try {
      window.localStorage.setItem(
        STORE_KEY,
        JSON.stringify({ start: gridBounds.startHour, end: gridBounds.endHour, blocks, savedAt: at }),
      );
      setSavedAt(at);
      setStatus({ text: t.savedStatus, ok: true });
    } catch {
      setStatus({ text: t.saveFail, ok: false });
    }
  };

  const onPdf = () => {
    if (!hasBlocks) return;
    recordExport("pdf");
    try {
      const now = new Date();
      const dateLabel = now.toLocaleDateString(lang, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
      const bytes = buildPlannerPdf({
        heading: "Time block plan",
        sub: `${dateLabel}, ${fmtTime(dayStart)}-${fmtTime(dayEnd)}`,
        startHour: gridBounds.startHour,
        endHour: gridBounds.endHour,
        blocks,
      });
      download(new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), planFileName(now, "pdf"));
    } catch {
      setStatus({ text: t.pdfFail, ok: false });
    }
  };

  // The printable page's one action: the browser's own print dialog, with the
  // sheet — blank or planned — exactly as it stands. "Save as PDF" is a choice
  // in that same dialog; no block is needed to print a blank sheet.
  const onPrintSheet = () => {
    recordExport("print");
    window.print();
  };

  const onIcs = () => {
    if (!hasBlocks) return;
    recordExport("ics");
    try {
      const ics = buildIcs(blocks, new Date());
      download(new Blob([ics], { type: "text/calendar;charset=utf-8" }), planFileName(new Date(), "ics"));
    } catch {
      setStatus({ text: t.icsFail, ok: false });
    }
  };

  /* ----- render ----- */

  const railStyle = { "--rail-height": `${laneCount * HOUR_PX}px` } as CSSProperties;
  const railHours: number[] = [];
  for (let h = gridBounds.startHour; h <= gridBounds.endHour; h += 1) railHours.push(h);
  const lanes: number[] = [];
  for (let i = 0; i < laneCount; i += 1) lanes.push(i);

  const savedLabel = savedAt
    ? `${t.savedStatus} · ${new Date(savedAt).toLocaleTimeString(lang, { hour: "numeric", minute: "2-digit" })}`
    : "";

  return (
    <div data-capability="day-planner" data-operation="day-planner" data-state={frameState}>
      <ToolFrame
        id="day-planner"
        label={t.plannerToolLabel}
        state={frameState as ToolFrameProps["state"]}
        error={errorCode ?? undefined}
        className="planner-frame"
      >
      <div className="planner-pane planner-pane-grid" data-tool-output>
        <div className="planner-grid">
          <div className="planner-rail" aria-hidden="true" style={railStyle}>
            {railHours.map((h, index) => (
              <span key={h} style={{ top: `${index * HOUR_PX}px` }}>
                {h}:00
              </span>
            ))}
          </div>
          <div
            ref={lanesRef}
            className="planner-lanes"
            style={{ height: `${laneCount * HOUR_PX}px` }}
            onPointerDown={onLanesPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
          >
            {lanes.map((i) => (
              <div key={i} className="planner-lane" />
            ))}
            {laid.map(({ block, col, cols }) => {
              const editing = editingId === block.id;
              const selected = selectedId === block.id;
              // While this block is being dragged or resized, its own box — not a
              // ghost — follows the pointer, and its time label reads the live range.
              const live = dragId === block.id && draft ? draft : null;
              const liveStart = live ? live.start : block.start;
              const liveEnd = live ? live.end : block.end;
              const top = ((liveStart - dayStart) / 60) * HOUR_PX;
              const height = Math.max(MIN_BLOCK_PX, ((liveEnd - liveStart) / 60) * HOUR_PX);
              const left = `calc(10px + (${col} * (100% - 24px)) / ${cols})`;
              const width = `calc((100% - 24px) / ${cols} - ${cols > 1 ? 8 : 0}px)`;
              return (
                <div
                  key={block.id}
                  className={`planner-block${dragId === block.id ? " dragging" : ""}${selected ? " selected" : ""}`}
                  style={{ top: `${top}px`, height: `${height}px`, left, width }}
                  role="button"
                  tabIndex={0}
                  aria-label={formatMessage(t.blockAria, { title: block.title, range: fmtRange(block) })}
                  onPointerDown={(event) => onBlockPointerDown(event, block)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setEditingId(block.id);
                    } else if (event.key === "Delete" || event.key === "Backspace") {
                      event.preventDefault();
                      removeBlock(block.id);
                    } else if (event.key === "Escape") {
                      setSelectedId(null);
                    }
                  }}
                >
                  {editing ? (
                    <input
                      aria-label={t.blockInputAria}
                      defaultValue={block.title}
                      autoFocus
                      onKeyDown={(event) => {
                        if (event.key === "Enter") renameBlock(block.id, event.currentTarget.value);
                        if (event.key === "Escape") setEditingId(null);
                      }}
                      onBlur={(event) => renameBlock(block.id, event.currentTarget.value)}
                    />
                  ) : (
                    <span className="planner-block-title">{block.title}</span>
                  )}
                  {live || height >= RANGE_MIN_PX ? <small>{fmtRange({ start: liveStart, end: liveEnd })}</small> : null}
                  {selected && !editing ? (
                    <div className="planner-block-resize" aria-hidden="true" onPointerDown={(event) => onResizePointerDown(event, block)} />
                  ) : null}
                  <button
                    type="button"
                    className="planner-block-del"
                    aria-label={`${t.blockDelete}: ${block.title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      removeBlock(block.id);
                    }}
                  >
                    ×
                  </button>
                </div>
              );
            })}
            {draft ? (
              <div
                className="planner-block-draft"
                style={{
                  top: `${((draft.start - dayStart) / 60) * HOUR_PX}px`,
                  height: `${Math.max(10, ((draft.end - draft.start) / 60) * HOUR_PX)}px`,
                }}
              />
            ) : null}
            {!hasBlocks ? (
              <div className="planner-empty">
                <strong>{t.plannerEmptyTitle}</strong>
                <span>{t.plannerEmptyDrag}</span>
              </div>
            ) : null}
          </div>
        </div>
        {status.text ? (
          <p className="planner-status" role="status" aria-live="polite" data-ok={status.ok === null ? undefined : String(status.ok)}>
            {status.text}
          </p>
        ) : savedLabel ? (
          <p className="planner-status" role="status">
            {savedLabel}
          </p>
        ) : null}
        {printable ? (
          <div className="planner-actions">
            <button type="button" className="ss-secondary" data-shipsite-export onClick={onPrintSheet}>
              {t.printPdf}
            </button>
          </div>
        ) : hasBlocks ? (
          <div className="planner-actions">
            <button type="button" className="ss-secondary" data-shipsite-export onClick={onSave}>
              {t.savePlan}
            </button>
            <button type="button" className="ss-secondary" data-shipsite-export onClick={onPdf}>
              {t.printPdf}
            </button>
            <button type="button" className="ss-secondary" data-shipsite-export onClick={onIcs}>
              {t.exportIcs}
            </button>
          </div>
        ) : null}
      </div>
      <div className="planner-pane planner-pane-fields planner-fields">
        <Fields columns={2}>
          <Field label={labels.start} htmlFor="tbp-start">
            <input
              id="tbp-start"
              data-tool-input="start"
              type="number"
              inputMode="numeric"
              min={0}
              max={23}
              step={1}
              value={startText}
              aria-invalid={errorCode === "invalid_range" || errorCode === "missing_range" ? true : undefined}
              onChange={(event) => {
                setTouched(true);
                setStartText(event.target.value.replace(/[^\d]/g, ""));
              }}
            />
          </Field>
          <Field label={labels.end} htmlFor="tbp-end">
            <input
              id="tbp-end"
              data-tool-input="end"
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              step={1}
              value={endText}
              aria-invalid={errorCode === "invalid_range" || errorCode === "missing_range" ? true : undefined}
              onChange={(event) => {
                setTouched(true);
                setEndText(event.target.value.replace(/[^\d]/g, ""));
              }}
            />
          </Field>
        </Fields>
        <Field label={labels.tasks} htmlFor="tbp-tasks">
          <textarea
              id="tbp-tasks"
              data-tool-input="tasks"
            ref={tasksRef}
            rows={5}
            placeholder={labels.tasksPlaceholder}
            value={tasksText}
            onChange={(event) => {
              setTouched(true);
              setTasksText(event.target.value);
            }}
          />
        </Field>
        {fieldError ? (
          <p id="tbp-field-error" className="planner-field-error" role="alert">
            {fieldError}
          </p>
        ) : null}
        <div className="ss-action">
          <button type="button" className="ss-primary" data-jtbd-action="add-tasks" onClick={onAdd}>
            {labels.primary}
          </button>
          {!tasksReady ? <p className="ss-hint">{t.addTasksHint}</p> : null}
          <p className="planner-status planner-status-by-action" role="status" aria-live="polite" data-ok={status.ok === null ? undefined : String(status.ok)}>
            {status.text}
            <span className="ss-visually-hidden">{statusTick}</span>
          </p>
        </div>
      </div>
      </ToolFrame>
    </div>
  );
}
