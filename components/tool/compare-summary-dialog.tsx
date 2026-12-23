"use client";

import { useEffect, useRef } from "react";
import { IconCircleCheck, IconListDetails } from "@tabler/icons-react";
import type { DiffSummary } from "@/types/diff";

type Props = {
  summary: DiffSummary;
  onClose: () => void;
};

export function CompareSummaryDialog({ summary, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const stats = [
    { label: "Changed values", count: summary.changedValues, color: "#f59e0b" },
    { label: "Missing in B", count: summary.missingInB, color: "#e24b4a" },
    { label: "Extra in B", count: summary.extraInB, color: "#1d9e75" },
    { label: "Type mismatches", count: summary.typeMismatches, color: "#a78bfa" }
  ];
  const total = stats.reduce((sum, stat) => sum + stat.count, 0);
  const hasChanges = total > 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    closeButtonRef.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog mx-auto mb-4 mt-auto w-[calc(100%-1.5rem)] max-w-md rounded-xl border border-[var(--border)] bg-[var(--panel)] p-0 text-[var(--text)] shadow-[0_24px_80px_rgba(0,0,0,0.5)] sm:my-auto"
      aria-labelledby="compare-summary-title"
      aria-describedby="compare-summary-description"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="flex items-start gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-5">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
            hasChanges
              ? "border-cyan-400/25 bg-cyan-400/10 text-cyan-300"
              : "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
          }`}
          aria-hidden="true"
        >
          {hasChanges ? <IconListDetails size={20} stroke={1.75} /> : <IconCircleCheck size={20} stroke={1.75} />}
        </span>
        <div>
          <h1 id="compare-summary-title" className="text-lg font-semibold tracking-tight text-[var(--text)]">
            {hasChanges ? "Comparison summary" : "No differences found"}
          </h1>
          <p id="compare-summary-description" className="mt-1 text-sm leading-6 text-[var(--muted)]">
            {hasChanges ? (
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
          <li
            key={stat.label}
            className={`rounded-lg border border-[var(--border)] px-3 py-2.5 ${
              stat.count > 0 ? "bg-[color-mix(in_srgb,var(--panel2)_70%,transparent)]" : "opacity-55"
            }`}
          >
            <span className="flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: stat.color }} aria-hidden="true" />
              {stat.label}
            </span>
            <span className="mt-1 block font-mono text-[22px] font-semibold leading-none text-[var(--text)]">
              {stat.count}
            </span>
          </li>
        ))}
      </ul>

      <form method="dialog" className="flex justify-end border-t border-[var(--border)] px-4 py-3 sm:px-5">
        <button
          ref={closeButtonRef}
          value="close"
          className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#0c0e11] transition-transform active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)] sm:w-auto"
        >
          {hasChanges ? "Review changes" : "Close"}
        </button>
      </form>
    </dialog>
  );
}
