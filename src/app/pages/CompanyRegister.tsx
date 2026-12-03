import React, { useState } from "react";
import { Link } from "react-router";
import { AlertTriangle, CheckCircle2, Clock, FileText, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "../layouts/shell/Logo";
import { StepWizard, useAutosave, type WizardStep } from "../components/forms/StepWizard";
import { OtpInput } from "../components/forms/OtpInput";
import { MfaSetup } from "../components/forms/MfaSetup";
import { Button } from "../components/ui/button";
import { useTaxonomy } from "../data/taxonomy";
import { submitCompanyRegistration } from "../data/admin";
import { api, apiEnabled } from "../api/client";
import { MfaApiStep } from "../components/auth/MfaApiStep";
import { toast } from "sonner";
import { cn } from "../utils/cn";

// Company sign-up (plan/FRONTEND_PLAN_V2.md phase 5a). Six steps with autosave: account with an
// email code, required two-step sign-in (app, SMS fallback, backup codes), company details with the
// sector from the admin list, locations, documents, review and agreements. After submitting, the
// company waits for admin approval and can't post roles or see students until then.

const FREE = /@(gmail|yahoo|hotmail|outlook|live|icloud|aol)\./i;
const SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];
const CITIES = ["Amman", "Irbid", "Zarqa", "Aqaba", "Salt", "Madaba", "Other"];
const MAX_MB = 10;

interface Doc { name: string; sizeMb: number }
interface Draft {
  name: string; title: string; email: string; password: string; phone: string; emailCode: string; emailOk: boolean;
  mfa: "" | "app" | "sms";
  legal: string; trading: string; sector: string; size: string; founded: string; website: string; linkedin: string; description: string; logo: string;
  locations: { city: string; address: string }[];
  licenceNo: string; licence: Doc | null; taxNo: string; tax: Doc | null; profile: Doc | null;
  agree: { terms: boolean; privacy: boolean; true: boolean; policy: boolean };
}
const EMPTY: Draft = {
  name: "", title: "", email: "", password: "", phone: "", emailCode: "", emailOk: false, mfa: "",
  legal: "", trading: "", sector: "", size: "", founded: "", website: "", linkedin: "", description: "", logo: "",
  locations: [{ city: "", address: "" }], licenceNo: "", licence: null, taxNo: "", tax: null, profile: null,
  agree: { terms: false, privacy: false, true: false, policy: false },
};
const KEY = "matchline-company-signup";

const input = "h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/25";
function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}{hint && <span className="ml-1 font-normal text-muted-foreground">{hint}</span>}</span>
      {children}
      {error && <span className="block text-sm text-danger">{error}</span>}
    </label>
  );
}
function Note({ tone = "info", children }: { tone?: "info" | "warn"; children: React.ReactNode }) {
  return <p className={cn("flex items-start gap-2 rounded-md p-3 text-sm", tone === "warn" ? "bg-status-waiting-bg text-status-waiting" : "bg-muted")}>{tone === "warn" && <AlertTriangle className="mt-0.5 size-4 shrink-0" />}{children}</p>;
}
const domainOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();

function DocUpload({ label, hint, value, onChange }: { label: string; hint?: string; value: Doc | null; onChange: (d: Doc | null) => void }) {
  const [error, setError] = useState("");
  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium">{label}{hint && <span className="ml-1 font-normal text-muted-foreground">{hint}</span>}</span>
      {value ? (
        <div className="flex items-center gap-3 rounded-md border border-card-border bg-card px-3 py-2.5 text-sm">
          <FileText className="size-4 text-muted-foreground" /><span className="min-w-0 flex-1 truncate">{value.name}</span><span className="text-xs text-muted-foreground">{value.sizeMb.toFixed(1)} MB</span>
          <button type="button" aria-label={`Remove ${label}`} onClick={() => onChange(null)} className="grid size-8 place-items-center rounded-md hover:bg-quiet-hover"><Trash2 className="size-4" /></button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-3 rounded-md border-2 border-dashed border-input px-3 py-3 text-sm hover:border-signal">
          <Upload className="size-4 text-muted-foreground" /><span>Choose a PDF, JPG or PNG <span className="text-muted-foreground">(up to {MAX_MB} MB)</span></span>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label={label} onChange={(e) => {
            const f = e.target.files?.[0]; if (!f) return;
            if (!/\.(pdf|jpe?g|png)$/i.test(f.name)) { setError("Use a PDF, JPG or PNG."); return; }
            if (f.size > MAX_MB * 1024 * 1024) { setError(`The file is larger than ${MAX_MB} MB.`); return; }
            setError(""); onChange({ name: f.name, sizeMb: f.size / 1024 / 1024 });
          }} />
        </label>
      )}
      {error && <span className="block text-sm text-danger">{error}</span>}
    </div>
  );
}

