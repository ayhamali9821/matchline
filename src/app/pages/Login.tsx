import { AuthLogo } from "../components/auth/AuthLogo";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Lock, ShieldCheck, GraduationCap, Building2 } from "lucide-react";
import { AuthShell, type AuthRole } from "../components/auth/AuthShell";
import { OtpInput } from "../components/forms/OtpInput";
import { useLimit } from "../data/config";
import { apiEnabled } from "../api/client";
import { afterMfa, login } from "../api/sync";
import { api } from "../api/client";
import { MfaApiStep } from "../components/auth/MfaApiStep";

const roleCopy = {
  student: { title: "Welcome back", subtitle: "Sign in to continue your student journey.", login: "/student/dashboard", icon: GraduationCap, placeholder: "name@university.edu", logoIcon: "text-foreground", accentText: "text-foreground", button: "bg-primary hover:bg-primary-hover focus-visible:ring-ring", register: { label: "Create an account", to: "/student/assessment" }, secure: "All data is encrypted and secure" },
  company: { title: "Company sign in", subtitle: "Sign in to manage opportunities and candidates.", login: "/company/dashboard", icon: Building2, placeholder: "name@company.com", logoIcon: "text-foreground", accentText: "text-foreground", button: "bg-primary hover:bg-primary-hover focus-visible:ring-ring", register: { label: "Create an account", to: "/register/company" }, secure: "All data is encrypted and secure" },
  admin: { title: "Admin sign in", subtitle: "Access the restricted administration portal.", login: "/admin/dashboard", icon: ShieldCheck, placeholder: "admin@internmatch.com", logoIcon: "text-foreground", accentText: "text-foreground", button: "bg-primary hover:bg-primary-hover focus-visible:ring-ring", register: null, secure: "Restricted area. Every action is logged." },
} satisfies Record<AuthRole, { title: string; subtitle: string; login: string; icon: typeof GraduationCap; placeholder: string; logoIcon: string; accentText: string; button: string; register: { label: string; to: string } | null; secure: string }>;

const TRUST_KEY = "matchline-company-trusted-until";
const deviceTrusted = () => { try { return Number(localStorage.getItem(TRUST_KEY) ?? 0) > Date.now(); } catch { return false; } };

function CompanyCode({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const days = useLimit("company.trusted_device_days");
  const [code, setCode] = useState(""), [trust, setTrust] = useState(false), [backup, setBackup] = useState(false);
  const finish = () => { if (trust) { try { localStorage.setItem(TRUST_KEY, String(Date.now() + days * 86_400_000)); } catch { /* storage blocked */ } } onDone(); };
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center text-center"><AuthLogo />
        <h2 className="text-2xl font-bold">Enter your code</h2><p className="mt-2 text-sm text-muted-foreground">{backup ? "Type one of your backup codes." : "Open your authenticator app, or check your text messages."}</p></div>
      {backup ? <input aria-label="Backup code" placeholder="XXXX-XXXX" className="h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-center font-mono text-sm uppercase" onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").slice(0, 8))} />
        : <OtpInput label="6-digit code" value={code} onChange={setCode} />}
      {days > 0 && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={trust} onChange={(e) => setTrust(e.target.checked)} className="size-4 accent-[var(--signal)]" />Trust this device for {days} days</label>}
      <button type="button" disabled={code.length < (backup ? 8 : 6)} onClick={finish} className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50">Sign in</button>
      <div className="flex justify-between text-sm"><button type="button" onClick={onBack} className="underline underline-offset-2">Back</button><button type="button" onClick={() => { setBackup(!backup); setCode(""); }} className="underline underline-offset-2">{backup ? "Use my app" : "Use a backup code"}</button></div>
    </div>
  );
}

const rememberedEmailKey = (role: AuthRole) => `internmatch-remembered-email-${role}`;

