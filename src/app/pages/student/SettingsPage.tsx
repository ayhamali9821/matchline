import React, { useState } from "react";
import { apiEnabled } from "../../api/client";
import { VerifyApi } from "../../components/student/VerifyApi";
import { useNavigate, useSearchParams } from "react-router";
import { BadgeCheck, CheckCircle2, Clock, Download, FileUp, LogOut, Monitor, Pause, Search, Smartphone, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageTabs } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { Switch } from "../../components/ui/switch";
import { useLimit, withLimits } from "../../data/config";
import { useTaxonomy } from "../../data/taxonomy";
import { setProfile, useProfile } from "../../data/studentProfile";
import { addRequest, useStudentRequests } from "../../data/statusRequests";
import { submitDeleteRequest, submitNameFix } from "../../data/admin";
import { COMPANY_PROFILES } from "../../data/companyData";
import { cn } from "../../utils/cn";

// Student Settings (plan/FRONTEND_PLAN_V2.md 4c): account & security, visibility, notifications,
// verification, requests to the admin, data & account. Every limit comes from Platform limits.

type Tab = "account" | "visibility" | "notifications" | "verification" | "requests" | "data";
const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft sm:p-6";
const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal";
// Demo state the backend would return
const NEXT_INTERVIEW_IN_DAYS = 1; // Stellar Cloud on May 18
const DEVICES = [{ id: "d1", name: "Chrome on Windows", where: "Amman", last: "Now", current: true, icon: Monitor }, { id: "d2", name: "Safari on iPhone", where: "Amman", last: "15 May", current: false, icon: Smartphone }];
const NOTIFS: { key: string; label: string; essential?: boolean }[] = [
  { key: "interviews", label: "Interviews and reminders", essential: true }, { key: "offers", label: "Offers and deadlines", essential: true },
  { key: "admin", label: "Decisions from the Matchline team", essential: true }, { key: "invites", label: "Invitations from companies" },
  { key: "messages", label: "Messages from companies" }, { key: "skills", label: "Changes to your skill levels" }, { key: "matches", label: "New matching roles" },
];

function Toggle({ label, hint, on, onChange, disabled }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <span><span className="block font-medium">{label}</span>{hint && <span className="text-sm text-muted-foreground">{hint}</span>}</span>
      <Switch checked={on} onCheckedChange={onChange} disabled={disabled} aria-label={label} />
    </div>
  );
}

