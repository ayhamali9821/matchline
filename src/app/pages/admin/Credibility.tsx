import React, { useState } from "react";
import { Link } from "react-router";
import { PageTabs, ToolbarBox, ResultsLine } from "../../components/ui/PageToolbar";
import { SidePanel } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { AdminTable, DecisionDialog, PanelSection, Timeline, Waiting, toggleIn, useParam, type DecisionOption } from "../../components/admin/AdminKit";
import { INFO_ONLY, decideFlag, isLate, useAdmin, type Flag, type SkillPoint } from "../../data/admin";

// Trust & credibility (under Waiting for you): only signals the admin decides. Big gap, near lock
// and locked are handled by the system (strikes and locks) and show on the person's page
// (big gaps, strikes, companies that rate everyone lower) plus rating review requests.

type Tab = Flag["target"];
type ChipKey = "Big gap" | "Near lock" | "Locked" | "No-show" | "late";
const TABS: Tab[] = ["Students", "Companies", "Review requests"];

const signalVariant = (s: Flag["signal"]) => s === "Big gap" || s === "Locked" || s === "Rates everyone lower" || s === "No-show" ? "status-negative" : s === "Review request" ? "status-progress" : "status-waiting";

function optionsFor(f: Flag): DecisionOption[] {
  if (f.signal === "No-show") return [{ key: "No action", label: "No action", hint: "For example, the absence had a good reason." }, { key: "Warn", label: "Warn" }, { key: "Send to Reports", label: "Send to Reports", hint: "To decide a suspension there.", tone: "danger" }];
  if (f.target === "Companies") return [{ key: "No action", label: "No action" }, { key: "Warn", label: "Warn the company" }, { key: "Ignore its ratings", label: "Ignore its ratings until reviewed", tone: "danger", hint: "Its ratings stop changing students' levels." }];
  if (f.target === "Review requests") return [{ key: "Keep rating", label: "Keep the rating" }, { key: "Reset rating", label: "Reset the rating", hint: "The company's rating no longer counts for this skill." }];
  return [{ key: "No action", label: "No action" }, { key: "Warn", label: "Warn the student" }, { key: "Lock skill", label: `Lock ${f.skills?.[0]?.name ?? "the skill"} at ${f.skills?.[0]?.verified ?? "the verified level"}`, tone: "danger" }, { key: "Send to Reports", label: "Send to Reports" }];
}

/** Filled bar = verified by companies, black mark = the student's own rating. */
function SkillBars({ skills }: { skills: SkillPoint[] }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm bg-signal" />Verified by companies</span>
        <span className="inline-flex items-center gap-1.5"><span className="inline-block h-3 w-0.5 bg-foreground" />Student's own rating</span>
      </div>
      {skills.map((k) => {
        const max = k.pct ? 100 : 10;
        const fmt = (v: number) => k.pct ? `${v}%` : v;
        return (
          <div key={k.name} className="grid grid-cols-[7.5rem_minmax(0,1fr)_6.5rem] items-center gap-3 text-sm">
            <span className="truncate font-medium">{k.name}</span>
            <span className="relative h-2.5 rounded-full bg-muted" role="img" aria-label={`${k.name}: student ${fmt(k.self)}, verified ${fmt(k.verified)}`}>
              <span className="absolute inset-y-0 left-0 rounded-full bg-signal" style={{ width: `${(k.verified / max) * 100}%` }} />
              <span className="absolute -top-1 h-4.5 w-0.5 bg-foreground" style={{ left: `${(k.self / max) * 100}%`, height: "1.125rem" }} />
            </span>
            <span className="text-xs tabular-nums text-muted-foreground">{fmt(k.self)} / {fmt(k.verified)} · {k.by} co{k.by === 1 ? "" : "s"}</span>
          </div>
        );
      })}
    </div>
  );
}

