import { SignInForm } from "@/modules/auth/components/SignInForm";
import { Logo } from "@/modules/shell/components/Logo";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-card bg-white p-8 shadow-lift">
        <Logo dark={false} />
        <div>
          <h1 className="text-xl font-bold text-maroon-dark">Sign in</h1>
          <p className="mt-1 text-muted">For Chongdai staff only.</p>
        </div>
        <SignInForm />
      </div>
    </main>
  );
}
