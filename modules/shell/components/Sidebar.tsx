import { Suspense } from "react";
import { getAdmin } from "@/lib/auth/admin";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { signOut } from "@/modules/auth/server/actions";
import { Logo } from "./Logo";
import { SidebarFrame } from "./MobileNav";
import { NavLinks, NavList } from "./NavLinks";

async function SidebarAccount() {
  const admin = await getAdmin();
  if (!admin) return <NavLinks />;
  const { count } = await getSupabaseAdminClient()
    .from("payments")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return (
    <>
      <NavLinks pendingCount={count ?? 0} />
      <div className="mt-auto flex items-center gap-3 rounded-xl border-t border-white/10 bg-black/20 p-3 ring-1 ring-white/5">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold/90 text-sm font-semibold uppercase text-maroon-dark"
        >
          {admin.email[0]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-wider text-gold/70">Signed in</p>
          <p className="truncate text-xs text-gold-soft" title={admin.email}>
            {admin.email}
          </p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            aria-label="Sign out"
            title="Sign out"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg bg-white/5 text-gold-soft/80 ring-1 ring-white/10 transition-colors hover:bg-red-500/20 hover:text-ivory hover:ring-red-400/30"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5M21 12H9" />
            </svg>
          </button>
        </form>
      </div>
    </>
  );
}

export function Sidebar() {
  return (
    <SidebarFrame>
      <div className="border-b border-white/10 px-3 pb-6">
        <Logo />
      </div>
      <Suspense fallback={<NavList pathname={null} />}>
        <SidebarAccount />
      </Suspense>
    </SidebarFrame>
  );
}
