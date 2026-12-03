import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Download, KeyRound } from "lucide-react";
import { PageTabs, ToolbarBox, FilterSelect, ResultsLine } from "../../components/ui/PageToolbar";
import { SidePanel } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { AdminTable, DecisionDialog, Facts, PanelSection, Timeline, Waiting, fmtDate, fmtDateTime, toggleIn, useCan, useParam } from "../../components/admin/AdminKit";
import { addNote, decideAccount, reactivateUser, resetPassword, suspendUser, useAdmin, type StudentUser, type CompanyUser } from "../../data/admin";
import { downloadCsv } from "../../utils/csv";
import { MOCK_TODAY } from "../../data/opportunityDetails";
const weekAgo = (() => { const d = new Date(MOCK_TODAY + "T12:00"); d.setDate(d.getDate() - 6); return d.toISOString().slice(0, 10); })();

// Users (plan section 3): Students, Companies, Admins, Account requests.
// U2 open cases, U3 roles (Moderators do not see Suspend), U4 internal notes, U5 timed suspension.

type Tab = "students" | "companies" | "admins" | "requests";
type ChipKey = "Active" | "In training" | "Suspended" | "New";
const statusVariant = (s: string) => s === "Suspended" ? "status-negative" : s === "In training" ? "status-positive" : "status-neutral";

