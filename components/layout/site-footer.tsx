import Link from "next/link";
import { IconBrandGithub } from "@tabler/icons-react";

const REPO_URL = "https://github.com/zarndotuk/DiffViewr";

const footerLinks = [
  { href: "/tool/", label: "Tool" },
  { href: "/json-diff/", label: "JSON diff" },
  { href: "/yaml-diff/", label: "YAML diff" },
  { href: "/env-diff/", label: ".ENV diff" }
];

const linkClass =
  "rounded-sm text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--border)]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 py-8 text-xs text-[var(--muted)] sm:px-0 lg:px-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <span className="font-sans text-[14px] font-medium text-[var(--text)]">DiffViewr</span>
            <span>Free forever · Privacy-first · Static export</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[12px]">
            {footerLinks.map((link) => (
              <Link key={link.href} href={link.href} className={linkClass}>
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-[color-mix(in_srgb,var(--border)_60%,transparent)] pt-4 font-mono text-[11px] sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[color-mix(in_srgb,var(--muted)_72%,transparent)]">
            Built with{" "}
            <a className={linkClass} href="https://nextjs.org/" target="_blank" rel="noopener noreferrer">
              Next.js
            </a>
            {" + "}
            <a className={linkClass} href="https://posthog.com/" target="_blank" rel="noopener noreferrer">
              PostHog
            </a>
          </span>
          <a
            className={`${linkClass} inline-flex items-center gap-1.5`}
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconBrandGithub size={14} stroke={1.75} aria-hidden="true" />
            GitHub Repo
          </a>
        </div>
      </div>
    </footer>
  );
}
