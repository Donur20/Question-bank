"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isNavActive, navItems } from "@/lib/navigation";

export function AppShell({
  children,
  nickname,
  isAdmin,
}: {
  children: React.ReactNode;
  nickname: string;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-navy-950 lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="app-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="sr-only">{menuOpen ? "메뉴 닫기" : "메뉴 열기"}</span>
            <MenuIcon />
          </button>
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-sm font-semibold text-white">
              N
            </span>
            <span className="text-base font-semibold tracking-tight text-navy-950">
              Nursing CBT
            </span>
          </Link>
          <p className="ml-auto hidden text-sm text-slate-500 sm:block">
            {nickname}
          </p>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 border-r border-slate-200 bg-white lg:block">
          <Navigation
            pathname={pathname}
            isAdmin={isAdmin}
            onNavigate={() => setMenuOpen(false)}
          />
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-navy-950/40"
            aria-label="메뉴 닫기"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative h-full w-72 max-w-[80vw] border-r border-slate-200 bg-white pt-4 shadow-xl">
            <Navigation
              pathname={pathname}
              id="app-navigation"
              isAdmin={isAdmin}
              onNavigate={() => setMenuOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Navigation({
  pathname,
  id,
  isAdmin,
  onNavigate,
}: {
  pathname: string;
  id?: string;
  isAdmin: boolean;
  onNavigate: () => void;
}) {
  return (
    <nav id={id} aria-label="주요 메뉴" className="px-3 py-4">
      <ul className="space-y-1">
        {navItems
          .filter((item) => !("adminOnly" in item && item.adminOnly) || isAdmin)
          .map((item) => {
            const active = isNavActive(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active
                      ? "bg-blue-50 text-blue-800"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
      </ul>
    </nav>
  );
}

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        d="M3 4.5h12M3 9h12M3 13.5h12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