export function Login({ role = "student" }: { role?: AuthRole }) {
  const navigate = useNavigate();
  const copy = roleCopy[role];
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [email, setEmail] = useState(() => {
    try { return window.localStorage.getItem(rememberedEmailKey(role)) ?? ""; }
    catch { return ""; }
  });
  const emailRef = useRef<HTMLInputElement>(null);
  const [codeStep, setCodeStep] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) emailRef.current?.focus();
  }, []);

  const [error, setError] = useState("");
  const [mfa, setMfa] = useState<"setup" | "code" | null>(null);
  const submitLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (apiEnabled) {
      setLoading(true);
      let me;
      try { me = await login(email, String(new FormData(event.currentTarget).get("password") ?? ""), role); }
      catch (e) { setLoading(false); setError((e as Error).message); return; }
      setLoading(false);
      if (me.mfa) { setMfa(me.mfa); return; }
    }
    try {
      if (rememberMe) window.localStorage.setItem(rememberedEmailKey(role), email);
      else window.localStorage.removeItem(rememberedEmailKey(role));
    } catch { /* Storage may be disabled; login should still continue. */ }
    // Companies use two-step sign-in (plan V2 5a) unless this device is trusted.
    if (!apiEnabled && role === "company" && !deviceTrusted()) { setCodeStep(true); return; }
    setLoading(true);
    if (apiEnabled) { navigate(copy.login); return; }
    // Demo mode (no API): keep the local mock redirect.
    window.setTimeout(() => navigate(copy.login), 250);
  };

  const labelClass = "text-xs font-medium uppercase tracking-wider text-muted-foreground";
  const inputClass = "h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-none";

  return <AuthShell role={role} contentClassName="max-w-sm">
    <div className="w-full">
      {mfa ? <MfaApiStep mode={mfa} onDone={() => { void afterMfa().then(() => navigate(copy.login)); }} onBack={() => setMfa(null)} /> : codeStep ? <CompanyCode onDone={() => navigate(copy.login)} onBack={() => setCodeStep(false)} /> : resetMode ? <>
        <div className="mb-6 flex flex-col items-center text-center">
          <AuthLogo />
          <h2 className="text-2xl font-bold">Reset your password</h2>
          <p className="mt-2 text-sm text-muted-foreground">Enter your account email to request a reset link.</p>
        </div>
        {resetSent ? <p className="rounded-lg border border-border bg-muted/50 p-4 text-sm text-foreground" role="status">If an account exists for this email, we've sent a reset link.</p> : <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); const em = String(new FormData(event.currentTarget).get("email") ?? ""); if (apiEnabled) api("/auth/forgot", { method: "POST", body: { email: em } }).catch(() => undefined); setResetSent(true); }}>
          <label className="block space-y-2" htmlFor={`${role}-reset-email`}><span className={labelClass}>Email</span><input id={`${role}-reset-email`} name="email" type="email" autoComplete="email" required className={inputClass} /></label>
          <button type="submit" className={`h-11 w-full rounded-lg px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${copy.button}`}>Send reset link</button>
        </form>}
        <button type="button" onClick={() => { setResetMode(false); setResetSent(false); }} className={`mt-5 min-h-11 text-sm font-medium hover:underline ${copy.accentText}`}>← Back to log in</button>
      </> : <>
        <div className="mb-6 flex flex-col items-center text-center">
          <AuthLogo />
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{copy.title}</h2>
          <p className="auth-form-subtitle mt-2 text-sm text-muted-foreground">{copy.subtitle}</p>
        </div>
        <form onSubmit={submitLogin} className="space-y-4">
          <label className="block space-y-2" htmlFor={`${role}-email`}><span className={labelClass}>Email</span><input ref={emailRef} id={`${role}-email`} name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder={copy.placeholder} className={inputClass} /></label>
          <div>
            <div className="mb-2 flex items-center justify-between"><label className={labelClass} htmlFor={`${role}-password`}>Password</label><button type="button" onClick={() => { setResetMode(true); setResetSent(false); }} className={`text-xs font-medium hover:underline ${copy.accentText}`}>Forgot password?</button></div>
            <div className="relative"><input id={`${role}-password`} name="password" type={passwordVisible ? "text" : "password"} autoComplete="current-password" required placeholder="Enter your password" className={`${inputClass} pr-12`} /><button type="button" aria-label={passwordVisible ? "Hide password" : "Show password"} aria-pressed={passwordVisible} onClick={() => setPasswordVisible((value) => !value)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground hover:text-foreground"><span className="sr-only">{passwordVisible ? "Hide password" : "Show password"}</span>{passwordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div>
          </div>
          <div className="flex min-h-6 items-center justify-between gap-3">
            {copy.register ? <Link to={copy.register.to} className={`text-xs font-medium hover:underline ${copy.accentText}`}>{copy.register.label}</Link> : <span />}
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="size-4 rounded border-border accent-foreground" />Remember me</label>
          </div>
          <div aria-live="polite" className="min-h-0">{error && <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">{error}</p>}</div>
          <button type="submit" disabled={loading} className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${copy.button}`}>{loading ? <><LoaderCircle className="size-4 animate-spin" />Signing in…</> : <>Log in<ArrowRight className="size-4" /></>}</button>
        </form>
        <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground"><Lock className="size-3.5" />{copy.secure}</p>
      </>}
    </div>
  </AuthShell>;
}
