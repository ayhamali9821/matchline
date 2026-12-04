import React, { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { Download, KeyRound, X } from "lucide-react";
import { ToolbarBox, FilterSelect, ResultsLine } from "../../components/ui/PageToolbar";
import { SidePanel } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { AdminTable, DecisionDialog, Facts, PanelSection, Timeline, Waiting, fmtDate, fmtDateTime, toggleIn, useCan, useParam } from "../../components/admin/AdminKit";
import { addNote, decideAccount, reactivateUser, resetPassword, suspendUser, useAdmin, type StudentUser, type CompanyUser } from "../../data/admin";
import { downloadCsv } from "../../utils/csv";
import { useTaxonomy } from "../../data/taxonomy";
import { MOCK_TODAY } from "../../data/opportunityDetails";
const weekAgo = (() => { const d = new Date(MOCK_TODAY + "T12:00"); d.setDate(d.getDate() - 6); return d.toISOString().slice(0, 10); })();

// Students and Companies pages (one list each), and the account requests table shown under Waiting for you.
// U2 open cases, U3 roles (Moderators do not see Suspend), U4 internal notes, U5 timed suspension.

type Tab = "students" | "companies" | "admins" | "requests";
type ChipKey = "Active" | "In training" | "Suspended" | "New";
const statusVariant = (s: string) => s === "Suspended" ? "status-negative" : s === "In training" ? "status-positive" : "status-neutral";

export function AdminUsers({ group }: { group: "students" | "companies" | "requests" }) {
  const a = useAdmin();
  const navigate = useNavigate();
  const { can } = useCan();
  const tab: Tab = group;
  const [sel, setSel] = useParam("u");
  const [reqSel, setReqSel] = useParam("r");
  const [chipParam] = useParam("chip");
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<ChipKey[]>(chipParam ? [chipParam as ChipKey] : []);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Filters live in the address, so a filtered list can be shared or bookmarked.
  const t = useTaxonomy();
  const [params, setParams] = useSearchParams();
  const f = (k: string) => params.get(k) ?? "any";
  const setF = (k: string) => (v: string) => setParams((p) => { const n = new URLSearchParams(p); if (v === "any") n.delete(k); else n.set(k, v); return n; }, { replace: true });
  const FKEYS = group === "companies" ? ["sector", "city", "size", "roles", "rating", "joined"] : ["uni", "year", "type", "track", "assess", "locked", "joined"];
  const clearAll = () => setParams((p) => { const n = new URLSearchParams(p); FKEYS.forEach((k) => n.delete(k)); return n; }, { replace: true });
  const [sort, setSort] = useState<"newest" | "name" | "apps" | "strength" | "rating" | "roles">("newest");
  const joinedOk = (j: string) => { const v = f("joined"); if (v === "any") return true; const d = new Date(MOCK_TODAY + "T12:00"); d.setDate(d.getDate() - Number(v)); return j >= d.toISOString().slice(0, 10); };
  const sectorOf = (c: CompanyUser) => c.sectorId || t.sectors.find((s) => s.name === c.industry)?.id || "";
  const [dialog, setDialog] = useState<"suspend" | "reactivate" | "account" | null>(null);
  const [length, setLength] = useState<"7 days" | "30 days" | "Permanent">("7 days");
  const [note, setNote] = useState("");

  const q = search.trim().toLowerCase();
  const isNew = (j: string) => j >= weekAgo;
  const chipOk = (status: string, joined: string) => chips.length === 0 || chips.some((c) => c === "New" ? isNew(joined) : c === status);
  const students = a.students.filter((s) => (!q || s.name.toLowerCase().includes(q) || s.email.includes(q)) && chipOk(s.status, s.joinedAt)
    && (f("uni") === "any" || s.university === f("uni")) && (f("year") === "any" || String(s.gradYear) === f("year")) && (f("type") === "any" || (s.userType ?? "University student") === f("type"))
    && (f("track") === "any" || s.track === f("track")) && (f("assess") === "any" || (f("assess") === "done") === !!s.assessmentDone)
    && (f("locked") === "any" || (f("locked") === "yes") === (s.lockedSkills ?? 0) > 0) && joinedOk(s.joinedAt))
    .sort((x, y) => sort === "name" ? x.name.localeCompare(y.name) : sort === "apps" ? y.applications - x.applications : sort === "strength" ? y.strength - x.strength : y.joinedAt.localeCompare(x.joinedAt));
  const companies = a.companyUsers.filter((c) => (!q || c.name.toLowerCase().includes(q) || c.email.includes(q)) && chipOk(c.status, c.joinedAt)
    && (f("sector") === "any" || sectorOf(c) === f("sector")) && (f("city") === "any" || c.city === f("city")) && (f("size") === "any" || c.size === f("size"))
    && (f("roles") === "any" || (f("roles") === "open" ? c.openRoles > 0 : c.openRoles === 0))
    && (f("rating") === "any" || (f("rating") === "none" ? !c.rating : c.rating >= Number(f("rating")))) && joinedOk(c.joinedAt))
    .sort((x, y) => sort === "name" ? x.name.localeCompare(y.name) : sort === "rating" ? y.rating - x.rating : sort === "roles" ? y.openRoles - x.openRoles : y.joinedAt.localeCompare(x.joinedAt));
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
    ? downloadCsv(`companies-${MOCK_TODAY}.csv`, ["Name", "Email", "Sector", "City", "Size", "Status", "Open roles", "Rating", "Verified", "Joined"], companies.map((c) => [c.name, c.email, t.sectors.find((s) => s.id === sectorOf(c))?.name ?? c.industry, c.city, c.size ?? "", c.status, c.openRoles, c.rating, c.verifiedAt, c.joinedAt]))
    : downloadCsv(`students-${MOCK_TODAY}.csv`, ["Name", "Email", "Type", "University", "Track", "Graduation", "Status", "Assessment", "Locked skills", "Profile strength", "Applications", "Joined", "Last sign-in"], students.map((s) => [s.name, s.email, s.userType ?? "University student", s.university, s.track ?? "", s.gradYear, s.status, s.assessmentDone ? "Done" : "Not done", s.lockedSkills ?? 0, s.strength, s.applications, s.joinedAt, s.lastSignIn]));
  // Active filters as removable chips under the toolbar.
  const LABELS: Record<string, [string, (v: string) => string]> = {
    uni: ["University", (v) => v], year: ["Graduation", (v) => v], type: ["Type", (v) => v], track: ["Track", (v) => v], assess: ["Assessment", (v) => (v === "done" ? "Done" : "Not done")], locked: ["Locked skill", (v) => (v === "yes" ? "Has one" : "None")],
    sector: ["Sector", (v) => t.sectors.find((s) => s.id === v)?.name ?? v], city: ["City", (v) => v], size: ["Size", (v) => `${v} people`], roles: ["Open roles", (v) => (v === "open" ? "Has open roles" : "None")], rating: ["Rating", (v) => (v === "none" ? "No rating" : `${v}+`)], joined: ["Joined", (v) => `Last ${v} days`],
  };
  const activeF = FKEYS.filter((k) => f(k) !== "any");
  const JOINED: [string, string][] = [["any", "Any time"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]];
  const uniq = (xs: string[]) => [...new Set(xs)].sort().map((x) => [x, x] as [string, string]);
  const toolbarChips = tab === "admins" || tab === "requests" ? undefined : ([
    { key: "Active", label: "Active" }, ...(tab === "students" ? [{ key: "In training", label: "In training" }] : []), { key: "Suspended", label: "Suspended" }, { key: "New", label: "New this week" },
  ] as { key: ChipKey; label: string }[]);

  return (
    <div className="space-y-5">
      {tab !== "requests" && (
        <ToolbarBox search={search} onSearch={setSearch} placeholder="Search name or email" chips={toolbarChips} active={chips} onToggle={(k) => setChips(toggleIn(chips, k))}
          filtersOpen={filtersOpen} onFiltersOpen={setFiltersOpen} filterCount={activeF.length}
          sort={sort} onSort={setSort} sorts={tab === "companies" ? [{ key: "newest", label: "Newest" }, { key: "name", label: "Name" }, { key: "rating", label: "Rating" }, { key: "roles", label: "Open roles" }] : [{ key: "newest", label: "Newest" }, { key: "name", label: "Name" }, { key: "apps", label: "Applications" }, { key: "strength", label: "Profile strength" }]}
          panel={tab === "students" ? <>
            <FilterSelect label="Type" value={f("type")} onChange={setF("type")} options={[["any", "Any"], ["University student", "University student"], ["Recent graduate", "Recent graduate"], ["Course learner", "Course or bootcamp"], ["Career switcher", "Career switcher"]]} />
            <FilterSelect label="University" value={f("uni")} onChange={setF("uni")} options={[["any", "Any"], ...uniq(a.students.map((s) => s.university).filter(Boolean))]} />
            <FilterSelect label="Track" value={f("track")} onChange={setF("track")} options={[["any", "Any"], ...uniq(a.students.map((s) => s.track ?? "").filter(Boolean))]} />
            <FilterSelect label="Graduation" value={f("year")} onChange={setF("year")} options={[["any", "Any"], ...uniq(a.students.map((s) => String(s.gradYear)).filter((y) => y !== "0"))]} />
            <FilterSelect label="Assessment" value={f("assess")} onChange={setF("assess")} options={[["any", "Any"], ["done", "Done"], ["not", "Not done"]]} />
            <FilterSelect label="Locked skill" value={f("locked")} onChange={setF("locked")} options={[["any", "Any"], ["yes", "Has one"], ["no", "None"]]} />
            <FilterSelect label="Joined" value={f("joined")} onChange={setF("joined")} options={JOINED} />
          </> : tab === "companies" ? <>
            <FilterSelect label="Sector" value={f("sector")} onChange={setF("sector")} options={[["any", "Any"], ...t.sectors.filter((s) => !s.hidden).map((s) => [s.id, s.name] as [string, string])]} />
            <FilterSelect label="City" value={f("city")} onChange={setF("city")} options={[["any", "Any"], ...uniq(a.companyUsers.map((c) => c.city).filter(Boolean))]} />
            <FilterSelect label="Size" value={f("size")} onChange={setF("size")} options={[["any", "Any"], ["1-10", "1-10"], ["11-50", "11-50"], ["51-200", "51-200"], ["201-500", "201-500"], ["500+", "500+"]]} />
            <FilterSelect label="Open roles" value={f("roles")} onChange={setF("roles")} options={[["any", "Any"], ["open", "Has open roles"], ["none", "None"]]} />
            <FilterSelect label="Rating" value={f("rating")} onChange={setF("rating")} options={[["any", "Any"], ["4", "4+"], ["3", "3+"], ["none", "No rating"]]} />
            <FilterSelect label="Joined" value={f("joined")} onChange={setF("joined")} options={JOINED} />
          </> : undefined}>
          {tab !== "admins" && <button type="button" onClick={exportCsv} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export CSV</button>}
        </ToolbarBox>
      )}

      {(tab === "students" || tab === "companies") && activeF.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeF.map((k) => <button key={k} type="button" onClick={() => setF(k)("any")} aria-label={`Remove filter ${LABELS[k][0]}`} className="inline-flex items-center gap-1.5 rounded-md bg-signal-tint px-2.5 py-1 text-sm text-signal ring-1 ring-signal">{LABELS[k][0]}: {LABELS[k][1](f(k))}<X className="size-3.5" /></button>)}
          <button type="button" onClick={clearAll} className="text-sm underline underline-offset-2">Clear all</button>
        </div>)}

      {tab === "students" && <>
        <ResultsLine shown={students.length} total={a.students.length} noun="students" />
        <AdminTable label="Students" rows={students} onOpen={(r) => setSel(r.id)} columns={[
          { key: "n", label: "Name", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.email}</span></span></span> },
          { key: "u", label: "Type · university", render: (r) => <span className="text-muted-foreground"><span className="block text-foreground">{r.userType ?? "University student"}</span>{[r.university, r.track, r.gradYear || ""].filter(Boolean).join(" · ")}</span> },
          { key: "s", label: "Status", render: (r) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge> },
          { key: "p", label: "Profile", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.strength}%</span> },
          { key: "a", label: "Applications", className: "md:text-right", render: (r) => <span className="tabular-nums">{r.applications}</span> },
          { key: "l", label: "Last sign-in", render: (r) => <span className="text-muted-foreground">{fmtDateTime(r.lastSignIn)}</span> },
        ]} />
      </>}
      {tab === "companies" && <>
        <ResultsLine shown={companies.length} total={a.companyUsers.length} noun="companies" />
        <AdminTable label="Companies" rows={companies} onOpen={(r) => navigate(`/admin/companies/${r.id}`)} columns={[
          { key: "n", label: "Name", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{[t.sectors.find((x) => x.id === sectorOf(r))?.name ?? r.industry, r.city, r.size && `${r.size} people`].filter(Boolean).join(" · ")}</span></span></span> },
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
          { key: "x", label: "", className: "md:text-right", render: () => <Link to="/admin/settings/admins" className="text-sm underline underline-offset-2">Manage in Settings</Link> },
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
                className={length === l ? "rounded-md bg-signal-tint px-3 py-1.5 text-sm font-medium text-signal ring-1 ring-signal" : "rounded-md bg-muted px-3 py-1.5 text-sm"}>{l}</button>)}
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
