"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { IconAlertTriangle, IconChevronRight, IconCircleCheck } from "@tabler/icons-react";
import { renderTokens } from "@/components/code/token-spans";
import { FormatBadge } from "@/components/tool/format-badge";
import { useFormatDetection } from "@/hooks/use-format-detection";
import { guessLang, tokenizeLines } from "@/lib/highlight/tokenize";
import type { ValidationResult } from "@/lib/validateInput";

const MAX_HIGHLIGHT_LINES = 20_000;
const MAX_HIGHLIGHT_CHARS = 1_000_000;
const OVERSCAN_LINES = 30;
const FALLBACK_LINE_HEIGHT = 26;
const FALLBACK_VIEWPORT_HEIGHT = 600;

const highlightedTextareaStyle: CSSProperties = {
  color: "transparent",
  background: "transparent",
  caretColor: "var(--text)"
};

type Props = {
  panelClass: string;
  inputClass: string;
  jsonInputSizeClass: string;
  buttonBase: string;
  isOutputVisible: boolean;
  inputsCollapsed: boolean;
  onToggleInputsCollapsed: () => void;
  refText: string;
  setRefText: (v: string) => void;
  targetText: string;
  setTargetText: (v: string) => void;
  validationA: ValidationResult | null;
  validationB: ValidationResult | null;
  onJumpToLineA: (lineNumber: number) => void;
  onJumpToLineB: (lineNumber: number) => void;
  onShowDuplicateIssuesA: () => void;
  onShowDuplicateIssuesB: () => void;
  onPasteA: () => void;
  onPasteB: () => void;
};

type ConfigInputPanelProps = {
  panelClass: string;
  inputClass: string;
  jsonInputSizeClass: string;
  id: string;
  side: "A" | "B";
  sideBadgeClass: string;
  label: string;
  collapsedLabel: string;
  subLabel: string;
  placeholder: string;
  value: string;
  setValue: (v: string) => void;
  validation: ValidationResult | null;
  collapsed: boolean;
  onJumpToLine: (lineNumber: number) => void;
  onShowDuplicateIssues: () => void;
  onPaste: () => void;
  headerAction?: ReactNode;
};

