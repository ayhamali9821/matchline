import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import { AuthShell } from "../components/auth/AuthShell";
import { AuthLogo } from "../components/auth/AuthLogo";
import { api } from "../api/client";

// The page the "confirm your new email" link opens. It confirms once, then says what happened.
export function ConfirmEmail() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [state, setState] = useState<"working" | "done" | "error">("working"), [error, setError] = useState("");
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return; sent.current = true;
    api("/auth/email/confirm", { method: "POST", body: { token } }).then(() => setState("done")).catch((e) => { setError((e as Error).message); setState("error"); });
  }, [token]);
  return (
    <AuthShell role="student" contentClassName="max-w-sm">
      <div className="w-full space-y-5 text-center">
        <div className="flex flex-col items-center"><AuthLogo /><h1 className="text-2xl font-bold">{state === "done" ? "Email changed" : state === "error" ? "Link not valid" : "Confirming…"}</h1></div>
        {state === "working" && <LoaderCircle className="mx-auto size-8 animate-spin text-muted-foreground" />}
        {state === "done" && <><CheckCircle2 className="mx-auto size-10 text-status-positive" /><p className="text-sm text-muted-foreground">Use your new email the next time you sign in.</p></>}
        {state === "error" && <><XCircle className="mx-auto size-10 text-danger" /><p role="alert" className="text-sm text-muted-foreground">{error}</p></>}
        {state !== "working" && <Link to="/" className="inline-block text-sm font-medium underline underline-offset-2">Go to Matchline</Link>}
      </div>
    </AuthShell>
  );
}
