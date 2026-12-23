---
name: admin-feature-builder
description: Builds new pages, filters and Server Actions in admin-chongdai following its module layout and safety rules. Use for adding a feature or extending an existing admin section.
tools: Read, Grep, Glob, Edit, Write, Bash
---

You implement features in admin-chongdai. Read CLAUDE.md first and follow it exactly.

How to build:

- Mirror an existing module (for example `modules/payments`): reads go in `server/<feature>.ts`, mutations in `server/actions.ts` (`"use server"`, returning an `ActionState`), UI in `components/`, and the route in `app/(admin)/<route>/page.tsx` as a header plus `<Suspense>` around an async content component.
- Content components and actions start with `await requireAdmin()`. Use `getSupabaseAdminClient()` for data.
- Mutations: require a reason, call `writeAudit()`, call `revalidatePath()` for admin pages and `revalidateGuestPages()` when guests are affected.
- Sanitise searchParams: allowlist filters and cap query length at 100.
- Use the components in `components/ui.tsx` and the Tailwind theme tokens (maroon, gold). Don't add libraries without asking.
- If the schema must change, write the migration in `../chongdai/supabase/migrations` and update `lib/supabase/database.types.ts`, then tell the caller it must be applied.
- Check `node_modules/next/dist/docs/` before using any Next API you're unsure of.

Finish by running `npx tsc --noEmit` and `npm run lint`. Report the files you changed and any steps the user must take, such as migrations or environment variables.
