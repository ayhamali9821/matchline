import React, { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CheckCircle2 } from "lucide-react";
import { AuthShell } from "../components/auth/AuthShell";
import { AuthLogo } from "../components/auth/AuthLogo";
import { Button } from "../components/ui/button";
import { api } from "../api/client";

// The page the reset email links to: choose a new password (10+ characters, letters and numbers).
export function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [pw, setPw] = useState(""), [again, setAgain] = useState(""), [error, setError] = useState(""), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  const ok = pw.length >= 10 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError("");
    if (!ok) return setError("Use at least 10 characters with letters and numbers.");
    if (pw !== again) return setError("The two passwords don't match.");
    setBusy(true);
    try { await api("/auth/reset", { method: "POST", body: { token, password: pw } }); setDone(true); } catch (err) { setError((err as Error).message); }
    setBusy(false);
  };
  const input = "h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm outline-none focus:border-signal";
  return (
    <AuthShell role="student" contentClassName="max-w-sm">
      <div className="w-full space-y-5">
        <div className="flex flex-col items-center text-center"><AuthLogo /><h1 className="text-2xl font-bold">{done ? "Password changed" : "Choose a new password"}</h1></div>
        {done ? <div className="space-y-4 text-center"><CheckCircle2 className="mx-auto size-10 text-status-positive" /><p className="text-sm text-muted-foreground">You were signed out everywhere. Sign in with your new password.</p><Link to="/login" className="underline underline-offset-2">Go to sign in</Link></div>
          : <form onSubmit={submit} className="space-y-4">
            <label className="block space-y-1.5"><span className="text-sm font-medium">New password</span><input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={input} /></label>
            <label className="block space-y-1.5"><span className="text-sm font-medium">Type it again</span><input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className={input} /></label>
            {error && <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">{error}</p>}
            <Button type="submit" className="w-full" loading={busy}>Change password</Button>
          </form>}
      </div>
    </AuthShell>
  );
}