export function CompanyRegister() {
  const t = useTaxonomy();
  const [d, setD, clear] = useAutosave<Draft>(KEY, EMPTY);
  const up = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const [submitted, setSubmitted] = useState<"" | "done" | string>("");
  const [mfaSetup, setMfaSetup] = useState(false);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email);
  const passOk = d.password.length >= 10 && /[A-Za-z]/.test(d.password) && /\d/.test(d.password);
  const phoneOk = /^\+?\d[\d\s]{7,}$/.test(d.phone);
  const freeEmail = FREE.test(d.email);
  const emailDomain = d.email.split("@")[1]?.toLowerCase() ?? "";
  const siteDomain = domainOf(d.website);
  const domainMismatch = !!siteDomain && !!emailDomain && !freeEmail && !siteDomain.endsWith(emailDomain) && !emailDomain.endsWith(siteDomain);
  const descLen = d.description.trim().length;

  if (mfaSetup) return (
    <div className="grid min-h-screen place-items-center bg-background px-4 text-foreground"><div className="w-full max-w-sm rounded-lg border border-card-border bg-card p-8 shadow-soft">
      <MfaApiStep mode="setup" onDone={() => { clear(); try { localStorage.removeItem(`${KEY}:step`); } catch { /* storage blocked */ } window.location.assign("/company/dashboard"); }} onBack={() => setMfaSetup(false)} />
    </div></div>
  );
  if (submitted === "done") return (
    <div className="grid min-h-screen place-items-center bg-background px-4 text-foreground">
      <div className="w-full max-w-lg space-y-5 rounded-lg border border-card-border bg-card p-8 text-center shadow-soft">
        <Clock className="mx-auto size-10 text-signal" aria-hidden="true" />
        <h1 className="text-2xl font-semibold">Under review</h1>
        <p className="text-muted-foreground">Thanks, {d.trading || d.legal}. Our team checks every company before it can meet students. This usually takes up to 2 working days.</p>
        <ul className="space-y-2 rounded-md bg-muted p-4 text-left text-sm">
          <li className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-status-positive" />You can sign in and complete your company profile now.</li>
          <li className="flex gap-2"><Clock className="mt-0.5 size-4 shrink-0" />You can post roles and see students once you're approved.</li>
          <li className="flex gap-2"><FileText className="mt-0.5 size-4 shrink-0" />If we need anything, we'll email {d.email} with a link to the missing part.</li>
        </ul>
        <Button onClick={() => { clear(); try { localStorage.removeItem(`${KEY}:step`); } catch { /* storage blocked */ } window.location.assign("/company/login"); }}>Go to sign in</Button>
      </div>
    </div>
  );

  const steps: WizardStep[] = [
    { id: "account", title: "Create your company account", hint: "You'll be the account owner. Use your work email so we can verify the company faster.", valid: !!d.name.trim() && !!d.title.trim() && emailValid && passOk && phoneOk && d.emailOk, render: () => (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name"><input value={d.name} onChange={(e) => up({ name: e.target.value })} autoComplete="name" className={input} /></Field>
          <Field label="Job title"><input value={d.title} onChange={(e) => up({ title: e.target.value })} placeholder="e.g. HR Manager" className={input} /></Field>
        </div>
        <Field label="Work email" error={d.email && !emailValid ? "Enter a valid email." : undefined}><input type="email" value={d.email} onChange={(e) => up({ email: e.target.value, emailOk: false, emailCode: "" })} autoComplete="email" placeholder="name@company.com" className={input} /></Field>
        {freeEmail && <Note tone="warn">Free email addresses are allowed, but your registration is marked high risk and takes longer to check. A work email on your company's domain is faster.</Note>}
        <Field label="Password" hint="(10+ characters with a letter and a number)"><input type="password" value={d.password} onChange={(e) => up({ password: e.target.value })} autoComplete="new-password" className={input} /></Field>
        <Field label="Phone" error={d.phone && !phoneOk ? "Enter a valid phone number." : undefined}><input type="tel" value={d.phone} onChange={(e) => up({ phone: e.target.value })} autoComplete="tel" placeholder="+962 6 XXX XXXX" className={input} /></Field>
        {emailValid && (d.emailOk ? <Note>Email confirmed.</Note> : <div className="rounded-lg border border-card-border p-4"><OtpInput label={`Code sent to ${d.email}`} value={d.emailCode} onChange={(v) => up({ emailCode: v, emailOk: v.length === 6 })} onResend={() => toast("New code sent")} /></div>)}
      </div>) },
    { id: "mfa", title: "Turn on two-step sign-in", hint: "Required for company accounts. Every sign-in asks for a code, so a leaked password alone can't open your account.", valid: !!d.mfa, render: () => (
      d.mfa ? <div className="space-y-3"><Note>Two-step sign-in is on ({d.mfa === "app" ? "authenticator app" : "text message"}). Your backup codes are saved.</Note>
        <button type="button" onClick={() => up({ mfa: "" })} className="text-sm underline underline-offset-2">Set it up again</button></div>
      : <MfaSetup phone={d.phone} onDone={(m) => { up({ mfa: m }); toast.success("Two-step sign-in is on"); }} />) },
    { id: "company", title: "About your company", hint: "Students see this on your company page.", valid: !!d.legal.trim() && !!d.sector && !!d.size && !!siteDomain && descLen >= 100 && descLen <= 1000, render: () => (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Legal name" hint="(as on your licence)"><input value={d.legal} onChange={(e) => up({ legal: e.target.value })} className={input} /></Field>
          <Field label="Trading name" hint="(if different)"><input value={d.trading} onChange={(e) => up({ trading: e.target.value })} className={input} /></Field>
          <Field label="Sector"><select value={d.sector} onChange={(e) => up({ sector: e.target.value })} className={input}><option value="">Choose a sector</option>{t.sectors.filter((s) => !s.hidden).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Company size"><select value={d.size} onChange={(e) => up({ size: e.target.value })} className={input}><option value="">Choose</option>{SIZES.map((s) => <option key={s}>{s} employees</option>)}</select></Field>
          <Field label="Founded" hint="(year)"><input type="number" min={1900} max={2026} value={d.founded} onChange={(e) => up({ founded: e.target.value })} className={input} /></Field>
          <Field label="Website"><input value={d.website} onChange={(e) => up({ website: e.target.value })} placeholder="company.com" className={input} /></Field>
        </div>
        {domainMismatch && <Note tone="warn">Your email ({emailDomain}) and website ({siteDomain}) are on different domains. That's fine, but we may ask for extra proof.</Note>}
        <Field label="LinkedIn page" hint="(optional)"><input value={d.linkedin} onChange={(e) => up({ linkedin: e.target.value })} placeholder="linkedin.com/company/…" className={input} /></Field>
        <Field label="Description" hint={`(${descLen}/1000, at least 100)`} error={descLen > 0 && descLen < 100 ? "Write at least 100 characters." : undefined}>
          <textarea value={d.description} onChange={(e) => up({ description: e.target.value })} rows={5} maxLength={1000} placeholder="What you do, who your team is, and what interns learn with you." className="w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" /></Field>
        <div className="space-y-1.5"><span className="text-sm font-medium">Logo <span className="font-normal text-muted-foreground">(PNG or JPG, square works best)</span></span>
          <label className="flex cursor-pointer items-center gap-3 rounded-md border-2 border-dashed border-input px-3 py-3 text-sm hover:border-signal"><Upload className="size-4 text-muted-foreground" />{d.logo || "Choose an image"}
            <input type="file" accept=".png,.jpg,.jpeg" className="sr-only" aria-label="Logo" onChange={(e) => e.target.files?.[0] && up({ logo: e.target.files[0].name })} /></label></div>
        <p className="text-xs text-muted-foreground">Your sector can be changed later only through the Matchline team.</p>
      </div>) },
    { id: "locations", title: "Where you are", hint: "Add every office where interns may work.", valid: d.locations.some((l) => l.city), render: () => (
      <div className="space-y-3">
        {d.locations.map((l, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
            <select value={l.city} onChange={(e) => up({ locations: d.locations.map((x, j) => (j === i ? { ...x, city: e.target.value } : x)) })} aria-label={`City ${i + 1}`} className={input}><option value="">City</option>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
            <input value={l.address} onChange={(e) => up({ locations: d.locations.map((x, j) => (j === i ? { ...x, address: e.target.value } : x)) })} placeholder="Street, building" aria-label={`Address ${i + 1}`} className={input} />
            {d.locations.length > 1 ? <button type="button" aria-label="Remove location" onClick={() => up({ locations: d.locations.filter((_, j) => j !== i) })} className="grid size-11 place-items-center rounded-md hover:bg-quiet-hover"><Trash2 className="size-4" /></button> : <span />}
          </div>
        ))}
        <button type="button" onClick={() => up({ locations: [...d.locations, { city: "", address: "" }] })} className="inline-flex items-center gap-1 text-sm underline underline-offset-2"><Plus className="size-4" />Add another office</button>
      </div>) },
    { id: "documents", title: "Documents", hint: "We use these only to verify your company. They're stored privately and checked for viruses.", valid: !!d.licenceNo.trim() && !!d.licence && !!d.taxNo.trim() && !!d.tax, render: () => (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business licence number"><input value={d.licenceNo} onChange={(e) => up({ licenceNo: e.target.value })} className={input} /></Field>
          <Field label="Tax number"><input value={d.taxNo} onChange={(e) => up({ taxNo: e.target.value })} className={input} /></Field>
        </div>
        <DocUpload label="Business licence" value={d.licence} onChange={(v) => up({ licence: v })} />
        <DocUpload label="Tax certificate" value={d.tax} onChange={(v) => up({ tax: v })} />
        <DocUpload label="Company profile" hint="(optional)" value={d.profile} onChange={(v) => up({ profile: v })} />
      </div>) },
    { id: "review", title: "Check and agree", valid: Object.values(d.agree).every(Boolean), render: () => (
      <div className="space-y-5">
        <dl className="divide-y divide-divider rounded-lg border border-card-border bg-card text-sm">
          {([["Account", `${d.name} · ${d.title} · ${d.email}`], ["Two-step sign-in", d.mfa === "app" ? "Authenticator app" : d.mfa === "sms" ? "Text message" : "—"], ["Company", `${d.legal}${d.trading ? ` (${d.trading})` : ""} · ${t.sectors.find((s) => s.id === d.sector)?.name ?? ""} · ${d.size}`], ["Website", siteDomain], ["Offices", d.locations.filter((l) => l.city).map((l) => l.city).join(", ")], ["Documents", [d.licence && "Licence", d.tax && "Tax certificate", d.profile && "Company profile"].filter(Boolean).join(", ")]] as const)
            .map(([k, v]) => <div key={k} className="flex gap-3 p-4"><dt className="w-36 shrink-0 text-muted-foreground">{k}</dt><dd className="min-w-0 flex-1 break-words">{v || "—"}</dd></div>)}
        </dl>
        <fieldset className="space-y-3">
          <legend className="sr-only">Agreements</legend>
          {([["terms", <>I agree to the <a href="/" target="_blank" rel="noreferrer" className="underline">terms of use</a>.</>], ["privacy", <>I agree to the <a href="/" target="_blank" rel="noreferrer" className="underline">privacy policy</a>.</>],
            ["true", "The information is true and I'm authorized to register this company."],
            ["policy", "We treat students fairly: no unpaid work disguised as a test task, and honest ratings after interviews."]] as const).map(([k, text]) => (
            <label key={k} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={d.agree[k]} onChange={(e) => up({ agree: { ...d.agree, [k]: e.target.checked } })} className="mt-0.5 size-4 accent-[var(--signal)]" /><span>{text}</span></label>
          ))}
        </fieldset>
        {submitted && submitted !== "done" && <p role="alert" className="rounded-md bg-status-negative-bg p-3 text-sm text-status-negative">This company may already have an account ({submitted}). Contact us and we'll help you get access.</p>}
      </div>) },
  ];

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
      <Link to="/" aria-label="Matchline home" className="mx-auto mb-8 flex w-fit items-center gap-2 font-semibold"><LogoMark size={24} />Matchline</Link>
      <StepWizard storageKey={KEY} steps={steps} finishLabel="Submit for review" onFinish={async () => {
        if (apiEnabled) {
          const loc = d.locations.find((l) => l.city) ?? { city: "", address: "" };
          try {
            await api("/auth/register/company", { method: "POST", body: { contactName: d.name, email: d.email, password: d.password, name: d.trading || d.legal, legalName: d.legal, registryNumber: d.licenceNo || d.taxNo,
              sectorId: d.sector, size: d.size, city: loc.city, address: loc.address, website: d.website, phone: d.phone, about: d.description } });
            setMfaSetup(true);
          } catch (e) { toast.error((e as Error).message); }
          return;
        }
        const dup = submitCompanyRegistration({ name: d.trading || d.legal, industry: t.sectors.find((s) => s.id === d.sector)?.name ?? "Other", city: d.locations.find((l) => l.city)?.city ?? "", size: d.size.replace(" employees", ""), email: d.email, website: d.website, licence: !!d.licence, tax: !!d.tax, profile: !!d.profile });
        if (!dup) { try { localStorage.setItem("matchline-company-registration", d.trading || d.legal); } catch { /* storage blocked */ } }
        setSubmitted(dup ?? "done");
      }} />
      <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-muted-foreground">Already registered? <Link to="/company/login" className="underline underline-offset-2">Sign in</Link></p>
    </div>
  );
}
