import React, { useState } from "react";
import { Link } from "react-router";
import { ExternalLink } from "lucide-react";
import { PageTabs, ToolbarBox, ResultsLine } from "../../components/ui/PageToolbar";
import { SidePanel } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { AdminTable, DecisionDialog, Facts, PanelSection, Waiting, fmtDateTime, toggleIn, useParam, type DecisionOption } from "../../components/admin/AdminKit";
import { decideReport, isLate, useAdmin, type Report, type ReportKind, adminApiMode } from "../../data/admin";

// Reports (plan section 5): feedback disputes, behaviour reports, and "Evidence not valid"
// cases from companies with the students' appeals. Both sides are told the decision.

const TABS: ReportKind[] = ["Feedback disputes", "Company reports", "Student reports", "Evidence"];

function optionsFor(r: Report): DecisionOption[] {
  // API mode: the backend can keep or hide a review, not edit its text.
  if (r.kind === "Feedback disputes" && adminApiMode()) return [{ key: "Keep", label: "Keep the feedback", hint: "It stays as it is." }, { key: "Hide", label: "Hide it", tone: "danger", hint: "The student sees why." }];
  if (r.kind === "Feedback disputes") return [{ key: "Keep", label: "Keep the feedback", hint: "It stays as it is." }, { key: "Edit", label: "Edit it", hint: "Remove the part that breaks the rules; the card shows \"Edited by Matchline\"." }, { key: "Hide", label: "Hide it", tone: "danger" }];
  if (r.kind === "Evidence" && r.appeal) return [{ key: "Reverse", label: "Accept the appeal", hint: "The skill level comes back and the strike is removed." }, { key: "Keep", label: "Keep the decision", tone: "danger" }];
  if (r.kind === "Evidence") return [{ key: "Confirm", label: "Confirm: evidence not valid", tone: "danger", hint: "The backend lowers the skill. The student can appeal." }, { key: "Dismiss", label: "Dismiss", hint: "The evidence stays and nothing changes." }];
  return [{ key: "Dismiss", label: "Dismiss" }, { key: "Warn", label: "Warn" }, { key: "Suspend", label: "Suspend", tone: "danger" }];
}
const decisionVariant = (d?: string) => d === "Suspend" || d === "Hide" || d === "Confirm" ? "status-negative" : d === "Warn" || d === "Edit" ? "status-waiting" : "status-neutral";

export function AdminReports() {
  const a = useAdmin();
  const [tab, setTab] = useParam("tab", "Feedback disputes");
  const [sel, setSel] = useParam("r");
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<("open" | "late")[]>(["open"]);
  const [deciding, setDeciding] = useState(false);

  const q = search.trim().toLowerCase();
  const inTab = a.reports.filter((r) => r.kind === tab);
  const rows = inTab
    .filter((r) => (!chips.includes("open") || r.status === "Open") && (!chips.includes("late") || (r.status === "Open" && isLate(r.at))))
    .filter((r) => !q || [r.from, r.against, r.text].some((x) => x.toLowerCase().includes(q)))
    .sort((x, y) => x.at.localeCompare(y.at));
  const r = a.reports.find((x) => x.id === sel);
  const profile = (id: string) => id.startsWith("s") ? `/admin/users?u=${id}` : `/admin/users?tab=companies&u=${id}`;

  return (
    <div className="space-y-5">
      <PageTabs label="Report types" value={tab as ReportKind} onChange={(t) => { setTab(t); setSel(""); }}
        tabs={TABS.map((t) => ({ id: t, label: t, count: a.reports.filter((x) => x.kind === t && x.status === "Open").length }))} />
      <ToolbarBox search={search} onSearch={setSearch} placeholder="Search names or text" inlineChips active={chips} onToggle={(k) => setChips(toggleIn(chips, k))}
        chips={[{ key: "open", label: "Open only", count: inTab.filter((x) => x.status === "Open").length }, { key: "late", label: "Over 48 hours", count: inTab.filter((x) => x.status === "Open" && isLate(x.at)).length }]} />
      <ResultsLine shown={rows.length} total={inTab.length} noun="reports" />
      <AdminTable label={tab} rows={rows} onOpen={(x) => setSel(x.id)} empty="No reports here." columns={[
        { key: "t", label: "Type", render: (x) => <Badge variant={x.appeal ? "status-progress" : "status-neutral"}>{x.sub}</Badge> },
        { key: "w", label: "From → About", render: (x) => <span><b>{x.from}</b> → <b>{x.against}</b>{x.evidence && <span className="block text-xs text-muted-foreground">{x.evidence.skill} · level {x.evidence.level}</span>}</span> },
        { key: "x", label: "What they said", render: (x) => <span className="line-clamp-2 text-muted-foreground">{x.text}</span> },
        { key: "s", label: "Status", render: (x) => x.status === "Open" ? <Waiting at={x.at} /> : <Badge variant={decisionVariant(x.decision)}>{x.decision}</Badge> },
      ]} />

      <SidePanel open={!!r} onOpenChange={(o) => !o && setSel("")} width="max-w-xl" title={r?.sub} subtitle={r && <>{r.from} → {r.against} · {fmtDateTime(r.at)}</>}
        footer={r?.status === "Open" && <Button onClick={() => setDeciding(true)}>Decide</Button>}>
        {r && <>
          <PanelSection title={r.appeal ? "Student's appeal" : "Report"}><p className="rounded-md bg-muted p-3 text-sm">{r.text}</p></PanelSection>
          {r.quote && <PanelSection title="The feedback in question"><blockquote className="border-l-4 border-divider pl-3 text-sm italic">{r.quote}</blockquote></PanelSection>}
          {r.evidence && (
            <PanelSection title="Evidence">
              <Facts items={[["Skill", `${r.evidence.skill}, claimed level ${r.evidence.level}`], ["Interview", r.evidence.interview], ["Company's reason", r.evidence.companyReason]]} />
              <ul className="mt-3 space-y-1.5">
                {r.evidence.links.map((l) => <li key={l}><a href={`https://${l}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm underline underline-offset-2">{l}<ExternalLink className="size-3.5" /></a></li>)}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">How much the skill drops is set by the backend (repeat cases weigh more). You only confirm or dismiss.</p>
            </PanelSection>
          )}
          <PanelSection title="People">
            <div className="flex flex-wrap gap-4 text-sm">
              <Link to={profile(r.fromId)} className="underline underline-offset-2">{r.from}</Link>
              <Link to={profile(r.againstId)} className="underline underline-offset-2">{r.against}</Link>
              {a.flags.some((f) => f.subjectId === r.againstId) && <Link to={`/admin/credibility?f=${a.flags.find((f) => f.subjectId === r.againstId)!.id}`} className="underline underline-offset-2">Credibility record</Link>}
            </div>
          </PanelSection>
          {r.status === "Closed" && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>{r.decision}:</b> {r.reason}</p>}
        </>}
      </SidePanel>

      {r && <DecisionDialog open={deciding} onOpenChange={setDeciding} title={`${r.sub}: ${r.against}`} options={optionsFor(r)}
        presets={r.kind === "Evidence" ? ["The repository history does not match the student's account.", "The link works and shows the skill."] : undefined}
        onConfirm={(k, reason) => decideReport(r.id, k, reason)} />}
    </div>
  );
}
