"use client";

import { useEffect, useRef, useState } from "react";
import type { DiffKind } from "@/types/diff";

export type MiniMapRow = {
  indent: number;
  length: number;
  kind?: Exclude<DiffKind, "same">;
};

type MiniMapProps = {
  rows: MiniMapRow[];
  activeRow: number | null;
  /** Offset of the first row from the top of the scroll content, in px (includes the sticky pane header). */
  firstRowTop: number;
  rowHeight: number;
  scrollTop: number;
  viewportHeight: number;
  /** Height of the sticky pane header covering the top of the viewport, in px. */
  headerHeight: number;
  /** Click: jump to a row, snapping to a nearby change. */
  onJumpToRow: (row: number, toleranceRows: number) => void;
  /** Drag: put this (fractional) row at the top of the visible area, without animation. */
  onScrollToRow: (row: number) => void;
  onWheelScroll: (deltaY: number) => void;
};

const MAX_ROW_PX = 3;
const SNAP_TOLERANCE_PX = 6;
const DRAG_THRESHOLD_PX = 3;
const SIDE_PADDING_PX = 4;
const CHANGE_BAR_PX = 3;
const MIN_CHANGE_PX = 2;
const MIN_VIEWPORT_PX = 16;
const EMPTY_CHANGE_WIDTH_RATIO = 0.35;

const kindColor: Record<NonNullable<MiniMapRow["kind"]>, string> = {
  missing: "#f87171",
  extra: "#34d399",
  changed: "#fbbf24",
  type_mismatch: "#c084fc"
};

const kindPriority: Record<NonNullable<MiniMapRow["kind"]>, number> = {
  type_mismatch: 4,
  changed: 3,
  missing: 2,
  extra: 1
};

