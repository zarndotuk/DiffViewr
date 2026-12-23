"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { IconCheck, IconCopy, IconRefresh, IconStarFilled } from "@tabler/icons-react";
import type { CompareResult } from "@/types/diff";
import type { ShikiLang, ShikiTokenLine } from "@/lib/shiki/getHighlighter";
import type { SupportedFormat } from "@/lib/validateInput";

type VisualComparePanelProps = {
  result: CompareResult;
};

const VisualComparePanel = dynamic<VisualComparePanelProps>(
  () =>
    import("@/components/compare/visual-compare-panel").then(
      (mod) => mod.VisualComparePanel
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="min-h-[360px] rounded-xl border border-[var(--border)] bg-[var(--panel)] p-4 text-[14px] text-[var(--muted)]"
        role="status"
        aria-live="polite"
      >
        <div className="grid grid-cols-2 gap-4">
          {[0, 1].map((pane) => (
            <div key={pane} className="space-y-3">
              <div className="h-3 w-24 rounded-sm bg-slate-700 motion-safe:animate-pulse" />
              <div className="h-2 w-full rounded-sm bg-slate-800 motion-safe:animate-pulse" />
              <div className="h-2 w-5/6 rounded-sm bg-slate-800 motion-safe:animate-pulse" />
              <div className="h-2 w-2/3 rounded-sm bg-slate-800 motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
        <span className="sr-only">Loading visual compare...</span>
      </div>
    )
  }
);

export type OutputSectionProps = {
  panelClass: string;
  inputClass: string;
  buttonBase: string;
  buttonPrimary: string;
  canCopy: boolean;
  onCopyResult: () => Promise<boolean>;
  onStartAgain: () => void;
  activeTab: "result" | "compare";
  setActiveTab: (tab: "result" | "compare") => void;
  resultText: string | null;
  resultFormat: SupportedFormat;
  compare: CompareResult | null;
  showFeedbackPrompt?: boolean;
  rating: number;
  onRate: (value: number) => void;
  onDismissFeedback: () => void;
  onSubmitFeedback: () => void;
};

export function OutputSection({
  panelClass,
  inputClass,
  buttonBase,
  buttonPrimary,
  canCopy,
  onCopyResult,
  onStartAgain,
  activeTab,
  setActiveTab,
  resultText,
  resultFormat,
  compare,
  showFeedbackPrompt,
  rating,
  onRate,
  onDismissFeedback,
  onSubmitFeedback
}: OutputSectionProps) {
  const isOutputVisible = Boolean(resultText || compare);
  const hasResultText = Boolean(resultText?.length);

  const [tokens, setTokens] = useState<ShikiTokenLine[] | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const copyResetRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(copyResetRef.current), []);

  async function handleCopy() {
    const ok = await onCopyResult();
    setCopyState(ok ? "copied" : "failed");
    window.clearTimeout(copyResetRef.current);
    copyResetRef.current = window.setTimeout(() => setCopyState("idle"), 2000);
  }

  useEffect(() => {
    if (activeTab !== "result" || !resultText) {
      setTokens(null);
      return;
    }

    let active = true;
    const lineCount = resultText.split("\n").length;
    if (lineCount > 3000 || resultText.length > 300_000) return;

    const lang: ShikiLang =
      resultFormat === "yaml"
        ? "yaml"
        : resultFormat === "env"
          ? "dotenv"
          : "json";

    void import("@/lib/shiki/getHighlighter")
      .then(({ shikiTokenizeLines }) =>
        shikiTokenizeLines({ code: resultText, lang })
      )
      .then((lines) => {
        if (active) setTokens(lines);
      })
      .catch(() => {
        // Plain text remains available when highlighting fails.
      });

    return () => {
      active = false;
    };
  }, [activeTab, resultFormat, resultText]);

  function renderTokenLine(tokens: ShikiTokenLine | undefined, fallbackText: string) {
    if (!tokens) return <span className="json-code whitespace-pre">{fallbackText}</span>;
    return (
      <span className="json-code">
        {tokens.map((t, i) => (
          <span key={i} style={t.color ? { color: t.color } : undefined}>
            {t.content}
          </span>
        ))}
      </span>
    );
  }

  const containerStyles = {
    backgroundColor: "var(--panel)",
    color: "var(--text)"
  };

  if (!isOutputVisible) return null;

  const tabBase =
    "px-3 py-2 border-b-2 border-transparent font-sans text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";
  const activeTabClass = `${tabBase} border-cyan-400 text-[var(--text)]`;
  const inactiveTabClass = `${tabBase} text-[var(--muted)] hover:text-[var(--text)]`;
  const ghostActionClass =
    "inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent font-sans text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";
  const primaryActionClass =
    "inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[var(--border)] bg-transparent font-sans text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <section className={`${panelClass} mt-2 sm:mt-4`}>
      <div className="mb-3 flex flex-col gap-3 border-b border-[var(--border)] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        <div className="grid grid-cols-2 gap-1 sm:flex sm:flex-wrap">
          <button
            className={activeTab === "compare" ? activeTabClass : inactiveTabClass}
            onClick={() => setActiveTab("compare")}
            type="button"
            aria-pressed={activeTab === "compare"}
          >
            Visual Compare
          </button>
          <button
            className={activeTab === "result" ? activeTabClass : inactiveTabClass}
            onClick={() => setActiveTab("result")}
            type="button"
            aria-pressed={activeTab === "result"}
          >
            Reordered Result
          </button>
        </div>
        <div className="grid grid-cols-2 items-center gap-2 pb-3 sm:flex sm:pb-2">
          <button className={ghostActionClass} onClick={onStartAgain} type="button">
            <IconRefresh size={16} stroke={2} className="shrink-0" aria-hidden="true" />
            Start again
          </button>
          {hasResultText ? (
            <button className={primaryActionClass} onClick={() => void handleCopy()} type="button" disabled={!canCopy}>
              {copyState === "copied" ? (
                <IconCheck size={16} stroke={2.25} className="shrink-0 text-[var(--ok)]" aria-hidden="true" />
              ) : (
                <IconCopy size={16} stroke={2} className="shrink-0" aria-hidden="true" />
              )}
              <span aria-live="polite">
                {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy aligned B"}
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {activeTab === "result" ? (
        <>
          <h2 className="mb-2 font-sans text-[18px] font-normal leading-tight tracking-tight text-[var(--text)]">Reordered result</h2>
          <div className="mb-2 font-sans text-[14px] font-normal leading-relaxed tracking-normal text-[var(--muted)]">
            This is <strong>B</strong> with only the <strong>key order</strong> adjusted to match{" "}
            <strong>A</strong> (diff-friendly). Values are unchanged.
          </div>
              <div className="json-view overflow-x-auto border border-[var(--border)] font-mono text-[13px] leading-relaxed p-3 rounded-xl sm:text-[14px]"
               style={containerStyles}>
             {resultText ? resultText.split('\n').map((line, i) => (
               <div key={i} className="json-editor-line">
                 <span className="json-lineno" aria-hidden="true" style={{ color: containerStyles.color, opacity: "0.85" }}>
                   {i + 1}
                 </span>
                 {renderTokenLine(tokens?.[i], line)}
               </div>
             )) : (
              <span className="text-[var(--muted)]" style={{ color: containerStyles.color, opacity: "0.85" }}>
                Aligned output appears here.
              </span>
            )}
          </div>
        </>
      ) : (
        <>
          {compare ? (
            <>
              <VisualComparePanel result={compare} />
              {showFeedbackPrompt ? (
                <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[color-mix(in_srgb,var(--accent)_28%,var(--border))] bg-[color-mix(in_srgb,var(--panel)_88%,transparent)] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-sans text-[14px] font-medium text-[var(--text)]">
                      How was the visual compare?
                    </div>
                    <p className="mt-1 font-sans text-[13px] text-[var(--muted)]">
                      A quick rating helps improve the compare view.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                            rating >= star
                              ? "text-[var(--accent)]"
                              : "text-[var(--muted)] hover:text-[var(--text)]"
                          }`}
                          role="radio"
                          aria-checked={rating === star}
                          aria-label={`${star} star${star === 1 ? "" : "s"}`}
                          onClick={() => onRate(star)}
                        >
                          <IconStarFilled size={20} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                    <button className={ghostActionClass} type="button" onClick={onDismissFeedback}>
                      Not now
                    </button>
                    <button
                      className={buttonPrimary}
                      type="button"
                      onClick={onSubmitFeedback}
                      disabled={rating === 0}
                    >
                      Send
                    </button>
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <div className="text-[14px] text-[var(--muted)]">
              Run <strong>Compare configs</strong> to see differences.
            </div>
          )}
        </>
      )}
    </section>
  );
}
