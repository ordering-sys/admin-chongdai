import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { InvitationDetailView } from "@/modules/invitations/components/InvitationDetailView";
import { getInvitationDetail } from "@/modules/invitations/server/detail";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function InvitationDetailContent({ params }: { params: PageProps<"/invitations/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const detail = await getInvitationDetail(id);
  if (!detail) notFound();
  return <InvitationDetailView d={detail} guestBaseUrl={(process.env.NEXT_PUBLIC_GUEST_SITE_URL ?? "").replace(/\/$/, "")} />;
}

export default function InvitationDetailPage({ params }: PageProps<"/invitations/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <InvitationDetailContent params={params} />
    </Suspense>
  );
}
