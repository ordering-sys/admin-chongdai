"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/format";

const MobileNavContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({
  open: false,
  setOpen: () => {},
});

export function MobileNavProvider({ children }: { children: ReactNode }) {
  // No usePathname() here: it would block prerendering of every admin route.
  // The drawer closes when a link inside it is clicked (see SidebarFrame).
  const [open, setOpen] = useState(false);

  // Close on Escape and lock page scroll while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return <MobileNavContext value={{ open, setOpen }}>{children}</MobileNavContext>;
}

export function SidebarFrame({ children }: { children: ReactNode }) {
  const { open, setOpen } = use(MobileNavContext);
  return (
    <>
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-30 bg-black/50 backdrop-blur-sm transition-opacity md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <nav
        id="admin-sidebar"
        aria-label="Admin"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex h-screen w-72 flex-col gap-6 overflow-y-auto border-r border-black/20 bg-linear-to-b from-maroon-dark to-[#4a111a] px-3 pt-6 pb-4 text-gold-soft shadow-2xl transition-transform duration-200",
          "md:sticky md:top-0 md:z-auto md:w-64 md:shrink-0 md:translate-x-0 md:shadow-none",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {children}
      </nav>
    </>
  );
}

export function MenuButton() {
  const { open, setOpen } = use(MobileNavContext);
  return (
    <button
      type="button"
      onClick={() => setOpen(!open)}
      aria-label={open ? "Close menu" : "Open menu"}
      aria-expanded={open}
      aria-controls="admin-sidebar"
      className="-ml-1.5 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-maroon-dark transition-colors hover:bg-maroon/10 md:hidden"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>
  );
}
