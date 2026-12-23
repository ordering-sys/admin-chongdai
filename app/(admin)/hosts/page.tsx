import { Suspense } from "react";
import { PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { HostsView } from "@/modules/hosts/components/HostsView";
import { listHosts } from "@/modules/hosts/server/hosts";

type Search = Promise<{ q?: string }>;

async function HostsContent({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 100);
  const rows = await listHosts(q);
  return <HostsView rows={rows} q={q} />;
}

export default function HostsPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageHeader title="Hosts" subtitle="Everyone who has signed in to build an invitation." />
      <Suspense fallback={<Loading />}>
        <HostsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
