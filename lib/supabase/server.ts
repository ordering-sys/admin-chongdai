import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { assertServer, getSupabasePublicEnv } from "./env";

assertServer("lib/supabase/server");

/**
 * Supabase client bound to the request's auth cookies. Used only for the admin's
 * own session (sign in, sign out, who is signed in). Data reads and writes go
 * through the service-role client in ./admin.ts, after requireAdmin().
 *
 * cacheComponents: this reads cookies(), so callers must render inside <Suspense>.
 */
export async function getSupabaseServerClient(): Promise<SupabaseClient<Database>> {
  // cookies() first: it marks the render as dynamic before anything can throw during prerender.
  const cookieStore = await cookies();
  const { url, anonKey } = getSupabasePublicEnv();
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Read-only in Server Components; proxy.ts refreshes the cookie instead.
        }
      },
    },
  });
}
