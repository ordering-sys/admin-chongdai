import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { getAdminSession } from "@/lib/auth/admin";
import { CodeForm } from "@/modules/auth/components/CodeForm";
import { SetupAuthenticator } from "@/modules/auth/components/SetupAuthenticator";
import { signOut } from "@/modules/auth/server/actions";
import { Logo } from "@/modules/shell/components/Logo";

async function VerifyContent() {
  const session = await getAdminSession();
  if (!session) redirect("/signin");
  if (session.step === "done") redirect("/");

  return (
    <>
      {session.step === "code" ? (
        <>
          <div>
            <h1 className="text-xl font-bold text-maroon-dark">Enter your code</h1>
            <p className="mt-1 text-muted">Open your authenticator app and type the <span className="whitespace-nowrap">6-digit</span> code for Chongdai Admin.</p>
          </div>
          <CodeForm submitLabel="Sign in" />
        </>
      ) : (
        <>
          <div>
            <h1 className="text-xl font-bold text-maroon-dark">Protect your account</h1>
            <p className="mt-1 text-muted">Signing in now needs your password and a code from your phone.</p>
          </div>
          <SetupAuthenticator />
        </>
      )}
      <form action={signOut} className="border-t border-line pt-3 text-sm">
        <p className="truncate text-muted">{session.admin.email}</p>
        <button type="submit" className="min-h-11 cursor-pointer font-semibold text-maroon underline decoration-gold underline-offset-4">
          Use another account
        </button>
      </form>
    </>
  );
}

export default function VerifyPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-6 glass rounded-card p-8 shadow-lift">
        <Logo />
        <Suspense fallback={<Spinner className="mx-auto" />}>
          <VerifyContent />
        </Suspense>
      </div>
    </main>
  );
}
