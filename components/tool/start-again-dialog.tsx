"use client";

import { useEffect, useRef } from "react";

type Props = {
  onConfirm: () => void;
  onClose: () => void;
};

export function StartAgainDialog({ onConfirm, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const stayButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    stayButtonRef.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog mx-auto mb-4 mt-auto w-[calc(100%-1.5rem)] max-w-md rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 text-[var(--text)] shadow-[0_24px_80px_rgba(0,0,0,0.5)] sm:my-auto sm:p-5"
      aria-labelledby="start-again-title"
      aria-describedby="start-again-description"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <h1 id="start-again-title" className="text-lg font-semibold tracking-tight text-[var(--text)]">
        Start a new comparison?
      </h1>
      <p id="start-again-description" className="mt-2 text-sm leading-6 text-[var(--muted)]">
        This clears both editors and the current comparison result.
      </p>
      <form method="dialog" className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          ref={stayButtonRef}
          value="cancel"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
        >
          Stay here
        </button>
        <button
          type="button"
          className="inline-flex min-h-10 items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#0c0e11] transition-transform active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]"
          onClick={onConfirm}
        >
          Start new comparison
        </button>
      </form>
    </dialog>
  );
}
