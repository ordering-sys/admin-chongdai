"use client";

import Image from "next/image";
import { useActionState } from "react";
import { Button } from "@/components/ui";
import { startSetup, type SetupState } from "../server/actions";
import { CodeForm } from "./CodeForm";

/** First sign-in: add this account to an authenticator app, then prove it with a code. */
export function SetupAuthenticator() {
  const [state, action, pending] = useActionState(startSetup, {} as SetupState);

  if (!state.qr) {
    return (
      <form action={action} className="flex flex-col gap-4">
        <p>You need an authenticator app, such as Google Authenticator, Microsoft Authenticator or 1Password. Install one first if you don&apos;t have it.</p>
        {state.error && <p role="alert" className="text-alert">{state.error}</p>}
        <Button type="submit" disabled={pending}>{pending ? "Preparing…" : "Show QR code"}</Button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p>In your authenticator app, add an account and scan this code.</p>
      {/* Always on plain white, in dark mode too, or phones can't read it. */}
      <div className="mx-auto rounded-2xl p-3" style={{ background: "white" }}>
        <Image src={state.qr} alt="QR code for your authenticator app" width={184} height={184} unoptimized />
      </div>
      <div className="text-sm">
        <p className="text-muted">Can&apos;t scan it? Type this key into the app. Keep a copy somewhere safe: it is your way back in if you lose your phone.</p>
        <p className="mt-2 rounded-lg bg-sand-light px-3 py-2 font-mono text-[13px] break-all select-all">{state.secret}</p>
      </div>
      <CodeForm submitLabel="Turn on and sign in" />
    </div>
  );
}
