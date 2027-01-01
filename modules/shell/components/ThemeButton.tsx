"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const isDark = () => document.documentElement.dataset.theme === "dark";

/** Switches dark mode. The choice is kept on this device; the root layout applies it before first paint. */
export function ThemeButton() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    if (dark) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = "dark";
    listeners.forEach((fn) => fn());
    try {
      localStorage.setItem("chongdai-admin.theme", dark ? "light" : "dark");
    } catch {
      // Storage may be blocked. Keep the choice for this visit.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[14px] border border-line font-semibold transition-colors hover:bg-white"
    >
      {dark ? "Use light mode" : "Use dark mode"}
    </button>
  );
}
