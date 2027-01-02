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
- `app/signin`: email and password, then `app/signin/verify`: authenticator code (Supabase MFA).
- `modules/<feature>/{components,server,lib}`: feature code. `server/<feature>.ts` holds reads; `server/actions.ts` holds `"use server"` actions.
- `lib/`: auth (`auth/admin.ts`), Supabase clients, `audit.ts`, `format.ts`, `revalidate-guest.ts`.
- `components/ui.tsx`: shared UI (PageHeader, Skeleton, ...).
- `proxy.ts`: refreshes the session and redirects signed-out visitors (Next 16's replacement for middleware).

## Look

- Glassmorphism in the host app's brand colours: frosted panels over the logo's large linked rings (`components/Backdrop.tsx`). Tokens are in `app/globals.css`; names match the host app (`maroon` is dark green, `jade` olive).
- Put page content in `Card` (or the `glass` class), never straight on the backdrop. Use `<Card flat>` / `glass-flat` for lists of many cards. `bg-white` is see-through; pop-ups and dialogs use `bg-solid`, and dialogs are native `<dialog>` with `showModal()`, because a `fixed` element inside a glass panel is trapped in it.
- Dark mode is per device (`ThemeButton`, `night:` variant). Never hard-code hex colours; text on gold is `text-on-gold`.
- Design pictures in `public/openings/<design id>.webp` are copies of the host app's `public/templates/openings/<id>-en.webp`. Copy the new one when a design is added.

## Rules

- **Auth gate:** data goes through the service-role client (`getSupabaseAdminClient`), which bypasses RLS. Every page's content component and every Server Action must call `requireAdmin()` first. It accepts only two-step sessions (`aal2`); `getAdminSession()` also returns half-signed-in ones, so use it only under `app/signin` and `modules/auth`. The admin allowlist is `ADMIN_EMAILS`.
- **Copied rules:** `modules/invitations/lib/lifecycle.ts` and `missing.ts` copy the host app's retention policy and publish checks. Change both apps together.
- **Privacy:** never read guest names, reply messages or `gift_entries`; counts only.
- **Audit:** every manual change needs a reason (5–500 chars) and must be logged with `writeAudit()` to `admin_audit_log`. The Audit page reads the view `activity_feed`, which adds the host app's `activity_log`; that one is written by database triggers and never holds names, messages or gift details.
- **Guest pages:** after changing anything a guest sees (an invitation, payment status, music), call `revalidateGuestPages(slugs)`. After changing `templates`, call `revalidateGuestTemplates()`; `home_place` is set for a design's wedding and engagement rows together.
- **Payments:** marking a payment paid goes through the `mark_payment_paid()` RPC (the same path as the Bakong webhook). "Check with Bakong" (`lib/check-payment.ts`) asks the host app, which calls that RPC itself. Never update `payments.status` to paid directly.
- **cacheComponents:** reading cookies, the current time, or Supabase must happen inside `<Suspense>`. `getAdmin()`/`requireAdmin()` already call `await connection()` (from `next/server`), so call them before any Supabase read; outside them, call `connection()` yourself first, or prerender fails with "unstable value Date.now()". This Next version has no `io()`.
- **Schema:** migrations live in `../chongdai/supabase/migrations`. Types are in `lib/supabase/database.types.ts`; keep them in sync.
- Server-only modules call `assertServer(...)`. Never import `lib/supabase/admin` or `lib/auth` from a Client Component.
- Secrets: `.env` is local only. Never commit it or print its contents.
