"use client";

import { useEffect, useRef, useState } from "react";
import { IconCircleCheck, IconListDetails, IconLoader2 } from "@tabler/icons-react";
import type { DiffSummary } from "@/types/diff";

type Props = {
  /** "processing" while the compare runs; "done" once the summary is known. The dialog stays mounted across both. */
  phase: "processing" | "done";
  summary: DiffSummary | null;
  onClose: () => void;
};

const COUNT_UP_MS = 700;

function useCountUp(target: number, active: boolean) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    if (target === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / COUNT_UP_MS);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target]);

  return value;
}

function StatCard({ label, color, count, ready }: { label: string; color: string; count: number; ready: boolean }) {
  const value = useCountUp(count, ready);
  const dimmed = ready && count === 0;
  return (
    <li
      className={`rounded-lg border border-[var(--border)] px-3 py-2.5 transition-opacity duration-300 ${
        dimmed ? "opacity-55" : "bg-[color-mix(in_srgb,var(--panel2)_70%,transparent)]"
      }`}
    >
      <span className="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
        {label}
      </span>
      {ready ? (
        <span className="mt-1 block h-[22px] font-mono text-[22px] font-semibold leading-none tabular-nums text-[var(--text)]">
          {value}
        </span>
      ) : (
        <span className="mt-1 block h-[22px] w-10 rounded-sm bg-slate-700/60 motion-safe:animate-pulse" aria-hidden="true" />
      )}
    </li>
  );
}

export function CompareSummaryDialog({ phase, summary, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const actionRef = useRef<HTMLButtonElement | null>(null);
  const ready = phase === "done" && summary !== null;

  const stats = [
    { label: "Changed values", count: summary?.changedValues ?? 0, color: "#f59e0b" },
    { label: "Missing in B", count: summary?.missingInB ?? 0, color: "#e24b4a" },
    { label: "Extra in B", count: summary?.extraInB ?? 0, color: "#1d9e75" },
    { label: "Type mismatches", count: summary?.typeMismatches ?? 0, color: "#a78bfa" }
  ];
  const total = stats.reduce((sum, stat) => sum + stat.count, 0);
  const hasChanges = total > 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }, []);

  useEffect(() => {
    if (ready) actionRef.current?.focus();
  }, [ready]);

  const title = !ready ? "Comparing configs" : hasChanges ? "Comparison summary" : "No differences found";
  const icon = !ready ? (
    <IconLoader2 size={20} stroke={1.75} className="motion-safe:animate-spin" />
  ) : hasChanges ? (
    <IconListDetails size={20} stroke={1.75} />
  ) : (
    <IconCircleCheck size={20} stroke={1.75} />
  );

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog mx-auto mb-4 mt-auto w-[calc(100%-1.5rem)] max-w-md rounded-xl border border-[var(--border)] bg-[var(--panel)] p-0 text-[var(--text)] shadow-[0_24px_80px_rgba(0,0,0,0.5)] sm:my-auto"
      aria-labelledby="compare-summary-title"
      aria-describedby="compare-summary-description"
      aria-busy={!ready || undefined}
      onClose={onClose}
      onCancel={(event) => {
        if (!ready) event.preventDefault();
      }}
      {...({ closedby: ready ? "any" : "none" } as Record<string, string>)}
    >
      <div className="flex items-start gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors duration-300 ${
            ready && !hasChanges
              ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
              : "border-cyan-400/25 bg-cyan-400/10 text-cyan-300"
          }`}
          aria-hidden="true"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h1 id="compare-summary-title" key={title} className="summary-fade-in text-lg font-semibold tracking-tight text-[var(--text)]">
            {title}
          </h1>
          <p
            id="compare-summary-description"
            key={`${phase}-${total}`}
            className="summary-fade-in mt-1 min-h-12 text-sm leading-6 text-[var(--muted)]"
            aria-live="polite"
          >
            {!ready ? (
              "Aligning Template A with Target B and isolating meaningful changes."
            ) : hasChanges ? (
              <>
                <strong className="text-[var(--text)]">
                  {total} {total === 1 ? "difference" : "differences"}
                </strong>{" "}
                between Template A and Target B after aligning key order.
              </>
            ) : (
              "Target B matches Template A once key order is aligned. Nothing to review."
            )}
          </p>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2 px-4 py-4 sm:px-5" aria-label="Differences by type">
        {stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} color={stat.color} count={stat.count} ready={ready} />
        ))}
      </ul>

      <form
        method="dialog"
        className="flex items-center justify-between gap-3 border-t border-[var(--border)] px-4 py-3 sm:px-5"
      >
        <span className="font-mono text-[11px] text-[var(--muted)]">
          {ready ? "" : "Processing locally in your browser"}
        </span>
        <button
          ref={actionRef}
          value="close"
          disabled={!ready}
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#0c0e11] transition-[transform,opacity] active:translate-y-px disabled:cursor-wait disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
        >
          {!ready ? "Comparing..." : hasChanges ? "Review changes" : "Close"}
        </button>
      </form>
    </dialog>
  );
}
