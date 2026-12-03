import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { AuthShell } from "../../components/auth/AuthShell";
import { LogoMark } from "../../layouts/shell/Logo";
import { OtpInput } from "../../components/forms/OtpInput";
import { apiEnabled } from "../../api/client";
import { afterMfa, login } from "../../api/sync";
import { MfaApiStep } from "../../components/auth/MfaApiStep";
import { adminSession, lockMinutesLeft, recordAdminFailure, startAdminSession, useNoIndex } from "../../data/adminSession";

// Admin sign-in at the secret URL only (plan V2 admin 1): password, then the authenticator code.
// One generic error for any wrong detail; a lock after too many tries; nothing links here.
// Demo: any email with a password of 8+ characters passes the first step; shorter counts as a failure.

export function AdminLogin() {
  useNoIndex();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState<"password" | "code">("password");
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [code, setCode] = useState("");
  const [show, setShow] = useState(false), [error, setError] = useState(""), [locked, setLocked] = useState(lockMinutesLeft());
  const [mfa, setMfa] = useState<"setup" | "code" | null>(null);
  const done = () => { startAdminSession(email); void afterMfa().then(() => navigate(params.get("next") || "/admin/dashboard", { replace: true })); };
  useEffect(() => { if (adminSession()) navigate("/admin/dashboard", { replace: true }); }, [navigate]);

  const fail = () => {
    const left = recordAdminFailure();
    if (left === 0) { setLocked(lockMinutesLeft()); setError(""); }
    else setError(`Email, password or code is incorrect. ${left} ${left === 1 ? "try" : "tries"} left.`);
  };
  const submitPassword = async (e: React.FormEvent) => { e.preventDefault();
    if (apiEnabled) { try { const me = await login(email, password, "admin"); if (me.mfa) setMfa(me.mfa); else done(); } catch (err) { setError((err as Error).message); } return; } if (lockMinutesLeft()) return setLocked(lockMinutesLeft()); if (password.length >= 8) { setError(""); setStep("code"); } else fail(); };
  const submitCode = (e: React.FormEvent) => { e.preventDefault(); if (lockMinutesLeft()) return setLocked(lockMinutesLeft());
    if (code.length === 6) { startAdminSession(email); navigate(params.get("next") || "/admin/dashboard", { replace: true }); } else fail(); };

  const input = "h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm outline-none focus:border-signal";
  return (
    <AuthShell role="admin" contentClassName="max-w-sm">
      {mfa ? <div className="w-full"><MfaApiStep mode={mfa} onDone={done} onBack={() => setMfa(null)} /></div> : <div className="w-full">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-5 inline-flex items-center gap-2 text-base font-semibold"><LogoMark size={24} /><span>Matchline</span></span>
          <h1 className="text-2xl font-bold">{step === "password" ? "Admin sign in" : "Enter your code"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{step === "password" ? "Restricted area. Every action is logged." : "Open your authenticator app and type the 6-digit code."}</p>
        </div>
        {params.get("expired") && step === "password" && !locked && <p role="status" className="mb-4 rounded-md bg-muted p-3 text-sm">Your session ended after a period of no activity. Sign in again.</p>}
        {locked > 0 ? (
          <p role="alert" className="rounded-md bg-status-negative-bg p-4 text-sm text-status-negative">Too many attempts. Try again in {locked} minute{locked === 1 ? "" : "s"}.</p>
        ) : step === "password" ? (
          <form onSubmit={submitPassword} className="space-y-4">
            <label className="block space-y-2"><span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Email</span>
              <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
            <label className="block space-y-2"><span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Password</span>
              <span className="relative block"><input type={show ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input + " pr-11"} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1 grid size-9 place-items-center text-muted-foreground">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></span></label>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <button type="submit" className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary-hover"><ShieldCheck className="size-4" />Continue</button>
          </form>
        ) : (
          <form onSubmit={submitCode} className="space-y-4">
            <OtpInput label="Authenticator code" value={code} onChange={setCode} error={error || undefined} />
            <button type="submit" className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary-hover">Sign in</button>
            <button type="button" onClick={() => { setStep("password"); setCode(""); setError(""); }} className="w-full text-sm underline underline-offset-2">Back</button>
            <p className="text-center text-xs text-muted-foreground">Lost your phone? Use one of your backup codes.</p>
          </form>
        )}
        <p className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Lock className="size-3.5" />Admin accounts are created by invitation only.</p>
      </div>}
    </AuthShell>
  );
}
