import { Suspense } from "react";
import { Card, PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { dateTime } from "@/lib/format";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

async function AuditContent() {
  await requireAdmin();
  const { data, error } = await getSupabaseAdminClient()
    .from("admin_audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return (
      <Card className="p-6 text-alert">
        Couldn&apos;t read the audit log: {error.message}. Has the admin_audit_log migration been applied?
      </Card>
    );
  }

  return (
    <Card className="overflow-x-auto p-5">
      <table className="w-full min-w-[760px] border-collapse">
        <thead>
          <tr className="text-left text-xs tracking-wide text-muted uppercase">
            <th className="px-2 py-2.5 font-semibold">When</th>
            <th className="px-2 py-2.5 font-semibold">Admin</th>
            <th className="px-2 py-2.5 font-semibold">Action</th>
            <th className="px-2 py-2.5 font-semibold">Target</th>
            <th className="px-2 py-2.5 font-semibold">Reason</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).length === 0 && (
            <tr><td colSpan={5} className="px-2 py-8 text-center text-muted">No admin changes yet.</td></tr>
          )}
          {(data ?? []).map((a) => (
            <tr key={a.id} className="border-t border-line align-top">
              <td className="px-2 py-3 whitespace-nowrap text-muted">{dateTime(a.created_at)}</td>
              <td className="px-2 py-3">{a.admin_email}</td>
              <td className="px-2 py-3 font-semibold">{a.action.replaceAll("_", " ")}</td>
              <td className="px-2 py-3 font-mono text-[13px]">{a.target_type}:{a.target_id.slice(0, 12)}</td>
              <td className="px-2 py-3 text-muted">{a.reason ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export default function AuditPage() {
  return (
    <>
      <PageHeader title="Audit log" subtitle="Every manual change made in this console, newest first." />
      <Suspense fallback={<Loading />}>
        <AuditContent />
      </Suspense>
    </>
  );
}
