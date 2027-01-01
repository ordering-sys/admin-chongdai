"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { MenuButton } from "./MobileNav";
import { items } from "./NavLinks";

// usePathname() is runtime-only, so the breadcrumb sits in its own Suspense
// boundary instead of blocking prerendering of the whole shell.
function Breadcrumb() {
  const pathname = usePathname();
  const current =
    items.find((item) => (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href))) ?? items[0];

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
      <span className="text-muted">{current.group}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted">
        <path d="m9 18 6-6-6-6" />
      </svg>
      <span aria-current="page" className="truncate font-semibold text-maroon-dark">
        {current.label}
      </span>
    </nav>
  );
}

/** Phones only: from `md` the sidebar has the account and each page has its own header. */
export function Topbar({ account }: { account?: ReactNode }) {
  return (
    <header className="glass sticky top-3 z-20 flex h-15 items-center justify-between gap-4 rounded-card px-4 shadow-card md:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <MenuButton />
        <Suspense fallback={null}>
          <Breadcrumb />
        </Suspense>
      </div>
      <div className="flex shrink-0 items-center">{account}</div>
    </header>
  );
}
