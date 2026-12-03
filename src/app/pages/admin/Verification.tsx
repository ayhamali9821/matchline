import React, { useState } from "react";
import { Check, ExternalLink, FileText, X } from "lucide-react";
import { PageTabs, ToolbarBox, ResultsLine } from "../../components/ui/PageToolbar";
import { SidePanel } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { AdminTable, DecisionDialog, Facts, ModeratorNote, PanelSection, Waiting, fmtDateTime, toggleIn, useCan, useParam } from "../../components/admin/AdminKit";
import { decideCompany, decideStudentDoc, duplicateOf, isLate, logCall, riskOf, useAdmin, type CompanyApp } from "../../data/admin";
import { getLimit } from "../../data/config";
import { cn } from "../../utils/cn";

// Company verification (plan section 2). V1 risk from rules, V2 duplicate check,
// V3 answered "more info" goes back to the top of Pending, V4 checklist before Approve.

type Tab = CompanyApp["status"];
const TABS: Tab[] = ["Pending", "Needs info", "Approved", "Rejected"];
const RISK_ORDER = { High: 0, Medium: 1, Low: 2 };
const MISSING = ["Business licence", "Tax number", "Company profile", "Website that works", "Contact phone"];
const REJECT = ["Documents missing or not valid", "Not a real company", "Duplicate account", "Not hiring students", "Not allowed by platform policy"];

function RiskBadge({ c }: { c: CompanyApp }) {
  const r = riskOf(c);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge variant={r.level === "High" ? "status-negative" : r.level === "Medium" ? "status-waiting" : "status-positive"}>{r.level} risk</Badge>
      {r.reasons[0] && <span className="text-xs text-muted-foreground">{r.reasons.join(" · ")}</span>}
    </span>
  );
}

