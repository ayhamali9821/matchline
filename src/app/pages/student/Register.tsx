import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AlertTriangle, BookOpen, Briefcase, GraduationCap, Info, Plus, Repeat, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "../../layouts/shell/Logo";
import { StepWizard, useAutosave, type WizardStep } from "../../components/forms/StepWizard";
import { OtpInput } from "../../components/forms/OtpInput";
import { LevelPicker, HONESTY } from "../../components/trust/LevelPicker";
import { Button } from "../../components/ui/button";
import { useLimit } from "../../data/config";
import { emailMatchesUniversity, matches, needsProof, skillsForTrack, interestsForTrack, useTaxonomy } from "../../data/taxonomy";
import { cn } from "../../utils/cn";
import { MissingUniversity } from "../../components/student/MissingUniversity";
import { apiEnabled } from "../../api/client";
import { confirmSignupCode, currentUser, registerStudentAccount, resendSignupCode, saveOnboarding } from "../../api/sync";

// Student sign-up (plan/FRONTEND_PLAN_V2.md phase 4a). A university student picks the university and
// signs up with the university email (its domain must match); everyone else uses any email. The
// email code confirms the account, and finishing sign-up means the student is verified. Phone is
// optional, with no code. The track decides which skills and interests come first; levels use the
// field's texts. Autosaves every step; the student stays hidden from companies until the
// assessment is finished and the profile generated.

export type UserType = "University student" | "Recent graduate" | "Course learner" | "Career switcher";
export interface Draft {
  type: UserType | "";
  name: string; email: string; password: string; phone: string; terms: boolean;
  emailCode: string; emailOk: boolean;
  linkedin: string; portfolio: string; city: string;
  university: string; major: string; gradYear: string; studentNow: boolean;
  courses: { name: string; provider: string; date: string; link: string }[];
  experience: { company: string; role: string; months: string }[];
  track: string; track2: string;
  modes: string[]; cities: string[]; from: string; to: string; hours: string; pay: string;
  skills: { id: string; level: number; evidence: string[] }[];
  interests: string[];
  suggested: string[];
  universityId?: string; // university students: the chosen university (its email is the account email)
  account?: boolean; // API mode: the account exists (created at the account step)
}
export const EMPTY_DRAFT: Draft = {
  type: "", name: "", email: "", password: "", phone: "", terms: false, emailCode: "", emailOk: false,
  linkedin: "", portfolio: "", city: "", university: "", major: "", gradYear: "", studentNow: true, courses: [], experience: [],
  track: "", track2: "", modes: [], cities: [], from: "", to: "", hours: "", pay: "", skills: [], interests: [], suggested: [],
};
export const DRAFT_KEY = "matchline-student-signup";

const TYPES: { id: UserType; title: string; text: string; icon: typeof GraduationCap }[] = [
  { id: "University student", title: "University student", text: "I'm studying at a university now.", icon: GraduationCap },
  { id: "Recent graduate", title: "Recent graduate", text: "I graduated in the last two years.", icon: BookOpen },
  { id: "Course learner", title: "Course or bootcamp learner", text: "I learned through courses, a bootcamp or on my own.", icon: Briefcase },
  { id: "Career switcher", title: "Career switcher", text: "I worked in another field and want to move.", icon: Repeat },
];
const CITIES = ["Amman", "Irbid", "Zarqa", "Aqaba", "Salt", "Madaba", "Remote only"];
const MODES = ["On site", "Online", "Hybrid"];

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
function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn("rounded-md px-3.5 py-1.5 text-sm", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>{children}</button>;
}
function Note({ tone = "info", children }: { tone?: "info" | "warn"; children: React.ReactNode }) {
  return <p className={cn("flex items-start gap-2 rounded-md p-3 text-sm", tone === "warn" ? "bg-status-waiting-bg text-status-waiting" : "bg-muted")}>{tone === "warn" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}{children}</p>;
}
const passwordOk = (p: string) => p.length >= 10 && /[A-Za-z]/.test(p) && /\d/.test(p);
const strength = (p: string) => (!p ? 0 : passwordOk(p) ? (p.length >= 14 ? 3 : 2) : 1);