export function AdminCredibility() {
  const all = useAdmin();
  const a = { ...all, flags: all.flags.filter((f) => !INFO_ONLY.includes(f.signal)) };
  const [sel, setSel] = useParam("f");
  const selected = a.flags.find((x) => x.id === sel);
  const [tabParam, setTab] = useParam("tab", selected?.target ?? "Students");
  const tab = (selected?.target ?? tabParam) as Tab;
  const [chipParam] = useParam("chip");
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<ChipKey[]>(chipParam ? [chipParam as ChipKey] : []);
  const [showClosed, setShowClosed] = useState(false);
  const [deciding, setDeciding] = useState(false);

  const q = search.trim().toLowerCase();
  const inTab = a.flags.filter((f) => f.target === tab);
  const rows = inTab
    .filter((f) => showClosed || f.status === "Open")
    .filter((f) => !q || f.name.toLowerCase().includes(q))
    .filter((f) => chips.length === 0 || chips.some((c) => c === "late" ? isLate(f.at) : f.signal === c))
    .sort((x, y) => x.at.localeCompare(y.at));
  const f = selected;
  const chipList = tab !== "Review requests"
    ? (tab === "Students" ? (["No-show"] as const) : (["No-show"] as const)).map((k) => ({ key: k as ChipKey, label: k, count: inTab.filter((x) => x.status === "Open" && x.signal === k).length }))
    : [];

  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-muted-foreground">Patterns the system caught on its own, and students asking for a rating review. Thresholds come from the Rules page.</p>
      <PageTabs label="Flag groups" value={tab} onChange={(t) => { setTab(t); setSel(""); setChips([]); }}
        tabs={TABS.map((t) => ({ id: t, label: t, count: a.flags.filter((x) => x.target === t && x.status === "Open").length }))} />
      <ToolbarBox search={search} onSearch={setSearch} placeholder="Search by name" inlineChips active={chips} onToggle={(k) => setChips(toggleIn(chips, k))}
        chips={[...chipList, { key: "late" as ChipKey, label: "Over 48 hours", count: inTab.filter((x) => x.status === "Open" && isLate(x.at)).length }]}>
        <label className="inline-flex h-10 items-center gap-2 px-2 text-sm"><input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} className="accent-[var(--signal)]" />Show closed</label>
      </ToolbarBox>
      <ResultsLine shown={rows.length} total={inTab.length} noun="flags" />
      <AdminTable label={tab} rows={rows} onOpen={(x) => setSel(x.id)} empty="No flags here." columns={[
        { key: "n", label: tab === "Companies" ? "Company" : "Student", render: (x) => <span className="flex items-center gap-3"><InitialsAvatar name={x.name} size="sm" /><span><span className="block font-semibold">{x.name}</span><span className="text-xs text-muted-foreground">{x.who}</span></span></span> },
        { key: "s", label: "Signal", render: (x) => <Badge variant={signalVariant(x.signal)}>{x.signal}</Badge> },
        { key: "d", label: "What happened", render: (x) => <span className="text-muted-foreground">{x.detail}</span> },
        { key: "k", label: tab === "Companies" ? "Window" : "Strikes", render: (x) => <span className="tabular-nums">{x.strikes}</span> },
        { key: "w", label: "Last", render: (x) => x.status === "Open" ? <Waiting at={x.at} prefix="" /> : <Badge variant="status-neutral">{x.decision}</Badge> },
      ]} />

      <SidePanel open={!!f} onOpenChange={(o) => !o && setSel("")} width="max-w-xl" title={f?.name}
        subtitle={f && <span className="inline-flex flex-wrap items-center gap-2">{f.who}<Badge variant={signalVariant(f.signal)}>{f.signal}</Badge>{f.target === "Students" && <Badge variant="status-waiting">{f.strikes} strikes</Badge>}</span>}
        leading={f && <InitialsAvatar name={f.name} size="sm" className="size-10" />}
        footer={f?.status === "Open" && <Button onClick={() => setDeciding(true)}>Decide</Button>}>
        {f && <>
          {f.studentNote && <PanelSection title="Student's request"><p className="rounded-md bg-muted p-3 text-sm">{f.studentNote}</p></PanelSection>}
          {f.skills && <PanelSection title="Self-rated vs verified"><SkillBars skills={f.skills} /></PanelSection>}
          <PanelSection title="Timeline"><Timeline items={f.timeline} /></PanelSection>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link to={f.subjectId.startsWith("s") ? `/admin/users?u=${f.subjectId}` : `/admin/users?tab=companies&u=${f.subjectId}`} className="underline underline-offset-2">Open in Users</Link>
            <Link to="/admin/rules#credibility" className="underline underline-offset-2">Credibility rules</Link>
          </div>
          {f.status === "Closed" && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>Decision:</b> {f.decision}</p>}
        </>}
      </SidePanel>
      {f && <DecisionDialog open={deciding} onOpenChange={setDeciding} title={`${f.signal}: ${f.name}`} options={optionsFor(f)} onConfirm={(k, r) => decideFlag(f.id, k, r)} />}
    </div>
  );
}
