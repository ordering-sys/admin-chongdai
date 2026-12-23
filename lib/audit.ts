import type { AdminAuditRow, Json } from "@/lib/supabase/database.types";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Admin } from "@/lib/auth/admin";

/** Writes one row to admin_audit_log. Throws if it fails, so no change goes unrecorded. */
export async function writeAudit(
  admin: Admin,
  entry: {
    action: string;
    targetType: AdminAuditRow["target_type"];
    targetId: string;
    reason?: string | null;
    details?: { [key: string]: Json | undefined };
  },
) {
  const { error } = await getSupabaseAdminClient().from("admin_audit_log").insert({
    admin_email: admin.email,
    action: entry.action,
    target_type: entry.targetType,
    target_id: entry.targetId,
    reason: entry.reason ?? null,
    details: entry.details ?? {},
  });
  if (error) throw new Error(`Audit log write failed: ${error.message}`);
}
