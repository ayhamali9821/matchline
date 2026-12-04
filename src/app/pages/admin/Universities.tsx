import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AlertTriangle, ArrowLeft, CheckCircle2, Plus, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageTabs, ToolbarBox } from "../../components/ui/PageToolbar";
import { KpiCard } from "../../components/ui/KpiCard";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { CenterDialog } from "../../components/ui/SidePanel";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { AdminTable, Facts, PanelSection, Timeline, fmtDate, fmtDateTime, useCan, useParam } from "../../components/admin/AdminKit";
import { logAdminAction, useAdmin } from "../../data/admin";
import { emailMatchesUniversity, setTaxonomy, useTaxonomy, type University } from "../../data/taxonomy";
import { pushTaxonomy } from "../../api/platformData";

// Universities (admin): the list with each university's email domains and students, and a full
// page per university. Its email domains decide who can sign up as its student. No university
// accounts: universities never sign in.

const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const field = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/25";
const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft";
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "university";

function saveUniversity(u: University, isNew: boolean, what: string) {
  pushTaxonomy("universities", u);
  setTaxonomy((s) => ({ ...s, universities: isNew ? [...s.universities, u] : s.universities.map((x) => (x.id === u.id ? u : x)) }));
  logAdminAction(isNew ? "Added university" : `Edited university: ${what}`, u.name, undefined, "Universities", `/admin/universities/${u.id}`);
}

function useUniStats(u?: University) {
  const a = useAdmin();
  const students = u ? a.students.filter((s) => s.university === u.name) : [];
  const ids = new Set(students.map((s) => s.id));
  const trainings = a.trainings.filter((t) => ids.has(t.studentId));
  return { students, trainings, inTraining: students.filter((s) => s.status === "In training").length, applied: students.filter((s) => s.applications > 0).length };
}

