import Link from "next/link";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[calc(100dvh-8rem)] w-full max-w-3xl flex-col justify-center px-6 py-16">
      <p className="font-mono text-[12px] uppercase tracking-[1.8px] text-cyan-400">
        404
      </p>
      <h1 className="mt-3 font-sans text-[clamp(2rem,4vw,3rem)] font-normal leading-tight tracking-tight text-[var(--text)]">
        Page not found.
      </h1>
      <p className="mt-4 max-w-[52ch] font-sans text-[16px] font-normal leading-relaxed tracking-normal text-[var(--muted)]">
        The page you are looking for is not available. Head back home or jump straight into the compare tool.
      </p>
      <div className="mt-6 flex flex-col gap-3 min-[390px]:flex-row">
        <Link
          href="/"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[color-mix(in_srgb,var(--panel)_80%,transparent)] px-4 py-2 font-sans text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] min-[390px]:w-fit"
        >
          <IconArrowLeft size={15} stroke={2} aria-hidden="true" />
          Back home
        </Link>
        <Link
          href="/tool/"
          className="cyberpunk-button cta group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-4 py-2 font-sans text-sm font-medium focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] active:translate-y-px min-[390px]:w-fit"
        >
          Open Tool
          <IconArrowRight size={15} stroke={2} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