function HidePicker({ title, hint, sectors, companies, onSectors, onCompanies }: { title: string; hint: string; sectors: string[]; companies: string[]; onSectors: (v: string[]) => void; onCompanies: (v: string[]) => void }) {
  const t = useTaxonomy();
  const [q, setQ] = useState("");
  const found = q.trim() ? COMPANY_PROFILES.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) && !companies.includes(c.id)) : [];
  return (
    <section className={cn(card, "space-y-4")}>
      <div><h2 className="font-semibold">{title}</h2><p className="text-sm text-muted-foreground">{hint}</p></div>
      <div><h3 className="mb-2 text-sm font-medium">Whole sectors</h3>
        <div className="flex flex-wrap gap-2">{t.sectors.filter((s) => !s.hidden && s.id !== "other").map((s) => { const on = sectors.includes(s.id); return (
          <button key={s.id} type="button" aria-pressed={on} onClick={() => onSectors(on ? sectors.filter((x) => x !== s.id) : [...sectors, s.id])} className={cn("rounded-full px-3 py-1.5 text-sm", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>{s.name}</button>); })}</div>
        <p className="mt-2 text-xs text-muted-foreground">New companies in these sectors are covered automatically.</p></div>
      <div><h3 className="mb-2 text-sm font-medium">Specific companies</h3>
        <div className="mb-2 flex flex-wrap gap-2">{companies.map((id) => <span key={id} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">{COMPANY_PROFILES.find((c) => c.id === id)?.name}<button type="button" aria-label="Remove" onClick={() => onCompanies(companies.filter((x) => x !== id))}><X className="size-3.5" /></button></span>)}</div>
        <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-signal"><Search className="size-4 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a company" aria-label={`${title}: search a company`} className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
        {found.length > 0 && <ul className="mt-1 rounded-md border border-card-border">{found.slice(0, 5).map((c) => <li key={c.id}><button type="button" onClick={() => { onCompanies([...companies, c.id]); setQ(""); }} className="w-full px-3 py-2 text-left text-sm hover:bg-quiet-hover">{c.name}</button></li>)}</ul>}
      </div>
    </section>
  );
}

export function StudentSettings() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "account";
  const p = useProfile();
  const requests = useStudentRequests("s1");
  const undoDays = useLimit("account.deletion_undo_days"), pauseBlock = useLimit("student.no_pause_before_interview_days");
  const [pw, setPw] = useState({ old: "", next: "" }), [twoFa, setTwoFa] = useState(false), [newDevice, setNewDevice] = useState(true);
  const [vis, setVis] = useState(() => {
    const base = { open: true, publicLink: true, hideSectors: ["insurance"], hideCompanies: [] as string[], skipSectors: [] as string[], skipCompanies: [] as string[] };
    try { return { ...base, ...JSON.parse(localStorage.getItem("matchline-student-visibility") ?? "{}") }; } catch { return base; }
  });
  const [notifs, setNotifs] = useState<Record<string, { app: boolean; email: boolean }>>(() => Object.fromEntries(NOTIFS.map((n) => [n.key, { app: true, email: !!n.essential }])));
  const [upload, setUpload] = useState<"idle" | "checking" | "unclear" | "passed">(p.verified ? "passed" : "idle"), [tries, setTries] = useState(0);
  const [dialog, setDialog] = useState<"" | "status" | "name" | "pause" | "delete">("");
  const [form, setForm] = useState({ status: "Active", reason: "", text: "", name: "" });
  const blocked = NEXT_INTERVIEW_IN_DAYS <= pauseBlock;

  const runCheck = () => {
    setUpload("checking");
    window.setTimeout(() => { const n = tries + 1; setTries(n); if (n === 1) setUpload("unclear"); else { setUpload("passed"); setProfile({ verified: true, verifiedUntil: "2026-06-15" }); toast.success("You are a verified student until 15 Jun 2026."); } }, 900);
  };

  return (
    <div className="space-y-6">
      <PageTabs label="Settings sections" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })}
        tabs={[{ id: "account", label: "Account & security" }, { id: "visibility", label: "Visibility" }, { id: "notifications", label: "Notifications" }, { id: "verification", label: "Verification" }, { id: "requests", label: "Requests", count: requests.filter((r) => r.requestStatus === "Pending Review").length || undefined }, { id: "data", label: "Data & account" }]} />

      {tab === "account" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className={cn(card, "space-y-3")}>
            <h2 className="font-semibold">Change password</h2>
            <input type="password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} placeholder="Current password" aria-label="Current password" className={input} />
            <input type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} placeholder="New password (8+ with a letter and a number)" aria-label="New password" className={input} />
            <p className="text-xs text-muted-foreground">You'll be signed out on your other devices.</p>
            <Button disabled={!pw.old || !(pw.next.length >= 8 && /\d/.test(pw.next) && /[A-Za-z]/.test(pw.next))} onClick={() => { setPw({ old: "", next: "" }); toast.success("Password changed. Other devices were signed out."); }}>Change password</Button>
          </section>
          <section className={card}>
            <h2 className="font-semibold">Security</h2>
            <div className="divide-y divide-divider">
              <Toggle label="Two-step sign-in" hint="A code from email or an authenticator app when you sign in." on={twoFa} onChange={(v) => { setTwoFa(v); toast(v ? "Two-step sign-in is on" : "Two-step sign-in is off"); }} />
              <Toggle label="Email me about new devices" on={newDevice} onChange={setNewDevice} />
            </div>
          </section>
          <section className={cn(card, "lg:col-span-2")}>
            <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-semibold">Signed-in devices</h2><Button size="sm" variant="secondary" onClick={() => toast.success("Signed out of all other devices")}><LogOut className="size-4" />Sign out of all devices</Button></div>
            <ul className="divide-y divide-divider">{DEVICES.map((d) => <li key={d.id} className="flex items-center gap-3 py-3 text-sm"><d.icon className="size-5 text-muted-foreground" /><span className="flex-1"><span className="block font-medium">{d.name}{d.current && <Badge variant="status-positive" className="ml-2">This device</Badge>}</span><span className="text-muted-foreground">{d.where} · last active {d.last}</span></span></li>)}</ul>
          </section>
        </div>
      )}

      {tab === "visibility" && (
        <div className="space-y-6">
          <section className={card}>
            <div className="divide-y divide-divider">
              <Toggle label="Open to opportunities" hint="When off, companies can't find you in search. Your open applications continue." on={vis.open} onChange={(v) => setVis({ ...vis, open: v })} />
              <Toggle label="Public profile link" hint="Anyone with your link can see the profile companies see." on={vis.publicLink} onChange={(v) => setVis({ ...vis, publicLink: v })} />
            </div>
          </section>
          <HidePicker title="Hide my profile from" hint="These companies won't find you in search and can't invite you. They're never told." sectors={vis.hideSectors} companies={vis.hideCompanies} onSectors={(v) => setVis({ ...vis, hideSectors: v })} onCompanies={(v) => setVis({ ...vis, hideCompanies: v })} />
          <HidePicker title="Don't show me opportunities from" hint="Their roles won't appear in your matches. They can still find you unless you hide your profile above." sectors={vis.skipSectors} companies={vis.skipCompanies} onSectors={(v) => setVis({ ...vis, skipSectors: v })} onCompanies={(v) => setVis({ ...vis, skipCompanies: v })} />
          <p className="text-sm text-muted-foreground">Applying to a company you hid shows your profile to that company for that role only. Hiding never affects applications or interviews already open.</p>
          <Button onClick={() => { try { localStorage.setItem("matchline-student-visibility", JSON.stringify(vis)); } catch { /* storage blocked */ } toast.success("Visibility saved"); }}>Save visibility</Button>
        </div>
      )}

      {tab === "notifications" && (
        <section className={card}>
          <div className="grid grid-cols-[minmax(0,1fr)_4rem_4rem] items-center gap-2 border-b border-divider pb-2 text-xs text-muted-foreground"><span>Notification</span><span className="text-center">In app</span><span className="text-center">Email</span></div>
          {NOTIFS.map((n) => (
            <div key={n.key} className="grid grid-cols-[minmax(0,1fr)_4rem_4rem] items-center gap-2 border-b border-divider py-3 text-sm last:border-0">
              <span>{n.label}{n.essential && <span className="ml-2 text-xs text-muted-foreground">Always on</span>}</span>
              {(["app", "email"] as const).map((ch) => <span key={ch} className="flex justify-center"><input type="checkbox" checked={notifs[n.key][ch]} disabled={n.essential} onChange={(e) => setNotifs({ ...notifs, [n.key]: { ...notifs[n.key], [ch]: e.target.checked } })} aria-label={`${n.label}, ${ch === "app" ? "in app" : "email"}`} className="size-4 accent-[var(--signal)]" /></span>)}
            </div>
          ))}
          <p className="mt-3 text-xs text-muted-foreground">Interviews, offers and decisions from the Matchline team can't be turned off. Interview reminders come 1 day and 1 hour before.</p>
        </section>
      )}

      {tab === "verification" && (
        <section className={cn(card, "space-y-4")}>
          <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Verified student badge</h2>{upload === "passed" && <Badge variant="status-progress"><BadgeCheck className="size-3.5" />Verified until 15 Jun 2026</Badge>}</div>
          <p className="text-sm text-muted-foreground">Upload a document from this semester: an enrollment certificate, your semester schedule or your student ID card. It's checked automatically: your name, the university, the semester and your student number. Some roles are open only to verified students.</p>
          {upload === "passed" ? (
            <div className="space-y-2 text-sm"><p className="flex items-center gap-2 text-status-positive"><CheckCircle2 className="size-4" />Checked and verified. The badge ends with the semester; upload next semester's document to keep it.</p>
              <Button variant="secondary" onClick={() => { setUpload("idle"); setTries(0); }}>Upload a newer document</Button></div>
          ) : apiEnabled ? (
            <VerifyApi onVerified={(until) => { setProfile({ verified: true, verifiedUntil: until.slice(0, 10) }); setUpload("passed"); toast.success("You're a verified student."); }} />
          ) : (
            <div className="space-y-3">
              {upload === "unclear" && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><XCircle className="mt-0.5 size-4 shrink-0" />We couldn't read the semester date. Upload a clearer copy or another document. After two unclear tries, a person checks it.</p>}
              <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-input p-8 text-center hover:border-signal">
                <FileUp className="size-6 text-muted-foreground" /><span className="font-medium">{upload === "checking" ? "Checking…" : "Choose a PDF or photo"}</span><span className="text-xs text-muted-foreground">PDF, JPG or PNG, up to 10 MB</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" disabled={upload === "checking"} onChange={(e) => e.target.files?.length && runCheck()} />
              </label>
            </div>
          )}
        </section>
      )}

      {tab === "requests" && (
        <section className={cn(card, "space-y-4")}>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { setForm({ status: "Active", reason: "", text: "", name: "" }); setDialog("status"); }}>Request a status change</Button>
            <Button variant="secondary" disabled={!p.verified} onClick={() => { setForm({ ...form, name: p.name, text: "" }); setDialog("name"); }}>Fix my name</Button>
          </div>
          {!p.verified && <p className="text-xs text-muted-foreground">Name fixes are only needed after verification; before that you can edit your name in Edit profile.</p>}
          <ul className="divide-y divide-divider">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <span className="min-w-0 flex-1"><span className="block font-medium">{r.currentStatus} → {r.requestedStatus}</span><span className="text-muted-foreground">{new Date(r.submittedAt).toLocaleDateString("en-GB")}{r.decisionMessage && ` · ${r.decisionMessage}`}</span></span>
                <Badge variant={r.requestStatus === "Approved" ? "status-positive" : r.requestStatus === "Rejected" ? "status-negative" : "status-waiting"}>{r.requestStatus === "Pending Review" ? "Waiting" : r.requestStatus}</Badge>
              </li>
            ))}
            {requests.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">No requests yet.</li>}
          </ul>
        </section>
      )}

      {tab === "data" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className={cn(card, "space-y-3")}><h2 className="font-semibold">Download my data</h2><p className="text-sm text-muted-foreground">Your profile, skills history, applications and feedback as a file.</p>
            <Button variant="secondary" onClick={() => toast.success("We'll email you a link to your file within a day.")}><Download className="size-4" />Request my data</Button></section>
          <section className={cn(card, "space-y-3")}><h2 className="font-semibold">Pause my account</h2><p className="text-sm text-muted-foreground">You disappear from every company until you come back.</p>
            {blocked && <p className="flex items-start gap-2 text-sm text-status-waiting"><Clock className="mt-0.5 size-4 shrink-0" />{withLimits("Not available with an interview in the next {student.no_pause_before_interview_days} days. Finish or cancel it first.")}</p>}
            <Button variant="secondary" disabled={blocked} onClick={() => setDialog("pause")}><Pause className="size-4" />Pause account</Button></section>
          <section className={cn(card, "space-y-3")}><h2 className="font-semibold text-danger">Delete my account</h2><p className="text-sm text-muted-foreground">An admin confirms it; you have {undoDays} days to change your mind.</p>
            {blocked && <p className="flex items-start gap-2 text-sm text-status-waiting"><Clock className="mt-0.5 size-4 shrink-0" />{withLimits("Not available with an interview in the next {student.no_pause_before_interview_days} days or while in training.")}</p>}
            <Button variant="danger" disabled={blocked} onClick={() => { setForm({ ...form, text: "" }); setDialog("delete"); }}>Request deletion</Button></section>
        </div>
      )}

      <CenterDialog open={dialog === "status"} onOpenChange={(o) => !o && setDialog("")} title="Request a status change" width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setDialog("")}>Cancel</Button><Button disabled={form.text.trim().length < 20 || !form.reason} onClick={() => {
          addRequest({ id: `req-${Date.now()}`, studentId: "s1", studentName: p.name, requestType: "Correct My Status", currentStatus: "Active / Available", requestedStatus: form.status, relatedCompany: "Stellar Cloud", relatedOpportunity: "Frontend Intern", reason: form.reason, explanation: form.text.trim(), requestStatus: "Pending Review", submittedAt: new Date().toISOString() });
          setDialog(""); toast.success("Sent. The admin and the company will see it."); }}>Send request</Button></>}>
        <div className="space-y-3">
          <label className="block"><span className="mb-1 block font-medium">New status</span><select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={input}>{["In training", "Matched", "Active"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="block"><span className="mb-1 block font-medium">Reason</span><select value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={input}><option value="">Choose</option>{["My training started", "My training ended", "The company cancelled", "My status is wrong"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="block"><span className="mb-1 block font-medium">Explain</span><textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} rows={3} placeholder="At least 20 characters" className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" /></label>
          <p className="text-xs text-muted-foreground">The linked company is asked to confirm. If it doesn't reply in 3 days, the admin decides.</p>
        </div>
      </CenterDialog>
      <CenterDialog open={dialog === "name"} onOpenChange={(o) => !o && setDialog("")} title="Fix my name"
        footer={<><Button variant="quiet" onClick={() => setDialog("")}>Cancel</Button><Button disabled={!form.name.trim() || form.name === p.name || form.text.trim().length < 10} onClick={() => { submitNameFix("s1", p.name, form.name.trim(), form.text.trim()); setDialog(""); toast.success("Sent to the admin"); }}>Send</Button></>}>
        <div className="space-y-3"><p className="text-muted-foreground">Your name is locked because it was checked against your document.</p>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label="Correct name" className={input} />
          <textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} rows={2} placeholder="What's wrong with the current name?" aria-label="Reason" className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" /></div>
      </CenterDialog>
      <CenterDialog open={dialog === "pause"} onOpenChange={(o) => !o && setDialog("")} title="Pause your account?"
        footer={<><Button variant="quiet" onClick={() => setDialog("")}>Cancel</Button><Button onClick={() => { setDialog(""); toast.success("Paused. Sign in and choose Resume to come back."); }}>Pause</Button></>}>
        <p>Companies won't find you and your matches stop. Open applications are withdrawn with the reason "Paused account".</p>
      </CenterDialog>
      <CenterDialog open={dialog === "delete"} onOpenChange={(o) => !o && setDialog("")} title="Request account deletion"
        footer={<><Button variant="quiet" onClick={() => setDialog("")}>Cancel</Button><Button variant="danger" disabled={form.text.trim().length < 5} onClick={() => { submitDeleteRequest("s1", "Student", p.name, form.text.trim()); setDialog(""); toast.success("Request sent. The admin will confirm it."); navigate("/student/settings?tab=data"); }}>Send request</Button></>}>
        <div className="space-y-3"><p>{withLimits("After the admin confirms, your account and data are deleted in {account.deletion_undo_days} days. Until then you can cancel. You can't make a new account with the same phone for {account.resignup_block_months} months.")}</p>
          <textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} rows={2} placeholder="Why are you leaving?" aria-label="Why are you leaving" className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" /></div>
      </CenterDialog>
    </div>
  );
}
