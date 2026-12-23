# Chongdai Admin

Staff console for the Chongdai invitation app (`../chongdai`). It uses the same Supabase project.

## Pages

| Route | What it does |
| --- | --- |
| `/` | Overview: 30-day revenue (by plan, per day), live invitations, drafts, guest replies and opens, items that need attention, latest payments |
| `/payments` | All payments, filter by status, search by ref, slug or host email. Detail panel: mark paid (runs `mark_payment_paid()`, same as the Bakong webhook), mark expired, refund |
| `/invitations` | All invitations, filter by status, event type, event in the next 7 days, search by couple or slug. Unpublish or republish |
| `/hosts` | Hosts with live and draft counts and money paid, search by email or name. Detail: last sign-in, sign-in method, their invitations and payments (read-only) |
| `/templates` | Edit plan prices and limits; show or hide templates in the host's picker |
| `/music` | Built-in songs: preview, add (uploads to the public `songs` bucket), edit, replace the file (moves invitations using it), reorder, show or hide, delete if unused |
| `/audit` | Every manual change: who, what, when, why |
| `/signin` | 6-digit email code, only for emails in `ADMIN_EMAILS` |

## Setup

1. Apply `chongdai/supabase/migrations/20261208090000_admin_audit_log.sql` and `20261208100000_admin_audit_music.sql` to the database.
2. Copy `.env.example` to `.env` and fill it in. Each email in `ADMIN_EMAILS` needs an existing Supabase Auth account (admins can't sign up here).
3. `npm install`, then `npm run dev` (runs on port 3000; use `npm run dev -- -p 3001` alongside the host app).

## How access works

All data reads and writes use the service-role key on the server, which bypasses row-level security. The only gate is `requireAdmin()` (`lib/auth/admin.ts`), called at the top of every page and Server Action. Always call it before touching data in new code. `proxy.ts` also sends signed-out visitors to `/signin`.

## Known limits

- Marking paid, unpublishing and republishing refresh the guest page through the host app's `/api/admin/revalidate` (needs `ADMIN_REVALIDATE_SECRET` and `NEXT_PUBLIC_GUEST_SITE_URL`). If that call fails, the console says so and the page updates when its cache expires.
- The host app's `PLANS` in `lib/mock-data.ts` and the landing page pricing cards are not updated by the plan editor.
- Refund only marks the payment; the money is returned outside the app.
