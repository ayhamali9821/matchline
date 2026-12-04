import React, { useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, Clock, ExternalLink, XCircle } from "lucide-react";
import { AdminUsers } from "./Users";
import { UniversityRequests } from "./UniversityRequests";
import { PageTabs, ToolbarBox } from "../../components/ui/PageToolbar";
import { SidePanel } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { AdminTable, DecisionDialog, Facts, ModeratorNote, PanelSection, Timeline, Waiting, fmtDate, fmtDateTime, useCan, useParam } from "../../components/admin/AdminKit";
import { adminApiMode, daysAgo, decideStatus, decideUnlock, setStatusManually, useAdmin, type StatusRequest, type StudentUser } from "../../data/admin";

// Requests (plan section 4, replaces Status Override): status changes and skill unlocks.
// O1: a status request also goes to the linked company; its reply shows here.

function CompanyReply({ r }: { r: StatusRequest }) {
  if (!r.company) return <span className="text-sm text-muted-foreground">Conflicts with an active training</span>;
  if (r.companyReply === "Confirmed") return <span className="inline-flex items-center gap-1 text-sm text-status-positive"><CheckCircle2 className="size-4" />{r.company} confirmed</span>;
  if (r.companyReply === "Denied") return <span className="inline-flex items-center gap-1 text-sm text-danger"><XCircle className="size-4" />{r.company} denied</span>;
  if (daysAgo(r.at) >= 3) return <span className="inline-flex items-center gap-1 text-sm font-medium text-status-waiting"><Clock className="size-4" />No reply from company</span>;
  return <span className="inline-flex items-center gap-1 text-sm text-muted-foreground"><Clock className="size-4" />Waiting for {r.company}</span>;
}

