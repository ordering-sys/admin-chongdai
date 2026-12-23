"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "../server/actions";
import { Button, inputClass } from "@/components/ui";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, { email: "" } as SignInState);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-medium">
        Admin email
        <input name="email" type="email" required autoComplete="email" defaultValue={state.email} className={inputClass} />
      </label>
      <label className="flex flex-col gap-1.5 font-medium">
        Password
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </label>
      {state.error && <p role="alert" className="text-alert">{state.error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
