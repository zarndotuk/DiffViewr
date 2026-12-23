"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconArrowRight, IconMenu2, IconX } from "@tabler/icons-react";

const formatLinks = [
  { href: "/yaml-diff/", label: "YAML" },
  { href: "/json-diff/", label: "JSON" },
  { href: "/env-diff/", label: ".ENV" }
];

function isActivePath(pathname: string, href: string) {
  return pathname === href.slice(0, -1) || pathname === href;
}

export function SiteHeader() {
  const pathname = usePathname();
  const isToolPage = isActivePath(pathname, "/tool/");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function handleLogoClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (pathname === "/") {
      e.preventDefault();
      window.history.pushState(null, "", "/");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/5 bg-[#080d12]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-screen items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            onClick={handleLogoClick}
            className="inline-flex items-center gap-2 rounded-md no-underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
          >
            <Image
              src="/brand/diffviewr-mark.svg"
              alt="DiffViewr"
              width={28}
              height={28}
              className="h-7 w-7"
            />
            <span className="hidden font-sans text-[16px] font-medium tracking-[-0.2px] text-[var(--text)] min-[360px]:inline">
              DiffViewr
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 text-[14px] leading-none md:flex">
            <Link
              href="/#features"
              className="site-menu-trigger no-underline font-mono text-[13px] text-[var(--muted)] transition-colors hover:text-[var(--text)]"
            >
              How it works
            </Link>
            <span className="mx-1 h-4 w-px bg-[var(--border)]" aria-hidden="true" />
            {formatLinks.map((link) => {
              const isActive = isActivePath(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={[
                    "rounded-md px-2 py-1 font-mono text-[12px] no-underline transition-colors",
                    isActive
                      ? "bg-cyan-400/10 text-cyan-300"
                      : "text-[var(--muted)] hover:bg-white/[0.03] hover:text-[var(--text)]"
                  ].join(" ")}
                  aria-current={isActive ? "page" : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {!isToolPage ? (
            <Link
              href="/tool/"
              className="cyberpunk-button cta group inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 font-sans text-[13px] font-medium focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] active:translate-y-px sm:px-5 sm:text-[15px]"
            >
              Open Tool
              <IconArrowRight
                size={15}
                stroke={2}
                className="hidden transition-transform group-hover:translate-x-0.5 sm:block"
                aria-hidden="true"
              />
            </Link>
          ) : null}

          <button
            ref={menuButtonRef}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <IconX size={20} stroke={1.75} aria-hidden="true" />
            ) : (
              <IconMenu2 size={20} stroke={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div
        ref={menuRef}
        id="mobile-nav"
        hidden={!menuOpen}
        className="mobile-nav-panel absolute inset-x-0 top-16 border-b border-[var(--border)] bg-[#080d12]/95 backdrop-blur-md md:hidden"
      >
        <nav aria-label="Mobile" className="mx-auto flex w-full flex-col gap-1 px-4 py-3 sm:px-6">
          <Link
            href="/#features"
            className="flex min-h-11 items-center rounded-lg px-3 font-mono text-[13px] text-[var(--muted)] no-underline transition-colors hover:bg-white/[0.03] hover:text-[var(--text)]"
            onClick={() => setMenuOpen(false)}
          >
            How it works
          </Link>
          <div className="grid grid-cols-3 gap-2 pt-1">
            {formatLinks.map((link) => {
              const isActive = isActivePath(pathname, link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={[
                    "flex min-h-11 items-center justify-center rounded-lg border font-mono text-[12px] no-underline transition-colors",
                    isActive
                      ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-300"
                      : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
                  ].join(" ")}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label} diff
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
}