export function StudentRegister() {
  const navigate = useNavigate();
  const t = useTaxonomy();
  const [d, setD, clear] = useAutosave<Draft>(DRAFT_KEY, EMPTY_DRAFT);
  const up = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const minSkills = useLimit("student.skills_min"), minI = useLimit("student.interests_min"), maxI = useLimit("student.interests_max");
  const [skillQ, setSkillQ] = useState(""), [interestQ, setInterestQ] = useState(""), [open, setOpen] = useState<string>("");
  const tracks = [d.track, d.track2].filter(Boolean);
  const sk = useMemo(() => skillsForTrack(tracks), [d.track, d.track2, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const it = useMemo(() => interestsForTrack(tracks), [d.track, d.track2, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const skillName = (id: string) => t.skills.find((s) => s.id === id)?.name ?? id;
  const highCount = d.skills.filter((s) => s.level >= 9).length;
  const proofMissing = d.skills.filter((s) => needsProof(s.level) && !s.evidence.some((e) => e.trim()));
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email);
  const isUni = d.type === "University student";
  const uni = t.universities.find((u) => u.id === d.universityId);
  const signupUnis = t.universities.filter((u) => u.emailDomains?.length && !u.hidden);
  const uniEmailOk = !isUni || (!!uni && emailMatchesUniversity(d.email, uni));
  const emailError = !d.email ? undefined : !emailValid ? "Enter a valid email." : !uniEmailOk && uni ? `Use your ${uni.name} email (it ends with @${uni.emailDomains![0]}).` : undefined;
  const [busy, setBusy] = useState(false), [codeError, setCodeError] = useState("");
  // API mode: a student who already has an account (came back later) skips account creation.
  const hasAccount = apiEnabled && (!!d.account || !!currentUser()?.roles.includes("student"));
  const createAccount = async () => {
    setBusy(true);
    try { await registerStudentAccount({ name: d.name.trim(), email: d.email.trim(), password: d.password, type: d.type, phone: d.phone.trim(), universityId: isUni ? d.universityId : undefined }); up({ account: true, password: "" }); toast.success(`Account created. We sent a code to ${d.email}.`); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't create the account. Try again."); }
    finally { setBusy(false); }
  };
  const checkCode = async (v: string) => {
    up({ emailCode: v }); setCodeError("");
    if (v.length !== 6) return;
    try { await confirmSignupCode(v); up({ emailCode: v, emailOk: true }); }
    catch (e) { setCodeError(e instanceof Error ? e.message : "That code is wrong."); }
  };
  const phoneValid = !d.phone.trim() || /^\+?\d[\d\s]{7,}$/.test(d.phone);

  const apiAccount = () => (
    <div className="space-y-4">
      <Field label="Full name"><input value={d.name} disabled={hasAccount} onChange={(e) => up({ name: e.target.value })} autoComplete="name" className={input} /></Field>
      {isUni && <Field label="Your university" hint="(sign up with its email)"><select value={d.universityId ?? ""} disabled={hasAccount} onChange={(e) => { const u = t.universities.find((x) => x.id === e.target.value); up({ universityId: e.target.value, university: u?.name ?? "", emailOk: false, emailCode: "" }); }} className={input}><option value="">Choose your university</option>{signupUnis.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>}
      {isUni && !hasAccount && !d.universityId && <MissingUniversity />}
      <Field label={isUni ? "University email" : "Email"} hint={isUni && uni ? `(ends with @${uni.emailDomains![0]})` : undefined} error={emailError}><input type="email" value={d.email} disabled={hasAccount} onChange={(e) => up({ email: e.target.value, emailOk: false, emailCode: "" })} autoComplete="email" className={input} /></Field>
      {!hasAccount && <Field label="Password" hint="(10+ characters with a letter and a number)">
        <input type="password" value={d.password} onChange={(e) => up({ password: e.target.value })} autoComplete="new-password" className={input} />
        <span className="flex gap-1" aria-hidden="true">{[1, 2, 3].map((n) => <span key={n} className={cn("h-1 flex-1 rounded-md", strength(d.password) >= n ? (strength(d.password) === 1 ? "bg-status-negative" : strength(d.password) === 2 ? "bg-status-waiting" : "bg-status-positive") : "bg-muted")} />)}</span>
        <span className="sr-only">Strength {["none", "weak", "good", "strong"][strength(d.password)]}</span>
      </Field>}
      <Field label="Phone" hint="(optional)" error={d.phone && !phoneValid ? "Enter a valid phone number." : undefined}><input type="tel" value={d.phone} disabled={hasAccount} onChange={(e) => up({ phone: e.target.value })} autoComplete="tel" placeholder="+962 7X XXX XXXX" className={input} /></Field>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={d.terms} onChange={(e) => up({ terms: e.target.checked })} className="mt-0.5 size-4 accent-[var(--signal)]" />I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="underline">terms</a> and the <a href="/privacy" target="_blank" rel="noreferrer" className="underline">privacy policy</a>.</label>
      {!hasAccount
        ? <Button loading={busy} disabled={!d.name.trim() || !emailValid || !uniEmailOk || !passwordOk(d.password) || !phoneValid || !d.terms} onClick={() => void createAccount()}>Create my account</Button>
        : d.emailOk ? <Note>Email confirmed.</Note>
        : <div className="rounded-lg border border-card-border p-4"><OtpInput label={`Code sent to ${d.email}`} value={d.emailCode} error={codeError || undefined} onChange={(v) => void checkCode(v)} onResend={() => { void resendSignupCode().then((r) => { if (r.verified) up({ emailOk: true }); else toast("New code sent"); }).catch((e: Error) => toast.error(e.message)); }} /></div>}
      {!hasAccount && <p className="text-sm text-muted-foreground">Already have an account? <Link to="/student/login" className="underline underline-offset-2">Sign in</Link> and come back here to finish.</p>}
    </div>
  );

  const steps: WizardStep[] = [
    { id: "type", title: "Which describes you best?", hint: "Matchline is for anyone starting out: students, graduates, course learners and career switchers.", valid: !!d.type, render: () => (
      <div role="radiogroup" aria-label="Who you are" className="grid gap-3 sm:grid-cols-2">
        {TYPES.map((x) => (
          <button key={x.id} type="button" role="radio" aria-checked={d.type === x.id} onClick={() => up({ type: x.id, studentNow: x.id === "University student" })}
            className={cn("flex items-start gap-3 rounded-lg border p-4 text-left", d.type === x.id ? "border-signal bg-signal-tint" : "border-card-border bg-card hover:border-secondary-border-hover")}>
            <x.icon className="mt-0.5 size-5" aria-hidden="true" /><span><span className="block font-semibold">{x.title}</span><span className="text-sm text-muted-foreground">{x.text}</span></span>
          </button>
        ))}
      </div>) },
    { id: "account", title: "Create your account", hint: isUni ? "Use your university email. We send it a code; confirming it verifies you as a student." : "Any email works. We confirm it with a code.", valid: apiEnabled ? hasAccount && d.emailOk && phoneValid && d.terms : !!d.name.trim() && emailValid && uniEmailOk && passwordOk(d.password) && phoneValid && d.terms && d.emailOk, render: () => apiEnabled ? (
      apiAccount()
    ) : (
      <div className="space-y-4">
        <Field label="Full name"><input value={d.name} onChange={(e) => up({ name: e.target.value })} autoComplete="name" className={input} /></Field>
        {isUni && <Field label="Your university" hint="(sign up with its email)"><select value={d.universityId ?? ""} onChange={(e) => { const u = t.universities.find((x) => x.id === e.target.value); up({ universityId: e.target.value, university: u?.name ?? "", emailOk: false, emailCode: "" }); }} className={input}><option value="">Choose your university</option>{signupUnis.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>}
      {isUni && !hasAccount && !d.universityId && <MissingUniversity />}
      <Field label={isUni ? "University email" : "Email"} hint={isUni && uni ? `(ends with @${uni.emailDomains![0]})` : undefined} error={emailError}><input type="email" value={d.email} onChange={(e) => up({ email: e.target.value, emailOk: false, emailCode: "" })} autoComplete="email" className={input} /></Field>
        <Field label="Password" hint="(10+ characters with a letter and a number)">
          <input type="password" value={d.password} onChange={(e) => up({ password: e.target.value })} autoComplete="new-password" className={input} />
          <span className="flex gap-1" aria-hidden="true">{[1, 2, 3].map((n) => <span key={n} className={cn("h-1 flex-1 rounded-md", strength(d.password) >= n ? (strength(d.password) === 1 ? "bg-status-negative" : strength(d.password) === 2 ? "bg-status-waiting" : "bg-status-positive") : "bg-muted")} />)}</span>
          <span className="sr-only">Strength {["none", "weak", "good", "strong"][strength(d.password)]}</span>
        </Field>
        <Field label="Phone" hint="(optional)" error={d.phone && !phoneValid ? "Enter a valid phone number." : undefined}><input type="tel" value={d.phone} onChange={(e) => up({ phone: e.target.value })} autoComplete="tel" placeholder="+962 7X XXX XXXX" className={input} /></Field>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={d.terms} onChange={(e) => up({ terms: e.target.checked })} className="mt-0.5 size-4 accent-[var(--signal)]" />I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="underline">terms</a> and the <a href="/privacy" target="_blank" rel="noreferrer" className="underline">privacy policy</a>.</label>
        {emailValid && uniEmailOk && (d.emailOk ? <Note>Email confirmed.</Note> : <div className="rounded-lg border border-card-border p-4"><OtpInput label={`Code sent to ${d.email}`} value={d.emailCode} onChange={(v) => up({ emailCode: v, emailOk: v.length === 6 })} onResend={() => toast("New code sent")} /></div>)}
      </div>) },
    { id: "contact", title: "How companies can see your work", hint: "Companies see these links on your profile. Your phone and email are shared only once an interview is booked.", valid: !!d.city, render: () => (
      <div className="space-y-4">
        <Field label="City"><select value={d.city} onChange={(e) => up({ city: e.target.value })} className={input}><option value="">Choose your city</option>{CITIES.filter((c) => c !== "Remote only").map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="LinkedIn" hint="(optional)"><input value={d.linkedin} onChange={(e) => up({ linkedin: e.target.value })} placeholder="linkedin.com/in/…" className={input} /></Field>
        <Field label="Portfolio or website" hint="(optional)"><input value={d.portfolio} onChange={(e) => up({ portfolio: e.target.value })} placeholder="https://" className={input} /></Field>
      </div>) },
    { id: "background", title: "Your background", hint: "Fill in at least one: university, courses or experience.", valid: !!(d.university.trim() || d.courses.some((c) => c.name.trim()) || d.experience.some((x) => x.company.trim())), render: () => (
      <div className="space-y-6">
        <section className="space-y-3">
          <h2 className="font-semibold">University {d.type !== "University student" && d.type !== "Recent graduate" && <span className="font-normal text-muted-foreground">(optional)</span>}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="University"><select value={d.university} onChange={(e) => up({ university: e.target.value })} className={input}><option value="">None</option>{t.universities.map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}<option value="Other">Other</option></select></Field>
            <Field label="Major" hint="(as written by your university)"><input value={d.major} onChange={(e) => up({ major: e.target.value })} className={input} /></Field>
            <Field label={d.type === "Recent graduate" ? "Graduated in" : "Expected graduation"}><input type="number" min={2015} max={2032} value={d.gradYear} onChange={(e) => up({ gradYear: e.target.value })} className={input} /></Field>
          </div>
        </section>
        <section className="space-y-3">
          <h2 className="font-semibold">Courses and bootcamps</h2>
          {d.courses.map((c, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-card-border p-3 sm:grid-cols-[1fr_1fr_8rem_auto]">
              <input aria-label="Course name" placeholder="Course name" value={c.name} onChange={(e) => up({ courses: d.courses.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} className={input} />
              <input aria-label="Provider" placeholder="Provider" value={c.provider} onChange={(e) => up({ courses: d.courses.map((x, j) => (j === i ? { ...x, provider: e.target.value } : x)) })} className={input} />
              <input aria-label="Year" placeholder="Year" value={c.date} onChange={(e) => up({ courses: d.courses.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })} className={input} />
              <button type="button" aria-label="Remove course" onClick={() => up({ courses: d.courses.filter((_, j) => j !== i) })} className="grid size-11 place-items-center rounded-md hover:bg-quiet-hover"><Trash2 className="size-4" /></button>
              <input aria-label="Certificate link" placeholder="Certificate link (optional)" value={c.link} onChange={(e) => up({ courses: d.courses.map((x, j) => (j === i ? { ...x, link: e.target.value } : x)) })} className={cn(input, "sm:col-span-3")} />
            </div>
          ))}
          <button type="button" onClick={() => up({ courses: [...d.courses, { name: "", provider: "", date: "", link: "" }] })} className="inline-flex items-center gap-1 text-sm underline underline-offset-2"><Plus className="size-4" />Add a course</button>
          {d.courses.length > 0 && <p className="text-xs text-muted-foreground">Courses show as "Self-reported". Companies may ask about them in the interview.</p>}
        </section>
        <section className="space-y-3">
          <h2 className="font-semibold">Experience <span className="font-normal text-muted-foreground">(optional)</span></h2>
          {d.experience.map((x, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_7rem_auto]">
              <input aria-label="Company" placeholder="Company" value={x.company} onChange={(e) => up({ experience: d.experience.map((y, j) => (j === i ? { ...y, company: e.target.value } : y)) })} className={input} />
              <input aria-label="Role" placeholder="Role" value={x.role} onChange={(e) => up({ experience: d.experience.map((y, j) => (j === i ? { ...y, role: e.target.value } : y)) })} className={input} />
              <input aria-label="Months" placeholder="Months" value={x.months} onChange={(e) => up({ experience: d.experience.map((y, j) => (j === i ? { ...y, months: e.target.value } : y)) })} className={input} />
              <button type="button" aria-label="Remove experience" onClick={() => up({ experience: d.experience.filter((_, j) => j !== i) })} className="grid size-11 place-items-center rounded-md hover:bg-quiet-hover"><Trash2 className="size-4" /></button>
            </div>
          ))}
          <button type="button" onClick={() => up({ experience: [...d.experience, { company: "", role: "", months: "" }] })} className="inline-flex items-center gap-1 text-sm underline underline-offset-2"><Plus className="size-4" />Add experience</button>
        </section>
      </div>) },
    { id: "track", title: "What do you want to train in?", hint: "Your track decides which skills and interests you see first. You can change it once a year.", valid: !!d.track, render: () => (
      <div className="space-y-5">
        {t.fields.map((f) => (
          <section key={f.id}>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{f.name}</h2>
            <div className="flex flex-wrap gap-2">{t.tracks.filter((x) => x.field === f.id && !x.hidden).map((x) => (
              <Choice key={x.id} on={d.track === x.id} onClick={() => up({ track: x.id, track2: d.track2 === x.id ? "" : d.track2 })}>{x.name}</Choice>
            ))}</div>
          </section>
        ))}
        {d.track && <Field label="Second track" hint="(optional, for example a minor)"><select value={d.track2} onChange={(e) => up({ track2: e.target.value })} className={input}><option value="">None</option>{t.tracks.filter((x) => x.id !== d.track && !x.hidden).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>}
        <p className="text-sm text-muted-foreground">Can't find yours? Pick the closest one; you can search every skill in the next steps.</p>
      </div>) },
    { id: "prefs", title: "What kind of internship suits you?", valid: d.modes.length > 0 && d.cities.length > 0 && !!d.pay, render: () => (
      <div className="space-y-5">
        <fieldset><legend className="mb-2 text-sm font-medium">Work mode <span className="font-normal text-muted-foreground">(pick any)</span></legend><div className="flex flex-wrap gap-2">{MODES.map((m) => <Choice key={m} on={d.modes.includes(m)} onClick={() => up({ modes: d.modes.includes(m) ? d.modes.filter((x) => x !== m) : [...d.modes, m] })}>{m}</Choice>)}</div></fieldset>
        <fieldset><legend className="mb-2 text-sm font-medium">Cities you can train in</legend><div className="flex flex-wrap gap-2">{CITIES.map((c) => <Choice key={c} on={d.cities.includes(c)} onClick={() => up({ cities: d.cities.includes(c) ? d.cities.filter((x) => x !== c) : [...d.cities, c] })}>{c}</Choice>)}</div></fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Available from"><input type="date" value={d.from} onChange={(e) => up({ from: e.target.value })} className={input} /></Field>
          <Field label="Until"><input type="date" value={d.to} onChange={(e) => up({ to: e.target.value })} className={input} /></Field>
          <Field label="Hours per week"><input type="number" min={5} max={48} value={d.hours} onChange={(e) => up({ hours: e.target.value })} className={input} /></Field>
        </div>
        <fieldset><legend className="mb-2 text-sm font-medium">Pay</legend><div className="flex flex-wrap gap-2">{["Paid only", "Unpaid is fine", "Either"].map((p) => <Choice key={p} on={d.pay === p} onClick={() => up({ pay: p })}>{p}</Choice>)}</div></fieldset>
      </div>) },
    { id: "skills", title: "Your technical skills", hint: `Add at least ${minSkills}. Your track's skills come first, most wanted first.`, valid: d.skills.length >= minSkills && d.skills.every((s) => s.level > 0) && proofMissing.length === 0, render: () => (
      <div className="space-y-4">
        <Note tone="warn">{HONESTY.open}</Note>
        {d.skills.length > 0 && (
          <ul className="space-y-2">
            {d.skills.map((s) => (
              <li key={s.id} className="rounded-lg border border-card-border bg-card">
                <div className="flex items-center gap-3 p-3">
                  <button type="button" onClick={() => setOpen(open === s.id ? "" : s.id)} aria-expanded={open === s.id} className="min-w-0 flex-1 text-left">
                    <span className="font-semibold">{skillName(s.id)}</span>
                    <span className="ml-2 text-sm text-muted-foreground">{s.level ? `${s.level} of 10` : "Choose a level"}{needsProof(s.level) && !s.evidence.some((e) => e.trim()) && <span className="ml-2 text-danger">Proof needed</span>}</span>
                  </button>
                  <button type="button" aria-label={`Remove ${skillName(s.id)}`} onClick={() => up({ skills: d.skills.filter((x) => x.id !== s.id) })} className="grid size-9 place-items-center rounded-md hover:bg-quiet-hover"><X className="size-4" /></button>
                </div>
                {open === s.id && <div className="border-t border-divider p-3">
                  <LevelPicker skillId={s.id} skillName={skillName(s.id)} track={d.track} value={s.level}
                    onChange={(v) => up({ skills: d.skills.map((x) => (x.id === s.id ? { ...x, level: v, evidence: needsProof(v) && x.evidence.length === 0 ? [""] : x.evidence } : x)) })}
                    evidence={s.evidence} onEvidence={(ev) => up({ skills: d.skills.map((x) => (x.id === s.id ? { ...x, evidence: ev } : x)) })} />
                </div>}
              </li>
            ))}
          </ul>
        )}
        {highCount >= 3 && <Note tone="warn">{HONESTY.many}</Note>}
        <label className="flex h-11 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-signal"><Search className="size-4 text-muted-foreground" />
          <input value={skillQ} onChange={(e) => setSkillQ(e.target.value)} placeholder="Search every skill" aria-label="Search skills" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
        {[["For your track", sk.mine], ["Other skills", sk.others]].map(([label, list]) => {
          const shown = (list as typeof sk.mine).filter((s) => matches(skillQ, s) && !d.skills.some((x) => x.id === s.id));
          if (!shown.length || (label === "Other skills" && !skillQ)) return null;
          return <section key={label as string}><h2 className="mb-2 text-sm font-semibold text-muted-foreground">{label as string}</h2>
            <div className="flex flex-wrap gap-2">{shown.slice(0, 24).map((s) => <button key={s.id} type="button" onClick={() => { up({ skills: [...d.skills, { id: s.id, level: 0, evidence: [] }] }); setOpen(s.id); }} className="inline-flex items-center gap-1 rounded-md bg-muted px-3 py-1.5 text-sm hover:bg-quiet-hover"><Plus className="size-3.5" />{s.name}</button>)}</div></section>;
        })}
        {skillQ.trim() && ![...sk.mine, ...sk.others].some((s) => matches(skillQ, s)) && (
          <p className="text-sm">Not in the list? <button type="button" className="underline underline-offset-2" onClick={() => { up({ suggested: [...d.suggested, skillQ.trim()] }); toast.success(`"${skillQ.trim()}" sent as a suggestion`); setSkillQ(""); }}>Suggest "{skillQ.trim()}"</button></p>
        )}
      </div>) },
    { id: "interests", title: "What do you want to work on?", hint: `Pick ${minI} to ${maxI}. Interests are what you want to grow into, even without the skills yet.`, valid: d.interests.length >= minI && d.interests.length <= maxI, render: () => (
      <div className="space-y-4">
        <label className="flex h-11 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-signal"><Search className="size-4 text-muted-foreground" />
          <input value={interestQ} onChange={(e) => setInterestQ(e.target.value)} placeholder="Search interests" aria-label="Search interests" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
        {[["For your track", it.mine], ["Other interests", it.others]].map(([label, list]) => {
          const shown = (list as typeof it.mine).filter((i) => matches(interestQ, i));
          if (!shown.length) return null;
          return <section key={label as string}><h2 className="mb-2 text-sm font-semibold text-muted-foreground">{label as string}</h2>
            <div className="flex flex-wrap gap-2">{shown.map((i) => { const on = d.interests.includes(i.id); return <Choice key={i.id} on={on} onClick={() => up({ interests: on ? d.interests.filter((x) => x !== i.id) : d.interests.length >= maxI ? d.interests : [...d.interests, i.id] })}>{i.name}</Choice>; })}</div></section>;
        })}
        <p className="text-sm text-muted-foreground">{d.interests.length} of {maxI} picked.{d.interests.length >= maxI && " Remove one to pick another."}</p>
        {interestQ.trim() && ![...it.mine, ...it.others].some((i) => matches(interestQ, i)) && (
          <p className="text-sm">Not in the list? <button type="button" className="underline underline-offset-2" onClick={() => { up({ suggested: [...d.suggested, interestQ.trim()] }); toast.success(`"${interestQ.trim()}" sent as a suggestion`); setInterestQ(""); }}>Suggest "{interestQ.trim()}"</button></p>
        )}
      </div>) },
    { id: "review", title: "Check everything", hint: "Fix anything now. Your skill levels are the part companies will test.", render: () => {
      const go = (i: number) => { try { localStorage.setItem(`${DRAFT_KEY}:step`, JSON.stringify({ i })); } catch { /* storage blocked */ } window.location.reload(); };
      const rows: [string, string, number][] = [
        ["You are", d.type, 0], ["Account", `${d.name} · ${d.email} · ${d.phone}`, 1], ["City and links", [d.city, d.linkedin, d.portfolio].filter(Boolean).join(" · "), 2],
        ["Background", [d.university && `${d.university}${d.major ? `, ${d.major}` : ""}`, d.courses.filter((c) => c.name).map((c) => c.name).join(", "), d.experience.filter((x) => x.company).map((x) => `${x.role} at ${x.company}`).join(", ")].filter(Boolean).join(" · "), 3],
        ["Track", [t.tracks.find((x) => x.id === d.track)?.name, t.tracks.find((x) => x.id === d.track2)?.name].filter(Boolean).join(" + "), 4],
        ["Preferences", `${d.modes.join(", ")} · ${d.cities.join(", ")} · ${d.pay}${d.hours ? ` · ${d.hours} h/week` : ""}`, 5],
        ["Skills", d.skills.map((s) => `${skillName(s.id)} ${s.level}`).join(" · "), 6],
        ["Interests", d.interests.map((id) => t.interests.find((i) => i.id === id)?.name).join(" · "), 7],
      ];
      return <div className="space-y-4">
        <Note tone="warn">{HONESTY.review}</Note>
        <dl className="divide-y divide-divider rounded-lg border border-card-border bg-card">
          {rows.map(([k, v, i]) => <div key={k} className="flex items-start gap-3 p-4"><dt className="w-28 shrink-0 text-sm text-muted-foreground">{k}</dt><dd className="min-w-0 flex-1 text-sm">{v || "—"}</dd><button type="button" onClick={() => go(i)} className="text-sm underline underline-offset-2">Edit</button></div>)}
        </dl>
      </div>; } },
    { id: "intro", title: "Last step: the scenario assessment", hint: "It measures 15 soft skills through short work situations. There are no right answers to memorise.", render: () => (
      <div className="space-y-4">
        <ul className="space-y-2 rounded-lg border border-card-border bg-card p-5 text-sm">
          <li>• 60 short situations, then a few optional ones. Most people need around 25 minutes.</li>
          <li>• You can pause any time and continue later from the same question. A break is offered every 10 questions.</li>
          <li>• <b>You can take it once.</b> Results can't be retaken or edited; companies may adjust some of them after an interview.</li>
          <li>• Companies don't see you until you finish it and generate your profile.</li>
        </ul>
        <Note>Pick what you would really do first, not what sounds best. Answers that sound right but don't match how you act show up in interviews.</Note>
      </div>) },
  ];

  const finishApi = async () => {
    setBusy(true);
    try {
      await saveOnboarding({
        type: d.type, phone: d.phone.trim(), city: d.city, linkedin: d.linkedin.trim(), portfolio: d.portfolio.trim(),
        university: d.university, major: d.major.trim(), gradYear: d.gradYear ? Number(d.gradYear) : undefined,
        courses: d.courses.filter((c) => c.name.trim()), experience: d.experience.filter((x) => x.company.trim()),
        track: d.track, track2: d.track2 || undefined,
        preferences: { modes: d.modes, cities: d.cities, from: d.from, to: d.to, hours: d.hours ? Number(d.hours) : 0, pay: d.pay },
        interests: d.interests, skills: d.skills.map((s) => ({ skillId: s.id, level: s.level, evidence: s.evidence.filter((e) => e.trim()) })),
      });
      clear(); try { localStorage.removeItem(`${DRAFT_KEY}:step`); } catch { /* storage blocked */ }
      navigate("/student/scenarios");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't save. Try again."); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
      <Link to="/" aria-label="Matchline home" className="mx-auto mb-8 flex w-fit items-center gap-2 font-semibold"><LogoMark size={24} />Matchline</Link>
      <StepWizard storageKey={DRAFT_KEY} steps={steps} finishLabel="Start the assessment" saving={busy} onFinish={() => {
        if (apiEnabled) { void finishApi(); return; }
        try { localStorage.setItem("matchline-student-profile", JSON.stringify({ ...d, password: undefined, emailCode: undefined, createdAt: new Date().toISOString() })); } catch { /* storage blocked */ }
        void clear; navigate("/student/scenarios");
      }} />
    </div>
  );
}
