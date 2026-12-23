import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { HostDetailView } from "@/modules/hosts/components/HostDetailView";
import { getHostDetail } from "@/modules/hosts/server/hosts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function HostDetailContent({ params }: { params: PageProps<"/hosts/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const detail = await getHostDetail(id);
  if (!detail) notFound();
  return <HostDetailView d={detail} />;
}

export default function HostDetailPage({ params }: PageProps<"/hosts/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <HostDetailContent params={params} />
    </Suspense>
  );
}