export function AdminRequests() {
  const a = useAdmin();
  const { can } = useCan();
  const [tab, setTab] = useParam("tab", "status");
  const [sel, setSel] = useParam("r");
  const [show, setShow] = useState<"open" | "all">("open");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<"status" | "unlock" | "manual" | null>(null);
  const [manualFor, setManualFor] = useState("");
  const [manualStatus, setManualStatus] = useState<StudentUser["status"]>("Active");

  const q = search.trim().toLowerCase();
  const status = a.statusRequests.filter((r) => (show === "all" || r.status === "Pending") && (!q || r.student.toLowerCase().includes(q))).sort((x, y) => x.at.localeCompare(y.at));
  const unlocks = a.unlocks.filter((r) => (show === "all" || r.status === "Pending") && (!q || r.student.toLowerCase().includes(q)));
  const sr = a.statusRequests.find((r) => r.id === sel);
  const ul = a.unlocks.find((r) => r.id === sel);
  const manualStudent = a.students.find((s) => s.id === manualFor);

  return (
    <div className="space-y-5">
      <PageTabs label="Request types" value={tab as "status" | "unlocks" | "account" | "universities"} onChange={(t) => { setTab(t); setSel(""); }}
        tabs={[{ id: "status", label: "Status changes", count: a.statusRequests.filter((r) => r.status === "Pending").length }, { id: "unlocks", label: "Skill unlocks", count: a.unlocks.filter((r) => r.status === "Pending").length }, { id: "account", label: "Account requests", count: a.accountRequests.filter((r) => r.status === "Pending").length }, { id: "universities", label: "Universities", count: (a.uniRequests ?? []).filter((r) => r.status === "Pending").length }]} />
      {tab === "account" ? <AdminUsers group="requests" /> : <>
      <ToolbarBox search={search} onSearch={setSearch} placeholder={tab === "universities" ? "Search" : "Search by student"} inlineChips
        chips={[{ key: "all" as const, label: "Show decided too" }]} active={show === "all" ? ["all"] : []} onToggle={() => setShow(show === "all" ? "open" : "all")}>
        {tab === "status" && can("requests") && !adminApiMode() && <Button variant="secondary" size="sm" onClick={() => { setManualFor(a.students[0].id); setManualStatus(a.students[0].status); setDialog("manual"); }}>Change a status manually</Button>}
      </ToolbarBox>

      {tab === "universities" ? <UniversityRequests showAll={show === "all"} /> : tab === "status" ? (
        <AdminTable label="Status change requests" rows={status} onOpen={(r) => setSel(r.id)} empty="No status requests waiting." columns={[
          { key: "n", label: "Student", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.student} size="sm" /><span className="font-semibold">{r.student}</span></span> },
          { key: "c", label: "Change", render: (r) => <span><b>{r.current}</b> → <b>{r.requested}</b><span className="block text-xs text-muted-foreground">{r.role} · {r.company}</span></span> },
          { key: "co", label: "Company", render: (r) => <CompanyReply r={r} /> },
          { key: "w", label: "Waiting", render: (r) => r.status === "Pending" ? <Waiting at={r.at} /> : <Badge variant={r.status === "Approved" ? "status-positive" : "status-neutral"}>{r.status}</Badge> },
        ]} />
      ) : (
        <AdminTable label="Skill unlock requests" rows={unlocks} onOpen={(r) => setSel(r.id)} empty="No locked skills waiting." columns={[
          { key: "n", label: "Student", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.student} size="sm" /><span className="font-semibold">{r.student}</span></span> },
          { key: "s", label: "Skill", render: (r) => <span><b>{r.skill}</b> locked at {r.lockedAt}<span className="block text-xs text-muted-foreground">Student's own rating {r.self}</span></span> },
          { key: "e", label: "New evidence", render: (r) => r.newEvidence?.length ? <Badge variant="status-progress">{r.newEvidence.length} new link{r.newEvidence.length === 1 ? "" : "s"}</Badge> : <span className="text-muted-foreground">None</span> },
          { key: "w", label: "Waiting", render: (r) => r.status === "Pending" ? <Waiting at={r.at} /> : <Badge variant={r.status === "Unlocked" ? "status-positive" : "status-neutral"}>{r.status}</Badge> },
        ]} />
      )}

      <SidePanel open={!!sr} onOpenChange={(o) => !o && setSel("")} width="max-w-xl" title={sr?.student} subtitle={sr && <>Asked {fmtDateTime(sr.at)}</>}
        leading={sr && <InitialsAvatar name={sr.student} size="sm" className="size-10" />}
        footer={sr?.status === "Pending" && (can("requests") ? <Button onClick={() => setDialog("status")}>Decide</Button> : <ModeratorNote />)}>
        {sr && <>
          <PanelSection title="Requested change"><p className="text-lg"><b>{sr.current}</b> → <b>{sr.requested}</b></p></PanelSection>
          <PanelSection title="Student's reason"><p className="rounded-md bg-muted p-3 text-sm">{sr.reason}</p></PanelSection>
          <PanelSection title="Linked company">
            <Facts items={[["Company", sr.company], ["Role", sr.role], ["Company reply", <CompanyReply r={sr} />]]} />
            <p className="mt-2 text-xs text-muted-foreground">The request was sent to {sr.company} too. If they do not reply in 3 days, you decide alone.</p>
          </PanelSection>
          <PanelSection title="Status history">
            <Timeline items={[...(a.students.find((s) => s.id === sr.studentId)?.history ?? [])].reverse().map((h) => ({ at: fmtDate(h.at), text: h.text }))} />
          </PanelSection>
          {sr.decision && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>{sr.status}:</b> {sr.decision}</p>}
          <Link to={`/admin/users?u=${sr.studentId}`} className="text-sm underline underline-offset-2">Open the student in Users</Link>
        </>}
      </SidePanel>

      <SidePanel open={!!ul} onOpenChange={(o) => !o && setSel("")} width="max-w-xl" title={ul && `${ul.student} · ${ul.skill}`} subtitle={ul && <>Locked at {ul.lockedAt} · asked {fmtDateTime(ul.at)}</>}
        footer={ul?.status === "Pending" && (can("requests") ? <Button onClick={() => setDialog("unlock")}>Decide</Button> : <ModeratorNote />)}>
        {ul && <>
          <p className="text-sm text-muted-foreground">This skill locked after 3 raises that companies lowered again. Unlocking lets the student change the level again, within the normal limits.</p>
          <PanelSection title="Skill history"><Timeline items={[...ul.history].reverse().map((h) => ({ ...h, at: fmtDate(h.at) }))} /></PanelSection>
          <PanelSection title="New evidence">
            {ul.newEvidence?.length ? <ul className="space-y-1.5">{ul.newEvidence.map((l) => <li key={l}><a href={`https://${l}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm underline underline-offset-2">{l}<ExternalLink className="size-3.5" /></a></li>)}</ul> : <p className="text-sm text-muted-foreground">No new links.</p>}
          </PanelSection>
          {ul.decision && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>{ul.status}:</b> {ul.decision}</p>}
          <Link to={`/admin/credibility?f=${a.flags.find((f) => f.subjectId === ul.studentId)?.id ?? ""}`} className="text-sm underline underline-offset-2">See the credibility record</Link>
        </>}
      </SidePanel>

      {sr && <DecisionDialog open={dialog === "status"} onOpenChange={(o) => !o && setDialog(null)} title={`${sr.current} → ${sr.requested}`}
        options={[{ key: "Approved", label: "Approve the change", hint: "The student's status changes now." }, { key: "Rejected", label: "Reject", tone: "danger", hint: "The status stays as it is." }]}
        presets={sr.companyReply === "Confirmed" ? [`${sr.company} confirmed the change.`] : ["We could not confirm this with the company."]}
        onConfirm={(k, r) => decideStatus(sr.id, k as "Approved" | "Rejected", r)} />}
      {ul && <DecisionDialog open={dialog === "unlock"} onOpenChange={(o) => !o && setDialog(null)} title={`${ul.skill}: unlock?`}
        options={[{ key: "Unlocked", label: "Unlock", hint: "The student can raise it again, +1 above the verified level." }, { key: "Kept locked", label: "Keep locked", tone: "danger" }]}
        presets={["New evidence looks real.", "No new evidence since the last lock."]}
        onConfirm={(k, r) => decideUnlock(ul.id, k as "Unlocked" | "Kept locked", r)} />}
      <DecisionDialog open={dialog === "manual"} onOpenChange={(o) => !o && setDialog(null)} title="Change a student's status"
        options={[{ key: "m", label: "Change status" }]} onConfirm={(_, r) => setStatusManually(manualFor, manualStatus, r)}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block font-medium">Student</span>
            <select value={manualFor} onChange={(e) => { setManualFor(e.target.value); setManualStatus(a.students.find((s) => s.id === e.target.value)!.status); }} className="h-10 w-full rounded-md border border-input bg-card px-2">
              {a.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="text-sm"><span className="mb-1 block font-medium">New status {manualStudent && <span className="font-normal text-muted-foreground">(now {manualStudent.status})</span>}</span>
            <select value={manualStatus} onChange={(e) => setManualStatus(e.target.value as StudentUser["status"])} className="h-10 w-full rounded-md border border-input bg-card px-2">
              {(["Active", "In training", "Suspended"] as const).map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
      </DecisionDialog>
      </>}
    </div>
  );
}