function ConfigInputPanel({
  panelClass,
  inputClass,
  jsonInputSizeClass,
  id,
  side,
  sideBadgeClass,
  label,
  collapsedLabel,
  subLabel,
  placeholder,
  value,
  setValue,
  validation,
  collapsed,
  onJumpToLine,
  onShowDuplicateIssues,
  onPaste,
  headerAction
}: ConfigInputPanelProps) {
  const detection = useFormatDetection(value, { debounceMs: 3500 });
  const errorLine =
    validation && !validation.valid && typeof validation.line === "number"
      ? validation.line
      : null;
  const duplicateIssues = validation && !validation.valid ? validation.issues ?? [] : [];
  const hasDuplicateIssues = duplicateIssues.length > 0;
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(1, value.split(/\r\n|\r|\n/).length) }, (_, index) => index + 1),
    [value]
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [metrics, setMetrics] = useState({ lineHeight: FALLBACK_LINE_HEIGHT, height: FALLBACK_VIEWPORT_HEIGHT });

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    const measure = () => {
      const lineHeight = Number.parseFloat(window.getComputedStyle(el).lineHeight) || FALLBACK_LINE_HEIGHT;
      const height = el.clientHeight || FALLBACK_VIEWPORT_HEIGHT;
      setMetrics((current) =>
        current.lineHeight === lineHeight && current.height === height ? current : { lineHeight, height }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [collapsed]);

  const tokenLines = useMemo(() => {
    if (!value || lineNumbers.length > MAX_HIGHLIGHT_LINES || value.length > MAX_HIGHLIGHT_CHARS) {
      return null;
    }
    return tokenizeLines(value, guessLang(value));
  }, [lineNumbers.length, value]);

  const firstLine = Math.max(0, Math.floor(scrollTop / metrics.lineHeight) - OVERSCAN_LINES);
  const lastLine = Math.ceil((scrollTop + metrics.height) / metrics.lineHeight) + OVERSCAN_LINES;

  const highlighted = useMemo(() => {
    if (!tokenLines) return null;
    return tokenLines.slice(firstLine, lastLine).map((tokens, offset) => (
      <Fragment key={firstLine + offset}>
        {renderTokens(tokens)}
        {"\n"}
      </Fragment>
    ));
  }, [firstLine, lastLine, tokenLines]);

  return (
    <section className={panelClass}>
      <div className="panel-wrapper rounded-xl border border-[var(--border)] focus-within:outline-hidden">
        <div className="flex min-h-12 items-center justify-between gap-2 rounded-t-xl border-b border-[var(--border)] bg-[var(--panel)] px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className={sideBadgeClass}>{side}</span>
            <label htmlFor={id} className="font-mono text-[12px] font-medium text-[var(--text)]">
              {label}
            </label>
            <span className="font-mono text-[11px] text-[var(--muted)] hidden sm:inline">
              {subLabel}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={detection.isDetecting ? "opacity-70" : undefined}>
              <FormatBadge format={detection.format} />
            </span>
            {headerAction}
          </div>
        </div>

        {collapsed ? (
          <div className="p-3 text-[14px] text-[var(--muted)]">
            Collapsed. {collapsedLabel} has <strong>{value.length.toLocaleString()}</strong>{" "}
            characters.
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-b-xl">
            <div
              className="pointer-events-none absolute bottom-0 left-0 top-0 z-10 w-12 overflow-hidden border-r border-[var(--border)] bg-[color-mix(in_srgb,var(--panel2)_70%,var(--panel))] py-3 pr-2 text-right font-mono text-[16px] leading-relaxed text-[var(--muted)] opacity-65 sm:text-[14px]"
              aria-hidden="true"
            >
              <div style={{ transform: `translateY(-${scrollTop}px)` }}>
                {lineNumbers.map((lineNumber) => (
                  <div key={lineNumber}>{lineNumber}</div>
                ))}
              </div>
            </div>
            {highlighted ? (
              <pre
                className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre rounded-b-xl bg-[var(--panel)] p-3 pl-16 font-mono text-[16px] leading-relaxed text-[var(--text)] sm:text-[14px]"
                aria-hidden="true"
              >
                <code
                  className="block [font:inherit]"
                  style={{
                    transform: `translate(${-scrollLeft}px, ${firstLine * metrics.lineHeight - scrollTop}px)`
                  }}
                >
                  {highlighted}
                </code>
              </pre>
            ) : null}
            <textarea
              ref={textareaRef}
              id={id}
              className={`${inputClass} ${jsonInputSizeClass} relative block rounded-t-none pl-16`}
              style={highlighted ? highlightedTextareaStyle : undefined}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onScroll={(event) => {
                setScrollTop(event.currentTarget.scrollTop);
                setScrollLeft(event.currentTarget.scrollLeft);
              }}
              onPaste={() => {
                detection.markNextChangeImmediate();
                onPaste();
              }}
              placeholder={placeholder}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              inputMode="text"
              enterKeyHint="done"
              wrap="off"
              aria-invalid={validation ? !validation.valid : undefined}
              aria-busy={detection.isDetecting || undefined}
              suppressHydrationWarning
            />
          </div>
        )}
      </div>
      {!collapsed ? (
        <>
          {validation && !validation.valid && hasDuplicateIssues && (
            <button
              type="button"
              className="mt-2 flex w-full items-center justify-between gap-3 rounded-lg border border-red-400/50 bg-red-400/10 p-3 text-left text-sm text-red-200 transition-colors hover:bg-red-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--danger)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
              onClick={onShowDuplicateIssues}
              aria-label={`Show duplicate key details for ${label}`}
              suppressHydrationWarning
            >
              <span className="flex items-start gap-2">
                <IconAlertTriangle size={16} stroke={2} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Duplicate keys found.</strong> Fix before comparing.
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-red-100/85">
                View details
                <IconChevronRight size={14} stroke={2} aria-hidden="true" />
              </span>
            </button>
          )}
          {validation && !validation.valid && !hasDuplicateIssues && (
            <div
              className="mt-2 flex items-start gap-2 rounded-lg border border-red-400/50 bg-red-400/10 p-3 text-sm text-red-300"
              role="alert"
              aria-live="polite"
              suppressHydrationWarning
            >
              <IconAlertTriangle size={16} stroke={2} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">
              <strong>Invalid {String(validation.format).toUpperCase()}:</strong> {validation.error}
              {errorLine !== null ? (
                <>
                  <span> (line {errorLine})</span>{" "}
                  <button
                    type="button"
                    className="underline underline-offset-2 hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--danger)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
                    onClick={() => onJumpToLine(errorLine)}
                    aria-label={`Jump to line ${errorLine}`}
                  >
                    Jump
                  </button>
                </>
              ) : null}
              </span>
            </div>
          )}
          {validation && validation.valid && value.trim() && (
            <div
              className="mt-2 flex items-center gap-2 rounded-lg border border-green-400/50 bg-green-400/10 px-3 py-2 text-sm text-green-300"
              aria-live="polite"
              suppressHydrationWarning
            >
              <IconCircleCheck size={16} stroke={2} className="shrink-0" aria-hidden="true" />
              Valid {String(validation.format).toUpperCase()} detected ({value.length.toLocaleString()} characters)
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}

export function JsonInputGrid({
  panelClass,
  inputClass,
  jsonInputSizeClass,
  buttonBase,
  isOutputVisible,
  inputsCollapsed,
  onToggleInputsCollapsed,
  refText,
  setRefText,
  targetText,
  setTargetText,
  validationA,
  validationB,
  onJumpToLineA,
  onJumpToLineB,
  onShowDuplicateIssuesA,
  onShowDuplicateIssuesB,
  onPasteA,
  onPasteB
}: Props) {
  const collapsed = isOutputVisible && inputsCollapsed;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-8">
      <ConfigInputPanel
        panelClass={panelClass}
        inputClass={inputClass}
        jsonInputSizeClass={jsonInputSizeClass}
        id="reference-json"
        side="A"
        sideBadgeClass="flex h-5 w-5 items-center justify-center rounded-sm border border-cyan-400/40 font-mono text-[10px] text-cyan-400 shrink-0"
        label="Template"
        collapsedLabel="A"
        subLabel="— source of truth, key order reference"
        placeholder="Paste Template A here (JSON, YAML or .env)..."
        value={refText}
        setValue={setRefText}
        validation={validationA}
        collapsed={collapsed}
        onJumpToLine={onJumpToLineA}
        onShowDuplicateIssues={onShowDuplicateIssuesA}
        onPaste={onPasteA}
        headerAction={
          isOutputVisible ? (
            <button
              className={buttonBase}
              type="button"
              aria-expanded={!inputsCollapsed}
              onClick={onToggleInputsCollapsed}
            >
              {inputsCollapsed ? "Expand inputs" : "Collapse inputs"}
            </button>
          ) : null
        }
      />

      <ConfigInputPanel
        panelClass={panelClass}
        inputClass={inputClass}
        jsonInputSizeClass={jsonInputSizeClass}
        id="target-json"
        side="B"
        sideBadgeClass="flex h-5 w-5 items-center justify-center rounded-sm border border-[var(--border)] font-mono text-[10px] text-[var(--muted)] shrink-0"
        label="Target"
        collapsedLabel="B"
        subLabel="— your environment config"
        placeholder="Paste Target B here (JSON, YAML or .env)..."
        value={targetText}
        setValue={setTargetText}
        validation={validationB}
        collapsed={collapsed}
        onJumpToLine={onJumpToLineB}
        onShowDuplicateIssues={onShowDuplicateIssuesB}
        onPaste={onPasteB}
      />
    </div>
  );
}