export function AdminVerification() {
  const a = useAdmin();
  const { can } = useCan();
  const [tab, setTab] = useParam("tab", "Pending");
  const [sel, setSel] = useParam("c");
  const [sortParam, setSort] = useParam("sort", "oldest");
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<"late"[]>([]);
  const [checks, setChecks] = useState<string[]>([]);
  const [dialog, setDialog] = useState<"approve" | "info" | "reject" | null>(null);
  const [missing, setMissing] = useState<string[]>([]);

  const q = search.trim().toLowerCase();
  const inTab = a.companies.filter((c) => c.status === tab);
  const rows = inTab
    .filter((c) => !q || [c.name, c.email, c.website].some((x) => x.toLowerCase().includes(q)))
    .filter((c) => !chips.includes("late") || isLate(c.answeredAt ?? c.submittedAt))
    .sort((x, y) => {
      if (!!x.answeredAt !== !!y.answeredAt) return x.answeredAt ? -1 : 1; // V3
      if (sortParam === "risk") return RISK_ORDER[riskOf(x).level] - RISK_ORDER[riskOf(y).level];
      return x.submittedAt.localeCompare(y.submittedAt);
    });
  const c = a.companies.find((x) => x.id === sel);
  const open = (id: string) => { setSel(id); setChecks([]); };
  const allChecked = ["docs", "web", "contact"].every((k) => checks.includes(k));
  const dup = c && duplicateOf(c);

  return (
    <div className="space-y-5">
      <PageTabs label="Verification status" value={tab} onChange={(t) => setTab(t)}
        tabs={[...TABS.map((t) => ({ id: t as string, label: t, count: a.companies.filter((c) => c.status === t).length })), { id: "Student documents", label: "Student documents", count: a.studentDocs.filter((d) => d.status === "Pending").length }]} />
      {tab === "Student documents" ? <StudentDocuments /> : <>
      <ToolbarBox search={search} onSearch={setSearch} placeholder="Search name, email or domain" inlineChips
        sort={sortParam as "oldest" | "risk"} sorts={[{ key: "oldest", label: "Oldest first" }, { key: "risk", label: "Highest risk" }]} onSort={setSort}
        chips={[{ key: "late" as const, label: "Over 48 hours", count: inTab.filter((c) => isLate(c.answeredAt ?? c.submittedAt)).length }]} active={chips} onToggle={(k) => setChips(toggleIn(chips, k))} />
      <ResultsLine shown={rows.length} total={inTab.length} noun="companies" />
      <AdminTable label="Companies" rows={rows} onOpen={(r) => open(r.id)} empty={`No companies in ${tab}.`}
        columns={[
          { key: "name", label: "Company", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.email}</span>{r.answeredAt && <Badge variant="status-progress" className="ml-0 mt-1 block w-fit">Answered your request</Badge>}</span></span> },
          { key: "ind", label: "Industry · City · Size", render: (r) => <span className="text-muted-foreground">{r.industry} · {r.city} · {r.size}</span> },
          { key: "wait", label: "Waiting", render: (r) => <Waiting at={r.answeredAt ?? r.submittedAt} /> },
          { key: "risk", label: "Risk", render: (r) => <RiskBadge c={r} /> },
        ]} />

      <SidePanel open={!!c} onOpenChange={(o) => !o && setSel("")} width="max-w-xl"
        title={c?.name} subtitle={c && <>{c.industry} · {c.city} · {c.size} · submitted {fmtDateTime(c.submittedAt)}</>}
        leading={c && <InitialsAvatar name={c.name} size="sm" className="size-10" />}
        footer={c && c.status !== "Approved" && c.status !== "Rejected" && (can("verification") ? <>
          <Button disabled={!allChecked} onClick={() => setDialog("approve")} title={allChecked ? undefined : "Tick all three checks first"}><Check className="size-4" />Approve</Button>
          <Button variant="secondary" onClick={() => { setMissing(Object.entries({ "Business licence": c.docs.licence, "Tax number": c.docs.tax, "Company profile": c.docs.profile }).filter(([, v]) => !v).map(([k]) => k)); setDialog("info"); }}>Request more info</Button>
          <Button variant="danger" onClick={() => setDialog("reject")}><X className="size-4" />Reject</Button>
        </> : <ModeratorNote />)}>
        {c && <>
          <div className="space-y-2"><RiskBadge c={c} />{dup && <p className="rounded-md bg-status-waiting-bg px-3 py-2 text-sm text-status-waiting">Possible duplicate of <b>{dup}</b>.</p>}</div>
          {c.missing && c.status === "Needs info" && <p className="rounded-md bg-muted px-3 py-2 text-sm">Waiting for: {c.missing.join(", ")}</p>}
          {c.answeredAt && <p className="rounded-md bg-status-progress-bg px-3 py-2 text-sm text-status-progress">Answered your request for {c.missing?.join(", ")} on {fmtDateTime(c.answeredAt)}.</p>}
          {c.reason && (c.status === "Approved" || c.status === "Rejected") && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>Decision:</b> {c.reason}</p>}
          <PanelSection title="Company">
            <Facts items={[["Email", c.email], ["Website", <a href={`https://${c.website}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{c.website}<ExternalLink className="size-3.5" /></a>], ["Industry", c.industry], ["City", c.city], ["Size", c.size]]} />
          </PanelSection>
          {c.checks ? <>
            {c.answer && <p className="rounded-md bg-status-progress-bg px-3 py-2 text-sm text-status-progress"><b>Their answer:</b> {c.answer}</p>}
            <PanelSection title="Details they sent">
              <Facts items={[["Registry number", c.registryNumber || "—"], ["Phone", c.phone || "—"], ["Contact person", c.contactName || "—"], ["About", c.about || "—"]]} />
            </PanelSection>
            <PanelSection title="Automatic checks">
              <ul className="space-y-1.5 text-sm">{c.checks.map((k) => <li key={k.label} className="flex items-center justify-between gap-3"><span>{k.label}</span><Badge variant={k.ok ? "status-positive" : "status-waiting"}>{k.ok ? "Pass" : "Check"}</Badge></li>)}</ul>
            </PanelSection>
            <Calls c={c} />
          </> : <>
          <PanelSection title="Documents">
            <ul className="space-y-2">
              {([["Business licence", c.docs.licence], ["Tax number", c.docs.tax], ["Company profile", c.docs.profile]] as const).map(([label, ok]) => (
                <li key={label} className="flex items-center justify-between gap-3 rounded-md border border-card-border px-3 py-2 text-sm">
                  <span className="flex items-center gap-2"><FileText className="size-4 text-muted-foreground" />{label}</span>
                  {ok ? <button type="button" className="text-sm underline underline-offset-2" onClick={() => window.alert(`${label} preview (PDF)`)}>Preview</button> : <Badge variant="status-negative">Missing</Badge>}
                </li>
              ))}
            </ul>
          </PanelSection>
          </>}
          {c.status !== "Approved" && c.status !== "Rejected" && can("verification") && (
            <PanelSection title="Before you approve">
              <div className="space-y-2">
                {[["docs", c.checks ? "Details and registry number checked" : "Documents are valid"], ["web", "Website matches the company"], ["contact", c.checks ? "Called and confirmed the contact" : "Contact is verified"]].map(([k, l]) => (
                  <label key={k} className={cn("flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm", checks.includes(k) ? "border-signal bg-signal-tint" : "border-card-border")}>
                    <input type="checkbox" checked={checks.includes(k)} onChange={() => setChecks(toggleIn(checks, k))} className="size-4 accent-[var(--signal)]" />{l}
                  </label>
                ))}
              </div>
            </PanelSection>
          )}
        </>}
      </SidePanel>

      {c && <>
        <DecisionDialog open={dialog === "approve"} onOpenChange={(o) => !o && setDialog(null)} title={`Approve ${c.name}`}
          options={[{ key: "Approved", label: "Approve" }]} presets={["All documents valid."]} onConfirm={(_, r) => { decideCompany(c.id, "Approved", r); setSel(""); }} />
        <DecisionDialog open={dialog === "reject"} onOpenChange={(o) => !o && setDialog(null)} title={`Reject ${c.name}`}
          options={[{ key: "Rejected", label: "Reject", tone: "danger" }]} presets={REJECT} onConfirm={(_, r) => { decideCompany(c.id, "Rejected", r); setSel(""); }} />
        <DecisionDialog open={dialog === "info"} onOpenChange={(o) => !o && setDialog(null)} title="Request more info"
          options={[{ key: "Needs info", label: "Send request" }]} presets={["Please upload the missing items so we can verify you."]}
          onConfirm={(_, r) => { decideCompany(c.id, "Needs info", r, missing); setSel(""); }}>
          <fieldset>
            <legend className="mb-2 font-medium">What is missing?</legend>
            <div className="flex flex-wrap gap-2">
              {MISSING.map((m) => <button key={m} type="button" aria-pressed={missing.includes(m)} onClick={() => setMissing(toggleIn(missing, m))}
                className={cn("rounded-full px-3 py-1.5 text-sm", missing.includes(m) ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted")}>{m}</button>)}
            </div>
          </fieldset>
        </DecisionDialog>
      </>}
      </>}
    </div>
  );
}

// API mode: the verification call log (owner: every company gets a call before approval).
function Calls({ c }: { c: CompanyApp }) {
  const { can } = useCan();
  const [outcome, setOutcome] = useState<"done" | "no_answer" | "call_back">("done");
  const [notes, setNotes] = useState(""), [when, setWhen] = useState("");
  const LABEL = { done: "Talked to them", no_answer: "No answer", call_back: "Call back later" } as const;
  return (
    <PanelSection title={`Calls (${c.calls?.length ?? 0})`}>
      <ul className="space-y-2 text-sm">{(c.calls ?? []).map((x) => (
        <li key={x.id} className="rounded-md border border-card-border px-3 py-2"><span className="font-medium">{LABEL[x.outcome as keyof typeof LABEL] ?? x.outcome}</span>
          <span className="ml-2 text-xs text-muted-foreground">{fmtDateTime(x.createdAt.slice(0, 16))}{x.callBackAt && ` · call back ${fmtDateTime(x.callBackAt.slice(0, 16))}`}</span>
          <p className="mt-1 text-muted-foreground">{x.notes}</p></li>))}</ul>
      {can("verification") && c.status !== "Approved" && c.status !== "Rejected" && (
        <div className="mt-3 space-y-2 rounded-md border border-card-border p-3 text-sm">
          <div className="flex flex-wrap gap-2">{(Object.keys(LABEL) as (keyof typeof LABEL)[]).map((k) => <button key={k} type="button" aria-pressed={outcome === k} onClick={() => setOutcome(k)} className={cn("rounded-full px-3 py-1.5", outcome === k ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted")}>{LABEL[k]}</button>)}</div>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did they say?" className="w-full rounded-md border border-input bg-card px-3 py-2" />
          {outcome === "call_back" && <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="h-10 rounded-md border border-input bg-card px-3" />}
          <Button size="sm" disabled={notes.trim().length < 3} onClick={async () => { await logCall(c.id, outcome, notes.trim(), outcome === "call_back" && when ? new Date(when).toISOString() : undefined); setNotes(""); setWhen(""); }}>Log call</Button>
        </div>
      )}
    </PanelSection>
  );
}

// Student documents (plan V2 admin 5): only the cases the automatic check could not settle,
// plus a random sample of automatic approvals so admins can see the check works.
function StudentDocuments() {
  const a = useAdmin();
  const [sel, setSel] = useParam("d");
  const [deciding, setDeciding] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const rows = a.studentDocs.filter((d) => showAll || d.status === "Pending").sort((x, y) => x.at.localeCompare(y.at));
  const d = a.studentDocs.find((x) => x.id === sel);
  return (
    <div className="space-y-4">
      <p className="text-center text-sm text-muted-foreground">Most documents are checked automatically. Only the ones the system could not settle, and a {getLimit("verification.sample_percent")}% sample of automatic approvals, come here.</p>
      <label className="flex items-center justify-center gap-2 text-sm"><input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="accent-[var(--signal)]" />Show decided too</label>
      <AdminTable label="Student documents" rows={rows} onOpen={(r) => setSel(r.id)} empty="Nothing to check." columns={[
        { key: "n", label: "Student", render: (r) => <span className="flex items-center gap-3"><InitialsAvatar name={r.name} size="sm" /><span><span className="block font-semibold">{r.name}</span><span className="text-xs text-muted-foreground">{r.university}</span></span></span> },
        { key: "s", label: "Why it is here", render: (r) => <span><Badge variant={r.source === "Random sample" ? "status-neutral" : "status-waiting"}>{r.source}</Badge><span className="mt-1 block text-xs text-muted-foreground">{r.reason}</span></span> },
        { key: "d", label: "Document", render: (r) => <span className="text-muted-foreground">{r.document}</span> },
        { key: "w", label: "Waiting", render: (r) => r.status === "Pending" ? <Waiting at={r.at} /> : <Badge variant={r.status === "Approved" ? "status-positive" : "status-negative"}>{r.status}</Badge> },
      ]} />
      <SidePanel open={!!d} onOpenChange={(o) => !o && setSel("")} title={d?.name} subtitle={d && <>{d.university} · {d.document} · {fmtDateTime(d.at)}</>}
        footer={d?.status === "Pending" && <Button onClick={() => setDeciding(true)}>Decide</Button>}>
        {d && <>
          {d.checks.length > 0 && <PanelSection title="Automatic checks">
            <ul className="space-y-1.5 text-sm">{d.checks.map((c) => (
              <li key={c.label} className="flex items-center justify-between gap-3"><span>{c.label}</span>
                <Badge variant={c.ok === true ? "status-positive" : c.ok === false ? "status-negative" : "status-waiting"}>{c.ok === true ? "Pass" : c.ok === false ? "Fail" : "Unclear"}</Badge></li>))}</ul>
          </PanelSection>}
          <PanelSection title="Document"><button type="button" onClick={() => d.documentUrl ? window.open(d.documentUrl, "_blank", "noopener") : window.alert(d.documentUrl === null ? "The file can't be opened: file storage isn't set up on this server." : `${d.document} preview`)} className="flex w-full items-center gap-2 rounded-md border border-card-border px-3 py-2 text-sm"><FileText className="size-4 text-muted-foreground" />Open {d.document}</button></PanelSection>
          {d.decision && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>{d.status}:</b> {d.decision}</p>}
        </>}
      </SidePanel>
      {d && <DecisionDialog open={deciding} onOpenChange={setDeciding} title={`${d.name}: ${d.document}`}
        options={[{ key: "Approved", label: "Approve", hint: "The student gets the Verified student badge for this semester." }, { key: "Rejected", label: "Reject", tone: "danger", hint: "The student sees the reason and can upload again." }]}
        presets={["Name and semester match.", "The document looks edited.", "Not a current-semester document."]}
        onConfirm={(k, r) => decideStudentDoc(d.id, k as "Approved" | "Rejected", r)} />}
    </div>
  );
}
