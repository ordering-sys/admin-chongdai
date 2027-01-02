import { Suspense } from "react";
import { PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { ActivityView } from "@/modules/audit/components/ActivityView";
import { ACTORS, listActivity, type ActivityFilters } from "@/modules/audit/server/activity";

type Search = Promise<{ who?: string; q?: string; page?: string }>;

async function AuditContent({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const sp = await searchParams;
  const filters: ActivityFilters = {
    actor: ACTORS.find((a) => a === sp.who) ?? "all",
    q: String(sp.q ?? "").slice(0, 100),
    page: Math.min(Math.max(Math.trunc(Number(sp.page)) || 1, 1), 1000),
  };
  return <ActivityView data={await listActivity(filters)} filters={filters} />;
}

export default function AuditPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageHeader title="Activity log" subtitle="What staff, hosts and guests did, in this console and in Chongdai. Newest first." />
      <Suspense fallback={<Loading />}>
        <AuditContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
