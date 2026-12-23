import { Suspense } from "react";
import { PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { PaymentsView } from "@/modules/payments/components/PaymentsView";
import { listPayments, STATUS_FILTERS, type StatusFilter } from "@/modules/payments/server/payments";

type Search = Promise<{ status?: string; q?: string; id?: string }>;

async function PaymentsContent({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const sp = await searchParams;
  const status: StatusFilter = STATUS_FILTERS.includes(sp.status as StatusFilter) ? (sp.status as StatusFilter) : "all";
  const q = (sp.q ?? "").slice(0, 100);
  const rows = await listPayments({ status, q });
  return <PaymentsView rows={rows} status={status} q={q} selectedId={sp.id} />;
}

export default function PaymentsPage({ searchParams }: { searchParams: Search }) {
  return (
    <>
      <PageHeader
        title="Payments"
        subtitle="KHQR payments from Bakong. Gift money never passes through Chongdai."
      />
      <Suspense fallback={<Loading />}>
        <PaymentsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
