"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";

type Item = { href: string; label: string; group: string; icon: ReactNode };

export const items: Item[] = [
  { group: "Main", href: "/", label: "Overview", icon: <><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></> },
  { group: "Main", href: "/payments", label: "Payments", icon: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></> },
  { group: "Content", href: "/invitations", label: "Invitations", icon: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></> },
  { group: "Content", href: "/hosts", label: "Hosts", icon: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></> },
  { group: "Content", href: "/templates", label: "Templates & plans", icon: <><rect x="3" y="3" width="18" height="6" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="15" y="13" width="6" height="8" rx="1" /></> },
  { group: "Content", href: "/music", label: "Music library", icon: <><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></> },
  { group: "System", href: "/audit", label: "Audit log", icon: <path d="M4 6h16M4 12h10M4 18h6" /> },
];

const groups = ["Main", "Content", "System"];

export function NavLinks({ pendingCount }: { pendingCount?: number }) {
  return <NavList pathname={usePathname()} pendingCount={pendingCount} />;
}

// Pathname-free list for Suspense fallbacks: usePathname() there would block prerendering.
export function NavList({ pathname, pendingCount }: { pathname: string | null; pendingCount?: number }) {
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group}>
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold/70">{group}</p>
          <ul className="flex flex-col gap-0.5">
            {items
              .filter((item) => item.group === group)
              .map((item) => {
                const active = pathname !== null && (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-white/10 font-semibold text-ivory before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-gold"
                          : "text-gold-soft/80 hover:bg-white/5 hover:text-ivory",
                      )}
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className={cn("shrink-0", active ? "text-gold-light" : "text-gold-soft/60 group-hover:text-gold-light")}
                      >
                        {item.icon}
                      </svg>
                      {item.label}
                      {item.href === "/payments" && pendingCount ? (
                        <span
                          className="ml-auto min-w-5 rounded-full bg-gold px-1.5 text-center text-[11px] font-bold leading-5 text-maroon-dark"
                          aria-label={`${pendingCount} pending`}
                        >
                          {pendingCount}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </div>
  );
}