export function AdminUsers() {
  const a = useAdmin();
  const navigate = useNavigate();
  const { can } = useCan();
  const [tab, setTab] = useParam("tab", "students");
  const [sel, setSel] = useParam("u");
  const [reqSel, setReqSel] = useParam("r");
  const [chipParam] = useParam("chip");
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<ChipKey[]>(chipParam ? [chipParam as ChipKey] : []);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [uni, setUni] = useState("any"), [year, setYear] = useState("any"), [utype, setUtype] = useState("any"), [verif, setVerif] = useState("any"), [city, setCity] = useState("any"), [industry, setIndustry] = useState("any");
  const [dialog, setDialog] = useState<"suspend" | "reactivate" | "account" | null>(null);
  const [length, setLength] = useState<"7 days" | "30 days" | "Permanent">("7 days");
  const [note, setNote] = useState("");

  const q = search.trim().toLowerCase();
  const isNew = (j: string) => j >= weekAgo;
  const chipOk = (status: string, joined: string) => chips.length === 0 || chips.some((c) => c === "New" ? isNew(joined) : c === status);
  const students = a.students.filter((s) => (!q || s.name.toLowerCase().includes(q) || s.email.includes(q)) && chipOk(s.status, s.joinedAt) && (uni === "any" || s.university === uni) && (year === "any" || String(s.gradYear) === year) && (utype === "any" || s.userType === utype) && (verif === "any" || s.verification === verif));
  const companies = a.companyUsers.filter((c) => (!q || c.name.toLowerCase().includes(q) || c.email.includes(q)) && chipOk(c.status, c.joinedAt) && (city === "any" || c.city === city) && (industry === "any" || c.industry === industry));
  const admins = a.admins.filter((x) => !q || x.name.toLowerCase().includes(q) || x.email.includes(q));
  const requests = a.accountRequests;

  if (sel && a.companyUsers.some((c) => c.id === sel)) return <Navigate to={`/admin/companies/${sel}`} replace />;
  const student = a.students.find((s) => s.id === sel);
  const company = a.companyUsers.find((c) => c.id === sel);
  const person: StudentUser | CompanyUser | undefined = student ?? company;
  const kind = student ? "Student" : "Company";
  const req = a.accountRequests.find((r) => r.id === reqSel);

  // U2: open cases for this user, across the admin pages
  const cases = person ? [
    ...a.companies.filter((c) => c.name === person.name && c.status !== "Approved").map((c) => ({ label: `Verification · ${c.status}`, to: `/admin/verification?tab=${encodeURIComponent(c.status)}&c=${c.id}` })),
    ...a.statusRequests.filter((r) => r.studentId === person.id && r.status === "Pending").map((r) => ({ label: `Status request · ${r.current} → ${r.requested}`, to: `/admin/requests?r=${r.id}` })),
    ...a.unlocks.filter((u) => u.studentId === person.id && u.status === "Pending").map((u) => ({ label: `Skill unlock · ${u.skill}`, to: `/admin/requests?tab=unlocks&r=${u.id}` })),
    ...a.reports.filter((r) => r.status === "Open" && (r.againstId === person.id || r.fromId === person.id)).map((r) => ({ label: `Report · ${r.sub}`, to: `/admin/reports?tab=${encodeURIComponent(r.kind)}&r=${r.id}` })),
    ...a.flags.filter((f) => f.status === "Open" && f.subjectId === person.id).map((f) => ({ label: `Credibility · ${f.signal}`, to: `/admin/credibility?f=${f.id}` })),
    ...a.feedback.filter((f) => (f.status === "Flagged" || f.status === "Pending") && (f.authorId === person.id || f.subjectId === person.id)).map((f) => ({ label: `Feedback · ${f.author} → ${f.subject}`, to: `/admin/feedback-moderation?f=${f.id}` })),
  ] : [];
  const notes = person ? a.notes.filter((n) => n.userId === person.id) : [];

  const exportCsv = () => tab === "companies"
    ? downloadCsv(`companies-${MOCK_TODAY}.csv`, ["Name", "Email", "City", "Industry", "Status", "Open roles", "Rating", "Verified"], companies.map((c) => [c.name, c.email, c.city, c.industry, c.status, c.openRoles, c.rating, c.verifiedAt]))
    : downloadCsv(`students-${MOCK_TODAY}.csv`, ["Name", "Email", "University", "Graduation", "Status", "Profile strength", "Applications", "Last sign-in"], students.map((s) => [s.name, s.email, s.university, s.gradYear, s.status, s.strength, s.applications, s.lastSignIn]));
  const uniq = (xs: string[]) => [...new Set(xs)].sort().map((x) => [x, x] as [string, string]);
  const toolbarChips = tab === "admins" || tab === "requests" ? undefined : ([
    { key: "Active", label: "Active" }, ...(tab === "students" ? [{ key: "In training", label: "In training" }] : []), { key: "Suspended", label: "Suspended" }, { key: "New", label: "New this week" },
  ] as { key: ChipKey; label: string }[]);

  return (
    <div className="space-y-5">
      <PageTabs label="User groups" value={tab as Tab} onChange={(t) => { setTab(t); setChips([]); }}
        tabs={[{ id: "students", label: "Students", count: a.students.length }, { id: "companies", label: "Companies", count: a.companyUsers.length }, { id: "admins", label: "Admins", count: a.admins.length }, { id: "requests", label: "Account requests", count: requests.filter((r) => r.status === "Pending").length }]} />
      {tab !== "requests" && (
        <ToolbarBox search={search} onSearch={setSearch} placeholder="Search name or email" chips={toolbarChips} active={chips} onToggle={(k) => setChips(toggleIn(chips, k))}
          filtersOpen={filtersOpen} onFiltersOpen={setFiltersOpen} filterCount={[uni, year, utype, verif, city, industry].filter((x) => x !== "any").length}
          panel={tab === "students" ? <>
            <FilterSelect label="University" value={uni} onChange={setUni} options={[["any", "Any"], ...uniq(a.students.map((s) => s.university))]} />
            <FilterSelect label="Graduation" value={year} onChange={setYear} options={[["any", "Any"], ...uniq(a.students.map((s) => String(s.gradYear)))]} />
            <FilterSelect label="Type" value={utype} onChange={setUtype} options={[["any", "Any"], ["University student", "University student"], ["Recent graduate", "Recent graduate"], ["Course learner", "Course or bootcamp"], ["Career switcher", "Career switcher"]]} />
            <FilterSelect label="Verification" value={verif} onChange={setVerif} options={[["any", "Any"], ["Verified student", "Verified student"], ["Verified graduate", "Verified graduate"], ["Not verified", "Not verified"]]} />
          </> : tab === "companies" ? <>
            <FilterSelect label="City" value={city} onChange={setCity} options={[["any", "Any"], ...uniq(a.companyUsers.map((c) => c.city))]} />
            <FilterSelect label="Industry" value={industry} onChange={setIndustry} options={[["any", "Any"], ...uniq(a.companyUsers.map((c) => c.industry))]} />
          </> : undefined}>
          {tab !== "admins" && <button type="button" onClick={exportCsv} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export CSV</button>}
        </ToolbarBox>
      )}

      {tab === "students" && <>
        <ResultsLine shown={students.length} total={a.students.length} noun="students" />
        <AdminTable label="Students" rows={students} onOpen={(r) => setSel(r.id)} columns={[
          { key: "n", label: "Name", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.email}</span></span></span> },
          { key: "u", label: "Type · university", render: (r) => <span className="text-muted-foreground"><span className="block text-foreground">{r.userType ?? "University student"}{r.verification && r.verification !== "Not verified" && <Badge variant="status-progress" className="ml-2">{r.verification}</Badge>}</span>{r.university} · {r.gradYear}</span> },
          { key: "s", label: "Status", render: (r) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge> },
          { key: "p", label: "Profile", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.strength}%</span> },
          { key: "a", label: "Applications", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.applications}</span> },
          { key: "l", label: "Last sign-in", render: (r) => <span className="text-muted-foreground">{fmtDateTime(r.lastSignIn)}</span> },
        ]} />
      </>}
      {tab === "companies" && <>
        <ResultsLine shown={companies.length} total={a.companyUsers.length} noun="companies" />
        <AdminTable label="Companies" rows={companies} onOpen={(r) => navigate(`/admin/companies/${r.id}`)} columns={[
          { key: "n", label: "Name", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.city} · {r.industry}</span></span></span> },
          { key: "s", label: "Status", render: (r) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge> },
          { key: "o", label: "Open roles", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.openRoles}</span> },
          { key: "r", label: "Rating", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.rating.toFixed(1)}</span> },
          { key: "v", label: "Verified", render: (r) => <span className="text-muted-foreground">{fmtDate(r.verifiedAt)}</span> },
        ]} />
      </>}
      {tab === "admins" && (
        <AdminTable label="Admins" rows={admins} columns={[
          { key: "n", label: "Name", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.email}</span></span></span> },
          { key: "r", label: "Role", render: (r) => <Badge variant={"status-neutral"}>{r.role}</Badge> },
          { key: "l", label: "Last sign-in", render: (r) => <span className="text-muted-foreground">{fmtDateTime(r.lastSignIn)}</span> },
          { key: "x", label: "", className: "md:text-right", render: () => <Link to="/admin/settings#admins" className="text-sm underline underline-offset-2">Manage in Settings</Link> },
        ]} />
      )}
      {tab === "requests" && (
        <AdminTable label="Account requests" rows={[...requests].sort((x, y) => (x.status === "Pending" ? 0 : 1) - (y.status === "Pending" ? 0 : 1) || x.at.localeCompare(y.at))} onOpen={(r) => setReqSel(r.id)} empty="No delete-account requests." columns={[
          { key: "n", label: "Account", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.kind}{r.title && ` · ${r.title}`}</span></span></span> },
          { key: "w", label: "Why", render: (r) => <span className="line-clamp-1 text-muted-foreground">{r.reason}</span> },
          { key: "s", label: "Status", render: (r) => r.status === "Pending" ? <Waiting at={r.at} /> : <Badge variant={r.status === "Approved" ? "status-negative" : "status-neutral"}>{r.status === "Approved" ? (r.title && r.title !== "Delete account" ? "Approved" : "Deletion approved") : "Cancelled"}</Badge> },
        ]} />
      )}

      {/* User details */}
      <SidePanel open={!!person} onOpenChange={(o) => !o && setSel("")} width="max-w-xl" title={person?.name}
        subtitle={person && <>{person.email} · joined {fmtDate(person.joinedAt)}</>} leading={person && <InitialsAvatar name={person.name} size="sm" className="size-10" />}
        footer={person && <>
          {can("users") && (person.status === "Suspended"
            ? <Button onClick={() => setDialog("reactivate")}>Reactivate</Button>
            : <Button variant="danger" onClick={() => setDialog("suspend")}>Suspend</Button>)}
          <Button variant="secondary" onClick={() => resetPassword(person.id, person.name)}><KeyRound className="size-4" />Send password reset link</Button>
        </>}>
        {person && <>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant(person.status)}>{person.status}</Badge>
            {person.suspendedUntil && <span className="text-sm text-muted-foreground">until {fmtDate(person.suspendedUntil)}, then it restores itself</span>}
            {person.status === "Suspended" && !person.suspendedUntil && <span className="text-sm text-muted-foreground">Permanent</span>}
          </div>
          <PanelSection title="Profile">
            {student ? <Facts items={[["Type", student.userType ?? "University student"], ["Verification", student.verification ?? "Not verified"], ["University", student.university], ["Graduation", student.gradYear], ["Profile strength", `${student.strength}%`], ["Applications", student.applications], ["Last sign-in", fmtDateTime(student.lastSignIn)]]} />
              : company && <Facts items={[["City", company.city], ["Industry", company.industry], ["Open roles", company.openRoles], ["Rating", company.rating.toFixed(1)], ["Verified", fmtDate(company.verifiedAt)], ["Last sign-in", fmtDateTime(company.lastSignIn)]]} />}
            <p className="mt-2 text-xs text-muted-foreground">Admins never see passwords. Reset sends a link to the user.</p>
          </PanelSection>
          <PanelSection title={`Open cases (${cases.length})`}>
            {cases.length ? <ul className="space-y-1.5">{cases.map((c) => <li key={c.to}><Link to={c.to} className="text-sm underline underline-offset-2">{c.label}</Link></li>)}</ul> : <p className="text-sm text-muted-foreground">No open cases.</p>}
          </PanelSection>
          <PanelSection title="Status history"><Timeline items={[...person.history].reverse().map((h) => ({ at: fmtDate(h.at), text: h.text, down: /Suspend/.test(h.text) }))} /></PanelSection>
          <PanelSection title="Internal notes (admins only)">
            <ul className="mb-3 space-y-2">
              {notes.map((n) => <li key={n.id} className="rounded-md bg-muted p-3 text-sm">{n.text}<span className="mt-1 block text-xs text-muted-foreground">{n.by} · {fmtDateTime(n.at)}</span></li>)}
            </ul>
            <div className="flex gap-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Add a note" className="h-10 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal" />
              <Button variant="secondary" disabled={!note.trim()} onClick={() => { addNote(person.id, note.trim()); setNote(""); }}>Add</Button>
            </div>
          </PanelSection>
        </>}
      </SidePanel>

      {/* Account request details */}
      <SidePanel open={!!req} onOpenChange={(o) => !o && setReqSel("")} title={req?.name} subtitle={req && <>{req.kind} · asked {fmtDateTime(req.at)}</>}
        footer={req?.status === "Pending" && can("users") && <Button onClick={() => setDialog("account")}>Decide</Button>}>
        {req && <>
          <PanelSection title="Why they want to leave"><p className="text-sm">{req.reason}</p></PanelSection>
          {req.decision && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>{req.status}:</b> {req.decision}</p>}
          <Link to={`/admin/users?tab=${req.kind === "Student" ? "students" : "companies"}&u=${req.userId}`} className="text-sm underline underline-offset-2">Open the account</Link>
        </>}
      </SidePanel>

      {person && <>
        <DecisionDialog open={dialog === "suspend"} onOpenChange={(o) => !o && setDialog(null)} title={`Suspend ${person.name}`}
          options={[{ key: "s", label: "Suspend", tone: "danger" }]} presets={["Repeated no-shows", "Abusive messages", "Fake profile information"]}
          onConfirm={(_, r) => suspendUser(person.id, kind, length, r)}>
          <fieldset>
            <legend className="mb-2 font-medium">For how long?</legend>
            <div className="flex flex-wrap gap-2">
              {(["7 days", "30 days", "Permanent"] as const).map((l) => <button key={l} type="button" aria-pressed={length === l} onClick={() => setLength(l)}
                className={length === l ? "rounded-full bg-signal-tint px-3 py-1.5 text-sm font-medium text-signal ring-1 ring-signal" : "rounded-full bg-muted px-3 py-1.5 text-sm"}>{l}</button>)}
            </div>
          </fieldset>
        </DecisionDialog>
        <DecisionDialog open={dialog === "reactivate"} onOpenChange={(o) => !o && setDialog(null)} title={`Reactivate ${person.name}`}
          options={[{ key: "r", label: "Reactivate" }]} onConfirm={(_, r) => reactivateUser(person.id, kind, r)} />
      </>}
      {req && <DecisionDialog open={dialog === "account"} onOpenChange={(o) => !o && setDialog(null)} title={`${req.title && req.title !== "Delete account" ? req.title : "Delete request"} from ${req.name}`}
        options={req.title && req.title !== "Delete account" ? [{ key: "Approved", label: "Approve the change" }, { key: "Cancelled", label: "Decline", hint: "The name stays as it is." }] : [{ key: "Approved", label: "Approve deletion", tone: "danger", hint: "The account and its data are deleted after 14 days." }, { key: "Cancelled", label: "Cancel the request", hint: "The account stays as it is." }]}
        onConfirm={(k, r) => decideAccount(req.id, k as "Approved" | "Cancelled", r)} />}
    </div>
  );
}