export function AdminUniversityList() {
  const a = useAdmin(), t = useTaxonomy();
  const navigate = useNavigate();
  const { can } = useCan();
  const [search, setSearch] = useState(""), [chips, setChips] = useState<("nodomain" | "hidden")[]>([]);
  const [adding, setAdding] = useState<{ name: string; domain: string } | null>(null);
  const q = search.trim().toLowerCase();
  const rows = t.universities.map((u) => {
    const s = a.students.filter((x) => x.university === u.name);
    return { ...u, students: s.length, training: s.filter((x) => x.status === "In training").length };
  }).filter((u) => (!q || [u.name, u.nameAr, ...(u.aliases ?? []), ...(u.emailDomains ?? [])].some((x) => x.toLowerCase().includes(q)))
    && (!chips.includes("nodomain") || !u.emailDomains?.length) && (!chips.includes("hidden") || u.hidden))
    .sort((x, y) => y.students - x.students || x.name.localeCompare(y.name));
  const noDomain = t.universities.filter((u) => !u.hidden && !u.emailDomains?.length).length;
  const domainTaken = (d: string) => t.universities.find((u) => u.emailDomains?.includes(d));
  const add = () => {
    if (!adding) return;
    const d = adding.domain.trim().toLowerCase().replace(/^.*@/, "");
    let id = slug(adding.name); while (t.universities.some((u) => u.id === id)) id = `${slug(adding.name).slice(0, 34)}-${Math.random().toString(36).slice(2, 6)}`;
    saveUniversity({ id, name: adding.name.trim(), nameAr: "", documents: [], semester: { name: "", start: "", end: "" }, studentNumber: "", emailDomains: d ? [d] : [] }, true, "");
    toast.success("University added"); setAdding(null); navigate(`/admin/universities/${id}?tab=settings`);
  };
  const addDomain = adding?.domain.trim().toLowerCase().replace(/^.*@/, "") ?? "";

  return (
    <div className="space-y-5">
      {noDomain > 0 && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{noDomain} {noDomain === 1 ? "university has" : "universities have"} no email domain, so {noDomain === 1 ? "its" : "their"} students can't sign up yet. <button type="button" className="underline" onClick={() => setChips(["nodomain"])}>Show them</button></p>}
      <ToolbarBox search={search} onSearch={setSearch} placeholder="Search name, alias or domain" inlineChips
        chips={[{ key: "nodomain" as const, label: "No email domain" }, { key: "hidden" as const, label: "Hidden" }]} active={chips} onToggle={(k) => setChips(chips.includes(k) ? chips.filter((x) => x !== k) : [...chips, k])}>
        {can("settings") && <Button size="sm" onClick={() => setAdding({ name: "", domain: "" })}><Plus className="size-4" />Add university</Button>}
      </ToolbarBox>
      <AdminTable label="Universities" rows={rows} empty="No universities match." onOpen={(r) => navigate(`/admin/universities/${r.id}`)} columns={[
        { key: "n", label: "University", render: (r) => <span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground" dir="rtl">{r.nameAr}</span></span> },
        { key: "d", label: "Email domains", render: (r) => r.emailDomains?.length ? <span className="text-muted-foreground">{r.emailDomains.map((d) => `@${d}`).join(", ")}</span> : <Badge variant="status-waiting"><AlertTriangle className="size-3.5" />None</Badge> },
        { key: "st", label: "Status", render: (r) => <Badge variant={r.hidden ? "status-neutral" : "status-positive"}>{r.hidden ? "Hidden" : "Open for sign-up"}</Badge> },
        { key: "s", label: "Students", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.students}</span> },
        { key: "t", label: "In training", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.training}</span> },
      ]} />
      <CenterDialog open={!!adding} onOpenChange={(o) => !o && setAdding(null)} title="Add university" width="max-w-md"
        footer={<><Button variant="quiet" onClick={() => setAdding(null)}>Cancel</Button><Button disabled={!adding?.name.trim() || !DOMAIN.test(addDomain) || !!domainTaken(addDomain)} onClick={add}>Add</Button></>}>
        {adding && <div className="space-y-3 text-sm">
          <label className="block"><span className="mb-1 block font-medium">Name (English)</span><input value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} className={field} /></label>
          <label className="block"><span className="mb-1 block font-medium">Student email domain</span><input value={adding.domain} onChange={(e) => setAdding({ ...adding, domain: e.target.value })} placeholder="ju.edu.jo" className={field} />
            <span className="mt-1 block text-xs text-muted-foreground">Students sign up with an email ending in this. You can add more after.</span></label>
          {addDomain && domainTaken(addDomain) && <p className="text-danger">@{addDomain} already belongs to {domainTaken(addDomain)!.name}.</p>}
        </div>}
      </CenterDialog>
    </div>
  );
}

type Tab = "overview" | "students" | "companies" | "settings" | "activity";