export function MiniMap({
  rows,
  activeRow,
  firstRowTop,
  rowHeight,
  scrollTop,
  viewportHeight,
  headerHeight,
  onJumpToRow,
  onScrollToRow,
  onWheelScroll
}: MiniMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ pointerId: number; startY: number; grabOffsetRows: number; dragging: boolean } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const rowCount = Math.max(1, rows.length);
  const rowPx = size.height > 0 ? Math.min(MAX_ROW_PX, size.height / rowCount) : MAX_ROW_PX;
  const safeRowHeight = rowHeight > 0 ? rowHeight : 1;
  const firstVisibleRow = Math.max(0, (scrollTop + headerHeight - firstRowTop) / safeRowHeight);
  const visibleRowCount = Math.max(1, (viewportHeight - headerHeight) / safeRowHeight);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () =>
      setSize((current) =>
        current.width === el.clientWidth && current.height === el.clientHeight
          ? current
          : { width: el.clientWidth, height: el.clientHeight }
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      onWheelScroll(event.deltaY);
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [onWheelScroll]);

  // Draw the file silhouette: one bucket per device-pixel row, keeping the widest line and strongest change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const maxLength = rows.reduce((max, row) => Math.max(max, row.indent + row.length), 1);
    const textWidth = size.width - SIDE_PADDING_PX * 2 - CHANGE_BAR_PX;
    const charPx = Math.min(1.2, textWidth / Math.max(40, maxLength));
    const deviceRowPx = rowPx * dpr;
    const bucketCount = Math.ceil(rows.length * deviceRowPx);
    const bucketStart = new Float32Array(bucketCount).fill(Infinity);
    const bucketEnd = new Float32Array(bucketCount);
    const bucketKind = new Uint8Array(bucketCount);
    const kinds: Array<NonNullable<MiniMapRow["kind"]>> = ["extra", "missing", "changed", "type_mismatch"];

    rows.forEach((row, index) => {
      const from = Math.floor(index * deviceRowPx);
      const to = Math.max(from, Math.ceil((index + 1) * deviceRowPx) - (deviceRowPx >= 3 ? 2 : 1));
      const start = row.indent * charPx;
      const end = start + Math.max(row.length > 0 ? 2 : 0, row.length * charPx);
      for (let bucket = from; bucket <= to && bucket < bucketCount; bucket += 1) {
        if (row.length > 0) {
          bucketStart[bucket] = Math.min(bucketStart[bucket], start);
          bucketEnd[bucket] = Math.max(bucketEnd[bucket], end);
        }
        if (row.kind) bucketKind[bucket] = Math.max(bucketKind[bucket], kindPriority[row.kind]);
      }
    });

    const left = (SIDE_PADDING_PX + CHANGE_BAR_PX) * dpr;
    const maxRight = (size.width - SIDE_PADDING_PX) * dpr;
    for (let bucket = 0; bucket < bucketCount; bucket += 1) {
      const priority = bucketKind[bucket];
      const hasText = bucketEnd[bucket] > 0;
      if (!hasText && !priority) continue;
      const x = hasText ? left + bucketStart[bucket] * dpr : left;
      const right = hasText
        ? Math.min(maxRight, left + bucketEnd[bucket] * dpr)
        : left + (maxRight - left) * EMPTY_CHANGE_WIDTH_RATIO;
      ctx.fillStyle = priority ? kindColor[kinds[priority - 1]] : "rgba(184, 179, 214, 0.32)";
      ctx.fillRect(x, bucket, Math.max(dpr, right - x), 1);
    }

    // Solid bar on the left edge for each run of changed lines, at least MIN_CHANGE_PX tall so isolated changes stay visible.
    const minChangeDevicePx = MIN_CHANGE_PX * dpr;
    let bucket = 0;
    while (bucket < bucketCount) {
      const priority = bucketKind[bucket];
      if (!priority) {
        bucket += 1;
        continue;
      }
      let end = bucket;
      while (end + 1 < bucketCount && bucketKind[end + 1] === priority) end += 1;
      ctx.fillStyle = kindColor[kinds[priority - 1]];
      ctx.fillRect(SIDE_PADDING_PX * dpr - dpr, bucket, CHANGE_BAR_PX * dpr, Math.max(minChangeDevicePx, end - bucket + 1));
      bucket = end + 1;
    }
  }, [rowPx, rows, size.height, size.width]);

  const rowFromY = (clientY: number) => {
    const el = containerRef.current;
    if (!el) return 0;
    return (clientY - el.getBoundingClientRect().top - el.clientTop) / rowPx;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const row = rowFromY(event.clientY);
    const insideWindow = row >= firstVisibleRow && row <= firstVisibleRow + visibleRowCount;
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      grabOffsetRows: insideWindow ? row - firstVisibleRow : visibleRowCount / 2,
      dragging: false
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.dragging && Math.abs(event.clientY - drag.startY) < DRAG_THRESHOLD_PX) return;
    drag.dragging = true;
    onScrollToRow(rowFromY(event.clientY) - drag.grabOffsetRows);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (drag.dragging) return;
    const row = Math.min(rows.length - 1, Math.max(0, Math.floor(rowFromY(event.clientY))));
    onJumpToRow(row, Math.max(1, SNAP_TOLERANCE_PX / rowPx));
  };

  // Grow tiny windows around their true centre so they stay over the rows actually on screen.
  const trueWindowHeight = visibleRowCount * rowPx;
  const windowHeight = Math.max(MIN_VIEWPORT_PX, trueWindowHeight);
  const windowTop = Math.min(
    Math.max(0, firstVisibleRow * rowPx + trueWindowHeight / 2 - windowHeight / 2),
    Math.max(0, size.height - windowHeight)
  );

  return (
    <div
      ref={containerRef}
      className="relative w-8 shrink-0 cursor-pointer touch-none select-none overflow-hidden rounded-md border border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_70%,var(--panel))] sm:w-16"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      aria-hidden="true"
      data-testid="change-minimap"
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      {activeRow !== null ? (
        <div
          className="pointer-events-none absolute inset-x-0.5 rounded-[2px] outline outline-2 outline-white"
          data-minimap-active=""
          style={{ top: activeRow * rowPx - 1, height: Math.max(MIN_CHANGE_PX, rowPx) + 2 }}
        />
      ) : null}
      <div
        className="pointer-events-none absolute inset-x-0 border-y-2 border-white/70 bg-white/20 shadow-[0_0_0_1px_rgba(0,0,0,0.35)]"
        data-minimap-viewport=""
        style={{ top: windowTop, height: windowHeight }}
      />
    </div>
  );
}
