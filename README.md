# Chongdai Admin

Staff console for the Chongdai invitation app (`../chongdai`). It uses the same Supabase project.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Overview: money received over 7 or 30 days (by plan, per day), payments pending over 15 minutes (mark paid or expired right there), live invitations, drafts, guest replies and opens, latest payments, the week's most chosen designs, latest admin changes |
| `/payments` | All payments, filter by status, search by ref, slug or host email. Detail panel: check with Bakong (pending or expired; publishes the invitation if the money arrived), mark paid (runs `mark_payment_paid()`, same as the Bakong webhook), mark expired, refund |
| `/invitations` | All invitations, filter by status, event type, event in the next 7 days, search by couple or slug. Unpublish or republish |
| `/invitations/[id]` | One invitation: replies against the limit, opens, event details, what a draft still needs, when it goes offline and is deleted, its payments and admin history. Guests are only counted, never named |
| `/hosts` | Hosts with live and draft counts and money paid, search by email or name. Detail: last sign-in, sign-in method, their invitations and payments (read-only) |
| `/templates` | Edit plan prices and limits; choose which designs the public home page shows (first, under "Show all", or hidden); show or hide templates in the host's picker |
| `/music` | Built-in songs: preview, add (uploads to the public `songs` bucket), edit, replace the file (moves invitations using it), reorder, show or hide, delete if unused |
| `/audit` | Activity log: what staff did here (who, what, why) and what hosts and guests did in the host app (sign-ins, invitations, payments, replies), filter by who, search by email, slug, ref or action |
| `/signin` | Email and password, only for emails in `ADMIN_EMAILS` |
| `/signin/verify` | Second step: the 6-digit code from an authenticator app. The first sign-in sets the app up (QR code) |

## Setup

1. Apply `chongdai/supabase/migrations/20261208090000_admin_audit_log.sql` and `20261208100000_admin_audit_music.sql` and `20270102140000_activity_log.sql` to the database.
2. Copy `.env.example` to `.env` and fill it in. Each email in `ADMIN_EMAILS` needs an existing Supabase Auth account (admins can't sign up here).
3. `npm install`, then `npm run dev` (runs on port 3000; use `npm run dev -- -p 3001` alongside the host app).

## How access works

All data reads and writes use the service-role key on the server, which bypasses row-level security. The only gate is `requireAdmin()` (`lib/auth/admin.ts`), called at the top of every page and Server Action. Always call it before touching data in new code. `proxy.ts` also sends signed-out visitors to `/signin`.

Signing in takes two steps: the password, then an authenticator code (Supabase MFA, TOTP). `requireAdmin()` accepts only sessions with both (`aal2`), so a password alone opens nothing.

**Lost phone:** add the saved setup key to a new authenticator app. Without the key, run `node --env-file=.env scripts/reset-2fa.mjs <admin email>`, then sign in and set it up again.

## Known limits

- "Check with Bakong" goes through the host app's `/api/admin/check-payment` (same two variables as the refresh below), which holds the Bakong token. Bakong only answers servers in Cambodia.
- Marking paid, unpublishing and republishing refresh the guest page through the host app's `/api/admin/revalidate` (needs `ADMIN_REVALIDATE_SECRET` and `NEXT_PUBLIC_GUEST_SITE_URL`). If that call fails, the console says so and the page updates when its cache expires.
- The host app's `PLANS` in `lib/mock-data.ts` and the landing page pricing cards are not updated by the plan editor.
- Refund only marks the payment; the money is returned outside the app.
