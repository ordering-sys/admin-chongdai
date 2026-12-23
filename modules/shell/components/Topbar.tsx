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
      <span className="text-maroon/50">{current.group}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-maroon/30">
        <path d="m9 18 6-6-6-6" />
      </svg>
      <span aria-current="page" className="truncate font-semibold text-maroon-dark">
        {current.label}
      </span>
    </nav>
  );
}

export function Topbar({ account }: { account?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-black/10 bg-ivory/85 px-4 backdrop-blur md:px-8">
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
