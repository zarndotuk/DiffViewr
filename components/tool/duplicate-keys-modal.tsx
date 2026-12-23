"use client";

import { useEffect, useRef } from "react";
import { IconAlertTriangle } from "@tabler/icons-react";
import type { DuplicateKeyIssue } from "@/lib/duplicateKeys";

export type DuplicateIssueGroup = {
  side: "left" | "right";
  label: string;
  editorId: string;
  issues: DuplicateKeyIssue[];
};

type Props = {
  groups: DuplicateIssueGroup[];
  onEditFile: (group: DuplicateIssueGroup) => void;
};

export function DuplicateKeysModal({ groups, onEditFile }: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const firstActionRef = useRef<HTMLButtonElement | null>(null);
  const totalIssues = groups.reduce((sum, group) => sum + group.issues.length, 0);
  const hasGroups = groups.length > 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    firstActionRef.current?.focus();
  }, [hasGroups]);

  if (!hasGroups) return null;

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog mx-auto mb-4 mt-auto flex-col w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-xl border border-[color-mix(in_srgb,var(--danger)_55%,var(--border))] bg-[var(--panel)] p-0 text-[var(--text)] shadow-[0_24px_80px_rgba(0,0,0,0.5)] open:flex sm:my-auto"
      aria-labelledby="duplicate-keys-title"
      aria-describedby="duplicate-keys-description"
      onCancel={(event) => {
        event.preventDefault();
        onEditFile(groups[0]);
      }}
    >
        <div className="shrink-0 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--danger)_12%,var(--panel))] px-4 py-4 sm:px-5">
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[1.6px] text-[var(--danger)]">
            <IconAlertTriangle size={14} stroke={2} aria-hidden="true" />
            Duplicate key validation
          </p>
          <h1 id="duplicate-keys-title" className="mt-2 text-xl font-semibold tracking-tight text-[var(--text)]">
            Duplicate keys found, fix before comparing
          </h1>
          <p id="duplicate-keys-description" className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            DiffViewr blocks last-write-wins behavior. Remove duplicates or merge values into one definition, then compare again.
          </p>
        </div>

        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          <div className="mb-3 flex items-center justify-between gap-3 font-mono text-xs text-[var(--muted)]">
            <span>{totalIssues} issue{totalIssues === 1 ? "" : "s"} found</span>
            <span>No compare bypass available</span>
          </div>

          <div className="space-y-4">
            {groups.map((group, groupIndex) => (
              <div
                key={group.side}
                className="rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--panel2)_68%,transparent)]"
              >
                <div className="flex flex-col gap-3 border-b border-[var(--border)] px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[var(--text)]">{group.label}</h2>
                    <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                      {group.issues.length} duplicate key issue{group.issues.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <button
                    ref={groupIndex === 0 ? firstActionRef : undefined}
                    type="button"
                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#0c0e11] transition-transform active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
                    onClick={() => onEditFile(group)}
                  >
                    Edit file
                  </button>
                </div>

                <div className="divide-y divide-[var(--border)]">
                  {group.issues.map((issue, index) => {
                    const showPath = issue.fileType !== "env" && Boolean(issue.path);
                    const pathLabel = issue.path === "$" ? "Root object" : issue.path;
                    return (
                      <div
                        key={`${issue.key}-${issue.path ?? "global"}-${index}`}
                        className="grid gap-2 px-3 py-3 text-sm sm:grid-cols-[minmax(8rem,1fr)_minmax(10rem,1.5fr)_auto_auto]"
                      >
                        <div>
                          <div className="font-mono text-xs text-[var(--muted)]">Key</div>
                          <div className="mt-1 break-all font-mono text-[var(--text)]">{issue.key}</div>
                        </div>
                        {showPath ? (
                          <div>
                            <div className="font-mono text-xs text-[var(--muted)]">Path</div>
                            <div className="mt-1 break-all font-mono text-[var(--text)]">{pathLabel}</div>
                          </div>
                        ) : (
                          <div className="hidden sm:block" aria-hidden="true" />
                        )}
                        <div className="sm:text-right">
                          <div className="font-mono text-xs text-[var(--muted)]">Line</div>
                          <div className="mt-1 font-mono text-[var(--text)]">
                            {typeof issue.line === "number" ? issue.line : "Unknown"}
                          </div>
                        </div>
                        <div className="sm:text-right">
                          <div className="font-mono text-xs text-[var(--muted)]">Occurrences</div>
                          <div className="mt-1 font-mono text-[var(--text)]">{issue.occurrences}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
    </dialog>
  );
}
