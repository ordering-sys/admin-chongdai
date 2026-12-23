import { Suspense } from "react";
import { PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { OverviewView } from "@/modules/overview/components/OverviewView";
import { getOverview } from "@/modules/overview/server/overview";

async function OverviewContent() {
  await requireAdmin();
  return <OverviewView data={await getOverview()} />;
}

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" subtitle="The last 30 days across every invitation. Times are Cambodia time." />
      <Suspense fallback={<Loading />}>
        <OverviewContent />
      </Suspense>
    </>
  );
}
