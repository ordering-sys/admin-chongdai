import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/** Keeps the admin's session fresh and sends signed-out visitors to /signin. */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|webp|ico)$).*)"],
};