export function AdminUniversityPage() {
  const { id = "" } = useParams();
  const a = useAdmin(), t = useTaxonomy();
  const navigate = useNavigate();
  const u = t.universities.find((x) => x.id === id);
  const st = useUniStats(u);
  const [tab, setTab] = useParam("tab", "overview");
  if (!u) return <div className="space-y-4"><p>University not found.</p><Link to="/admin/universities" className="underline">Back to universities</Link></div>;

  const completed = st.trainings.filter((x) => x.completion === "Completed").length;
  const byCompany = Object.values(st.trainings.reduce<Record<string, { id: string; name: string; trainings: number; completed: number; perf: number[] }>>((m, x) => {
    const c = a.companyUsers.find((y) => y.id === x.companyId);
    const r = (m[x.companyId] ??= { id: x.companyId, name: c?.name ?? "Company", trainings: 0, completed: 0, perf: [] });
    r.trainings++; if (x.completion === "Completed") r.completed++; r.perf.push(x.performance); return m;
  }, {})).sort((x, y) => y.trainings - x.trainings);
  const byType = (["University student", "Recent graduate", "Course learner", "Career switcher"] as const).map((k) => [k, st.students.filter((s) => (s.userType ?? "University student") === k).length] as const).filter(([, n]) => n);
  const funnel = [["On Matchline", st.students.length], ["Applied", st.applied], ["Trained", new Set(st.trainings.map((x) => x.studentId)).size + st.inTraining], ["Completed a training", completed]] as const;
  const logs = a.logs.filter((l) => l.target === u.name);

  return (
    <div className="space-y-6">
      <Link to="/admin/universities" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Universities</Link>
      <header className={`flex flex-wrap items-center gap-4 ${card}`}>
        <InitialsAvatar name={u.name} kind="company" className="size-14" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">{u.name}</h2>
          <p className="text-sm text-muted-foreground"><span dir="rtl">{u.nameAr}</span>{u.city && ` · ${u.city}`}{u.website && <> · <a href={u.website.startsWith("http") ? u.website : `https://${u.website}`} target="_blank" rel="noreferrer" className="underline">{u.website.replace(/^https?:\/\//, "")}</a></>}</p>
          <div className="mt-2 flex flex-wrap gap-2"><Badge variant={u.hidden ? "status-neutral" : "status-positive"}>{u.hidden ? "Hidden" : "Open for sign-up"}</Badge>
            {u.emailDomains?.length ? u.emailDomains.map((d) => <Badge key={d} variant="status-neutral">@{d}</Badge>) : <Badge variant="status-waiting"><AlertTriangle className="size-3.5" />No email domain</Badge>}</div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Students" value={st.students.length} onClick={() => setTab("students")} />
        <KpiCard label="In training now" value={st.inTraining} onClick={() => setTab("students")} />
        <KpiCard label="Trainings completed" value={completed} hint={st.trainings.length ? `${Math.round((completed / st.trainings.length) * 100)}% of finished trainings` : undefined} onClick={() => setTab("companies")} />
        <KpiCard label="Companies that trained them" value={byCompany.length} onClick={() => setTab("companies")} />
      </div>

      <PageTabs label="University sections" value={tab as Tab} onChange={setTab}
        tabs={[{ id: "overview", label: "Overview" }, { id: "students", label: "Students", count: st.students.length }, { id: "companies", label: "Companies", count: byCompany.length }, { id: "settings", label: "Settings" }, { id: "activity", label: "Activity" }]} />

      {tab === "overview" && <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}><PanelSection title="From sign-up to training">
          <ul className="space-y-3">{funnel.map(([l, n]) => <li key={l} className="text-sm"><span className="flex justify-between"><span>{l}</span><span className="tabular-nums font-medium">{n}</span></span>
            <span className="mt-1 block h-2 rounded-md bg-muted"><span className="block h-full rounded-md bg-signal" style={{ width: `${funnel[0][1] ? (n / funnel[0][1]) * 100 : 0}%` }} /></span></li>)}</ul>
        </PanelSection></section>
        <section className={card}><PanelSection title="Who they are">
          {byType.length ? <Facts items={byType.map(([k, n]) => [k, n])} /> : <p className="text-sm text-muted-foreground">No students yet.</p>}
        </PanelSection></section>
        <section className={`${card} lg:col-span-2`}><PanelSection title="Top companies">
          {byCompany.length ? <ul className="divide-y divide-divider">{byCompany.slice(0, 5).map((c) => <li key={c.id} className="flex items-center justify-between py-2 text-sm"><Link to={`/admin/companies/${c.id}`} className="font-medium underline-offset-2 hover:underline">{c.name}</Link><span className="text-muted-foreground">{c.trainings} training{c.trainings === 1 ? "" : "s"}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">No trainings yet.</p>}
        </PanelSection></section>
      </div>}

      {tab === "students" && <AdminTable label="Students" rows={st.students} empty="No students from this university yet." onOpen={(r) => navigate(`/admin/students?u=${r.id}`)} columns={[
        { key: "n", label: "Name", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.email}</span></span></span> },
        { key: "y", label: "Type · graduation", render: (r) => <span className="text-muted-foreground">{r.userType ?? "University student"} · {r.gradYear}</span> },
        { key: "s", label: "Status", render: (r) => <Badge variant={r.status === "Suspended" ? "status-negative" : r.status === "In training" ? "status-progress" : "status-positive"}>{r.status}</Badge> },
        { key: "a", label: "Applications", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.applications}</span> },
        { key: "j", label: "Joined", render: (r) => <span className="text-muted-foreground">{fmtDate(r.joinedAt)}</span> },
      ]} />}

      {tab === "companies" && <AdminTable label="Companies" rows={byCompany} empty="No company has trained a student from this university yet." onOpen={(r) => navigate(`/admin/companies/${r.id}`)} columns={[
        { key: "n", label: "Company", render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: "t", label: "Trainings", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.trainings}</span> },
        { key: "c", label: "Completed", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.completed}</span> },
        { key: "p", label: "Average performance", className: "md:text-right", render: (r) => <span className="tabular-nums">{(r.perf.reduce((x, y) => x + y, 0) / r.perf.length).toFixed(1)} / 5</span> },
      ]} />}

      {tab === "settings" && <UniversitySettings key={u.id} u={u} />}

      {tab === "activity" && <section className={card}>{logs.length ? <Timeline items={logs.map((l) => ({ at: fmtDateTime(l.at), text: `${l.actor}: ${l.action}${l.reason ? ` (${l.reason})` : ""}` }))} /> : <p className="text-sm text-muted-foreground">No changes logged yet.</p>}</section>}
    </div>
  );
}

function ChipsInput({ values, onChange, placeholder, prefix = "", validate }: { values: string[]; onChange: (v: string[]) => void; placeholder: string; prefix?: string; validate?: (v: string) => string | undefined }) {
  const [v, setV] = useState("");
  const clean = v.trim().toLowerCase().replace(/^.*@/, "");
  const err = clean ? validate?.(prefix ? clean : v.trim()) : undefined;
  const add = () => { const x = prefix ? clean : v.trim(); if (!x || err || values.includes(x)) return; onChange([...values, x]); setV(""); };
  return <div className="space-y-2">
    {values.length > 0 && <div className="flex flex-wrap gap-2">{values.map((x) => <span key={x} className="inline-flex items-center gap-1 rounded-md bg-muted py-1 pl-3 pr-1 text-sm">{prefix}{x}<button type="button" aria-label={`Remove ${x}`} onClick={() => onChange(values.filter((y) => y !== x))} className="grid size-6 place-items-center rounded hover:bg-quiet-hover"><X className="size-3.5" /></button></span>)}</div>}
    <div className="flex gap-2"><input value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder={placeholder} className={field} /><Button variant="secondary" disabled={!v.trim() || !!err} onClick={add}>Add</Button></div>
    {err && <p className="text-sm text-danger">{err}</p>}
  </div>;
}

function UniversitySettings({ u }: { u: University }) {
  const t = useTaxonomy();
  const { can } = useCan();
  const [d, setD] = useState({ name: u.name, nameAr: u.nameAr, city: u.city ?? "", website: u.website ?? "", aliases: u.aliases ?? [], emailDomains: u.emailDomains ?? [], hidden: !!u.hidden });
  const [test, setTest] = useState("");
  const [confirmHide, setConfirmHide] = useState(false);
  const owner = (dom: string) => t.universities.find((x) => x.id !== u.id && x.emailDomains?.some((y) => y === dom || dom.endsWith(`.${y}`) || y.endsWith(`.${dom}`)));
  const changed = JSON.stringify(d) !== JSON.stringify({ name: u.name, nameAr: u.nameAr, city: u.city ?? "", website: u.website ?? "", aliases: u.aliases ?? [], emailDomains: u.emailDomains ?? [], hidden: !!u.hidden });
  const save = () => {
    const what = [d.name !== u.name && "name", d.nameAr !== u.nameAr && "Arabic name", JSON.stringify(d.emailDomains) !== JSON.stringify(u.emailDomains ?? []) && "email domains", JSON.stringify(d.aliases) !== JSON.stringify(u.aliases ?? []) && "aliases", (d.city !== (u.city ?? "") || d.website !== (u.website ?? "")) && "details", d.hidden !== !!u.hidden && (d.hidden ? "hidden" : "shown")].filter(Boolean).join(", ");
    saveUniversity({ ...u, ...d, name: d.name.trim(), nameAr: d.nameAr.trim(), city: d.city.trim(), website: d.website.trim() }, false, what);
    toast.success("Saved");
  };
  const testOk = test.includes("@") ? emailMatchesUniversity(test, { ...u, emailDomains: d.emailDomains }) : null;
  const ro = !can("settings");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={`${card} space-y-3`}>
        <h3 className="font-semibold">Details</h3>
        <label className="block text-sm"><span className="mb-1 block font-medium">Name (English)</span><input disabled={ro} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} className={field} /></label>
        <label className="block text-sm"><span className="mb-1 block font-medium">Name (Arabic)</span><input disabled={ro} dir="rtl" value={d.nameAr} onChange={(e) => setD({ ...d, nameAr: e.target.value })} className={field} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm"><span className="mb-1 block font-medium">City</span><input disabled={ro} value={d.city} onChange={(e) => setD({ ...d, city: e.target.value })} className={field} /></label>
          <label className="block text-sm"><span className="mb-1 block font-medium">Website</span><input disabled={ro} value={d.website} onChange={(e) => setD({ ...d, website: e.target.value })} placeholder="https://…" className={field} /></label>
        </div>
        <div className="text-sm"><span className="mb-1 block font-medium">Other names <span className="font-normal text-muted-foreground">(for search, e.g. "UJ")</span></span>
          <ChipsInput values={d.aliases} onChange={(aliases) => setD({ ...d, aliases })} placeholder="Add a name" /></div>
      </section>
      <section className={`${card} space-y-3`}>
        <h3 className="font-semibold">Student email domains</h3>
        <p className="text-sm text-muted-foreground">A student who picks this university must sign up with an email on one of these. Subdomains count too (std.ju.edu.jo matches ju.edu.jo).</p>
        <ChipsInput values={d.emailDomains} prefix="@" onChange={(emailDomains) => setD({ ...d, emailDomains })} placeholder="Add another, e.g. std.university.edu.jo"
          validate={(x) => !DOMAIN.test(x) ? "That domain doesn't look right." : owner(x) ? `@${x} already belongs to ${owner(x)!.name}.` : undefined} />
        {!d.emailDomains.length && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />Without a domain, students can't sign up as this university's students.</p>}
        <div className="space-y-1.5 border-t border-divider pt-3 text-sm"><span className="block font-medium">Test an email</span>
          <input value={test} onChange={(e) => setTest(e.target.value)} placeholder="name@std.ju.edu.jo" className={field} />
          {testOk !== null && (testOk ? <p className="flex items-center gap-1.5 text-status-positive"><CheckCircle2 className="size-4" />This email can sign up as a {d.name} student.</p> : <p className="flex items-center gap-1.5 text-danger"><XCircle className="size-4" />This email would be refused.</p>)}
        </div>
      </section>
      <section className={`${card} space-y-3 lg:col-span-2`}>
        <h3 className="font-semibold">Sign-up</h3>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" disabled={ro} checked={!d.hidden} onChange={(e) => (e.target.checked ? setD({ ...d, hidden: false }) : setConfirmHide(true))} className="mt-0.5 size-4 accent-[var(--signal)]" />
          <span><span className="block font-medium">Open for sign-up</span><span className="text-muted-foreground">When off, new students can't pick it. Students already here keep it on their profile.</span></span></label>
      </section>
      {!ro && <div className="flex gap-2 lg:col-span-2"><Button disabled={!changed || !d.name.trim()} onClick={save}>Save changes</Button>{changed && <Button variant="quiet" onClick={() => setD({ name: u.name, nameAr: u.nameAr, city: u.city ?? "", website: u.website ?? "", aliases: u.aliases ?? [], emailDomains: u.emailDomains ?? [], hidden: !!u.hidden })}>Discard</Button>}</div>}
      <CenterDialog open={confirmHide} onOpenChange={setConfirmHide} title={`Hide ${u.name}?`} width="max-w-md"
        footer={<><Button variant="quiet" onClick={() => setConfirmHide(false)}>Cancel</Button><Button variant="danger" onClick={() => { setD({ ...d, hidden: true }); setConfirmHide(false); }}>Hide</Button></>}>
        <p className="text-sm">New students won't be able to choose it at sign-up. Nothing changes for its current students. Save to apply.</p>
      </CenterDialog>
    </div>
  );
}
