import { Suspense } from "react";
import { PageHeader, Loading } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { CatalogView } from "@/modules/catalog/components/CatalogView";
import { getCatalog } from "@/modules/catalog/server/catalog";

async function CatalogContent() {
  await requireAdmin();
  return <CatalogView data={await getCatalog()} />;
}

export default function TemplatesPage() {
  return (
    <>
      <PageHeader title="Templates & plans" subtitle="Control what hosts can pick and what they pay to publish." />
      <Suspense fallback={<Loading />}>
        <CatalogContent />
      </Suspense>
    </>
  );
}
