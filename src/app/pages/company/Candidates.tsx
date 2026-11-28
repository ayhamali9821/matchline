import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { ExternalLink, GitCompareArrows, X } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { PageTabs, ResultsLine, ToolbarBox } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { NextActions, WaitingTag, fmtAt, roleTitle } from "../../components/company/HiringActions";
import { COMPANY_ROLES, candidateById, setEntryNotes, useHiring, type Entry } from "../../data/hiring";
import { OPPORTUNITIES, MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";

// Candidates, owner's pick option C: list on the left, the selected student's full fit on
// the right. Compare two students side by side. Match broken into Tech, Behaviour, Culture.

type Chip = "m80" | "new" | "short" | "closed";
const STAGE_BADGE: Record<string, "status-neutral" | "status-progress" | "status-positive" | "status-negative"> = {
  Applied: "status-neutral", Shortlisted: "status-progress", Interview: "status-progress", Matched: "status-positive", "In Training": "status-positive", Rejected: "status-negative",
};

function Breakdown({ e }: { e: Entry }) {
  return (
    <dl className="grid grid-cols-3 gap-2">
      {([["Tech", e.breakdown.tech], ["Behaviour", e.breakdown.behavior], ["Culture", e.breakdown.culture]] as const).map(([l, v]) => (
        <div key={l} className="rounded-md bg-muted p-2.5">
          <dt className="text-xs text-muted-foreground">{l}</dt>
          <dd className="text-lg font-bold tabular-nums">{v}%</dd>
          <div className="mt-1 h-1 rounded-full bg-divider"><div className="h-full rounded-full bg-signal" style={{ width: `${v}%` }} /></div>
        </div>
      ))}
    </dl>
  );
}

function Detail({ e }: { e: Entry }) {
  const c = candidateById(e.candidateId);
  const opp = OPPORTUNITIES.find((o) => o.id === e.opportunityId)!;
  const required = [...opp.matchDetails.strong, ...opp.matchDetails.missing].map((s) => s.toLowerCase());
  return (
    <section className="space-y-5 rounded-lg border border-card-border bg-card p-6 shadow-soft">
      <div className="flex flex-wrap items-start gap-4">
        <InitialsAvatar name={c.name} className="size-14" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">{c.name}</h2>
          <p className="text-sm text-muted-foreground">{c.major}, {c.university} · Graduates {c.year} · {c.available ? "Available now" : "In training"}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2"><Badge variant={STAGE_BADGE[e.stage]}>{e.stage}</Badge><WaitingTag e={e} /></div>
        </div>
        <MatchScore score={e.match} variant="pill" />
      </div>
      <Breakdown e={e} />
      {e.interview && <p className="rounded-md bg-signal-tint px-3 py-2 text-sm font-medium text-signal">Interview {e.interview.done ? "done" : ""} {fmtAt(e.interview.at)} · {e.interview.mode}</p>}
      <section>
        <h3 className="mb-2 text-sm font-semibold">Skills and proof</h3>
        <ul className="space-y-2">
          {c.skills.map((s) => (
            <li key={s.name} className="rounded-md border border-card-border p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{s.name}{required.includes(s.name.toLowerCase()) && <span className="ml-2 rounded-sm bg-signal-tint px-1.5 text-xs text-signal">Required</span>}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{s.level}/10{s.level >= 8 && " · Advanced"}</span>
              </div>
              {s.achievement && <p className="mt-1 text-muted-foreground">{s.achievement}</p>}
              {s.project && <a href={`https://${s.project}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs underline underline-offset-2">{s.project}<ExternalLink className="size-3" /></a>}
            </li>
          ))}
        </ul>
        {opp.matchDetails.missing.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Missing for this role: {opp.matchDetails.missing.filter((m) => !c.skills.some((s) => s.name === m)).join(", ") || "none"}</p>}
      </section>
      <section>
        <h3 className="mb-2 text-sm font-semibold">Behavioural traits</h3>
        <div className="flex flex-wrap gap-2">{c.traits.map((t) => <span key={t.name} className="rounded-full bg-muted px-3 py-1 text-sm">{t.name} <span className="text-muted-foreground">{t.level}/5</span></span>)}</div>
      </section>
      <label className="block text-sm">
        <span className="mb-1 flex justify-between font-semibold">Team notes <span className="font-normal text-muted-foreground">Only your company sees these</span></span>
        <textarea rows={2} value={e.notes ?? ""} onChange={(ev) => setEntryNotes(e.id, ev.target.value)} placeholder="Questions for the interview, first impressions…" className="w-full rounded-md border border-input bg-card px-3 py-2" />
      </label>
      <div className="border-t border-divider pt-4"><NextActions e={e} size="md" /></div>
    </section>
  );
}

export function CompanyCandidates() {
  const [params, setParams] = useSearchParams();
  const { entries } = useHiring();
  const role = COMPANY_ROLES.includes(params.get("role") ?? "") ? params.get("role")! : COMPANY_ROLES[0];
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<Chip[]>([]);
  const [sort, setSort] = useState<"match" | "new">("match");
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const forRole = entries.filter((e) => e.opportunityId === role);
  const q = search.trim().toLowerCase();
  const base = forRole.filter((e) => { const c = candidateById(e.candidateId); return !q || [c.name, c.university, c.major, ...c.skills.map((s) => s.name)].join(" ").toLowerCase().includes(q); });
  const TEST: Record<Chip, (e: Entry) => boolean> = {
    m80: (e) => e.match >= 80, new: (e) => daysBetween(e.appliedAt, MOCK_TODAY) <= 6,
    short: (e) => e.stage === "Shortlisted", closed: (e) => e.stage === "Rejected",
  };
  const pass = (e: Entry, ks: Chip[]) => (ks.includes("closed") ? true : e.stage !== "Rejected") && ks.every((k) => TEST[k](e));
  const list = base.filter((e) => pass(e, chips)).sort((a, b) => (sort === "match" ? b.match - a.match : b.appliedAt.localeCompare(a.appliedAt)));
  const selId = params.get("c");
  const selected = list.find((e) => e.id === selId) ?? list[0];
  const chipList = ([["m80", "Match 80%+"], ["new", "New this week"], ["short", "Shortlisted"], ["closed", "Show rejected"]] as [Chip, string][])
    .map(([k, l]) => ({ key: k, label: l, count: base.filter((e) => pass(e, chips.includes(k) ? chips : [...chips, k])).length }));
  const select = (id: string) => { const n = new URLSearchParams(params); n.set("role", role); n.set("c", id); setParams(n, { replace: true }); };
  const toggleCompare = (id: string) => setCompare((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));
  const cmp = compare.map((id) => entries.find((e) => e.id === id)!).filter(Boolean);

  return (
    <div className="space-y-5">
      <PageTabs label="Roles" value={role}
        tabs={COMPANY_ROLES.map((id) => ({ id, label: roleTitle(id), count: entries.filter((e) => e.opportunityId === id && e.stage !== "Rejected").length }))}
        onChange={(id) => { setParams({ role: id }); setCompare([]); }} />
      <ToolbarBox search={search} onSearch={setSearch} searchLabel="Search candidates" placeholder="Search by name, school or skill"
        sort={sort} sorts={[{ key: "match", label: "Best match" }, { key: "new", label: "Newest" }]} onSort={setSort}
        chips={chipList} active={chips} onToggle={(k) => setChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))} />
      {list.length > 0 && <ResultsLine shown={list.length} total={forRole.length} noun="candidates" extra={`for ${roleTitle(role)}`} />}

      {list.length === 0 ? (
        <div className="rounded-lg border border-card-border bg-card px-6 py-12 text-center shadow-soft">
          <h2 className="text-lg font-semibold">No candidates match</h2>
          <Button variant="secondary" className="mt-4" onClick={() => { setChips([]); setSearch(""); }}>Clear filters</Button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <ul className="h-fit divide-y divide-divider overflow-hidden rounded-lg border border-card-border bg-card shadow-soft lg:sticky lg:top-20">
            {list.map((e) => {
              const c = candidateById(e.candidateId);
              const on = selected?.id === e.id;
              return (
                <li key={e.id} className={cn("flex items-center gap-2 pr-2", on && "bg-signal-tint")}>
                  <button type="button" onClick={() => select(e.id)} aria-current={on || undefined} className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left">
                    <InitialsAvatar name={c.name} size="sm" className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{c.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{e.stage} · {c.university}</span>
                    </span>
                    <span className={cn("text-lg font-bold tabular-nums", e.match >= 70 && "text-signal")}>{e.match}%</span>
                  </button>
                  <button type="button" onClick={() => toggleCompare(e.id)} aria-pressed={compare.includes(e.id)} aria-label={`Compare ${c.name}`} title="Compare"
                    className={cn("grid size-8 shrink-0 place-items-center rounded-md", compare.includes(e.id) ? "bg-signal text-on-signal" : "text-muted-foreground hover:bg-quiet-hover")}>
                    <GitCompareArrows className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
          {selected && <Detail e={selected} />}
        </div>
      )}

      {cmp.length > 0 && (
        <div role="region" aria-label="Compare" className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-lg border border-panel-border bg-panel p-3 shadow-soft md:bottom-6">
          <span className="min-w-0 flex-1 truncate text-sm">{cmp.length === 1 ? `Pick one more to compare with ${candidateById(cmp[0].candidateId).name}` : `${candidateById(cmp[0].candidateId).name} and ${candidateById(cmp[1].candidateId).name}`}</span>
          <Button variant="quiet" size="sm" onClick={() => setCompare([])}>Clear</Button>
          <Button size="sm" disabled={cmp.length < 2} onClick={() => setCompareOpen(true)}>Compare</Button>
        </div>
      )}
      <CenterDialog open={compareOpen && cmp.length === 2} onOpenChange={setCompareOpen} title="Compare candidates" width="max-w-3xl">
        {cmp.length === 2 && (
          <table className="w-full table-fixed text-sm">
            <thead><tr><th className="w-28" />{cmp.map((e) => <th key={e.id} className="px-3 pb-3 text-left font-normal"><span className="flex items-start justify-between gap-2"><span className="font-semibold">{candidateById(e.candidateId).name}</span><button type="button" aria-label="Remove" onClick={() => toggleCompare(e.id)} className="text-muted-foreground"><X className="size-3.5" /></button></span><MatchScore score={e.match} variant="pill" className="mt-2 inline-block" /></th>)}</tr></thead>
            <tbody>
              {([
                ["Tech", (e: Entry) => e.breakdown.tech, true], ["Behaviour", (e: Entry) => e.breakdown.behavior, true], ["Culture", (e: Entry) => e.breakdown.culture, true],
                ["School", (e: Entry) => `${candidateById(e.candidateId).major}, ${candidateById(e.candidateId).university}`, false],
                ["Skills", (e: Entry) => candidateById(e.candidateId).skills.map((s) => `${s.name} ${s.level}`).join(", "), false],
                ["Traits", (e: Entry) => candidateById(e.candidateId).traits.map((t) => `${t.name} ${t.level}`).join(", "), false],
                ["Stage", (e: Entry) => e.stage, false],
              ] as [string, (e: Entry) => string | number, boolean][]).map(([l, f, num]) => {
                const [a, b] = cmp.map(f);
                return (
                  <tr key={l} className="border-t border-divider">
                    <th scope="row" className="py-2.5 pr-2 text-left font-normal text-muted-foreground">{l}</th>
                    {[a, b].map((v, i) => <td key={i} className={cn("px-3 py-2.5", num && v !== (i ? a : b) && v > (i ? a : b) && "font-semibold text-signal")}>{num ? `${v}%` : v}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </CenterDialog>
    </div>
  );
}
