import { Spinner } from "@/components/ui";
import { MobileNavProvider } from "@/modules/shell/components/MobileNav";
import { Suspense } from "react";
import { Sidebar } from "@/modules/shell/components/Sidebar";
import { Topbar } from "@/modules/shell/components/Topbar";
import { TopbarAccount } from "@/modules/shell/components/TopbarAccount";

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <MobileNavProvider>
      <div className="mx-auto flex min-h-screen max-w-[1560px] flex-col gap-4 p-3 md:flex-row md:items-start md:gap-6 md:p-6">
        <Sidebar />
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <Topbar
            account={
              <Suspense fallback={<Spinner className="size-6 border-2" />}>
                <TopbarAccount />
              </Suspense>
            }
          />
          <main className="flex min-w-0 flex-1 flex-col gap-6">{children}</main>
        </div>
      </div>
    </MobileNavProvider>
  );
}
