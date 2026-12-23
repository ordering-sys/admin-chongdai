@AGENTS.md

# Chongdai Admin

Staff console for the Chongdai invitation app (`../chongdai`). Shares that app's Supabase project. See README.md for pages and setup.

## Commands

- `npm run dev` (port 3000; `npm run dev -- -p 3001` when the host app is running too)
- `npm run build`, `npm run lint`, `npx tsc --noEmit`
- No test suite: verify with tsc, lint, and a build.

## Stack

Next.js 16.5 (App Router, `cacheComponents: true`, `partialPrefetching`), React 19.3, Tailwind 4 via Turbopack, Supabase (`@supabase/ssr` + `supabase-js`). Read `node_modules/next/dist/docs/` before using Next APIs: they differ from older versions.

## Layout

- `app/(admin)/<route>/page.tsx`: thin pages. They render a header plus `<Suspense>` around an async `*Content` component.
- `app/signin`: email OTP sign-in.
- `modules/<feature>/{components,server,lib}`: feature code. `server/<feature>.ts` holds reads; `server/actions.ts` holds `"use server"` actions.
- `lib/`: auth (`auth/admin.ts`), Supabase clients, `audit.ts`, `format.ts`, `revalidate-guest.ts`.
- `components/ui.tsx`: shared UI (PageHeader, Skeleton, ...).
- `proxy.ts`: refreshes the session and redirects signed-out visitors (Next 16's replacement for middleware).

## Rules

- **Auth gate:** data goes through the service-role client (`getSupabaseAdminClient`), which bypasses RLS. Every page's content component and every Server Action must call `requireAdmin()` first. The admin allowlist is `ADMIN_EMAILS`.
- **Audit:** every manual change needs a reason (5–500 chars) and must be logged with `writeAudit()` to `admin_audit_log`.
- **Guest pages:** after changing anything a guest sees (an invitation, payment status, music), call `revalidateGuestPages(slugs)`.
- **Payments:** marking a payment paid goes through the `mark_payment_paid()` RPC (the same path as the Bakong webhook). Never update `payments.status` to paid directly.
- **cacheComponents:** reading cookies, the current time, or Supabase must happen inside `<Suspense>`. `getAdmin()`/`requireAdmin()` already call `await connection()` (from `next/server`), so call them before any Supabase read; outside them, call `connection()` yourself first, or prerender fails with "unstable value Date.now()". This Next version has no `io()`.
- **Schema:** migrations live in `../chongdai/supabase/migrations`. Types are in `lib/supabase/database.types.ts`; keep them in sync.
- Server-only modules call `assertServer(...)`. Never import `lib/supabase/admin` or `lib/auth` from a Client Component.
- Secrets: `.env` is local only. Never commit it or print its contents.
