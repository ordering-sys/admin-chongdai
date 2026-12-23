import { Suspense } from "react";
import { PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { InvitationsView } from "@/modules/invitations/components/InvitationsView";
import { listInvitations, type InvitationFilters } from "@/modules/invitations/server/invitations";

type Search = Promise<{ status?: string; type?: string; soon?: string; q?: string }>;

async function InvitationsContent({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const sp = await searchParams;
  const filters: InvitationFilters = {
    status: sp.status === "live" || sp.status === "draft" ? sp.status : "all",
    type: sp.type === "wedding" || sp.type === "engagement" ? sp.type : "all",
    soon: sp.soon === "1",
    q: (sp.q ?? "").slice(0, 100),
  };
  const rows = await listInvitations(filters);
  const guestBaseUrl = (process.env.NEXT_PUBLIC_GUEST_SITE_URL ?? "").replace(/\/$/, "");
  return <InvitationsView rows={rows} filters={filters} guestBaseUrl={guestBaseUrl} />;
}

export default function InvitationsPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageHeader title="Invitations" subtitle="Every wedding and engagement invitation, draft or live." />
      <Suspense fallback={<Loading />}>
        <InvitationsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
