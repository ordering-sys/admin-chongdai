import { Spinner } from "@/components/ui";
import { MobileNavProvider } from "@/modules/shell/components/MobileNav";
import { Suspense } from "react";
import { Sidebar } from "@/modules/shell/components/Sidebar";
import { Topbar } from "@/modules/shell/components/Topbar";
import { TopbarAccount } from "@/modules/shell/components/TopbarAccount";

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <MobileNavProvider>
      <div className="flex min-h-screen flex-col md:flex-row">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            account={
              <Suspense fallback={<Spinner className="size-6 border-2" />}>
                <TopbarAccount />
              </Suspense>
            }
          />
          <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-7 md:px-8">{children}</main>
        </div>
      </div>
    </MobileNavProvider>
  );
}
