import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Bookmark, Download, ExternalLink, GitCompareArrows, Send, X } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { FilterSelect, PageTabs, ResultsLine, ToolbarBox } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { NextActions, WaitingTag, fmtAt, roleTitle } from "../../components/company/HiringActions";
import { CANDIDATES, COMPANY_ROLES, candidateById, inviteToApply, roleMatch, setEntryNotes, toggleSaved, useHiring, type Candidate, type Entry } from "../../data/hiring";
import { downloadCsv } from "../../utils/csv";
import { toast } from "sonner";
import { OPPORTUNITIES, MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";
import { trustExtras } from "../../data/candidateTrust";
import { submitStudentReport } from "../../data/admin";
import { INTERVIEW_VISIBLE } from "../../data/softSkills";
import { useLimit } from "../../data/config";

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
      <p className="rounded-md bg-muted px-3 py-2 text-sm">{e.interview && e.interview.status !== "pending"
        ? <>Contact: <a href={`mailto:${trustExtras(c).email}`} className="underline">{trustExtras(c).email}</a> · {trustExtras(c).phone}</>
        : <span className="text-muted-foreground">Phone and email appear once an interview is booked. Until then, message through Matchline.</span>}</p>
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

// ── Talent search: every student on Matchline, not only applicants ──────────
// Students in training are hidden (training lock). Companies see the public profile only.
function TalentSearch({ saved, invites }: { saved: string[]; invites: { candidateId: string; opportunityId: string }[] }) {
  const { entries } = useHiring();
  const [search, setSearch] = useState("");
  const [against, setAgainst] = useState<string>("best");
  const [chips, setChips] = useState<string[]>([]);
  const [sort, setSort] = useState<"match" | "name" | "year">("match");
  const [more, setMore] = useState({ university: "any", year: "any", skill: "any", minLevel: "any", verifiedOnly: "any", type: "any", verified: "any", soft: "any", softMin: "any" });
  const RESET = { university: "any", year: "any", skill: "any", minLevel: "any", verifiedOnly: "any", type: "any", verified: "any", soft: "any", softMin: "any" };
  const [savedSearches, setSavedSearches] = useState<{ name: string; filters: typeof more; chips: string[]; q: string; alert: boolean }[]>(() => { try { return JSON.parse(localStorage.getItem("matchline-company-saved-searches") ?? "[]"); } catch { return []; } });
  const persist = (v: typeof savedSearches) => { setSavedSearches(v); try { localStorage.setItem("matchline-company-saved-searches", JSON.stringify(v)); } catch { /* storage blocked */ } };
  const maxSaved = useLimit("company.saved_searches_max");
  const [reporting, setReporting] = useState(false), [reportText, setReportText] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [selId, setSelId] = useState<string | null>(null);
  const [inviteRole, setInviteRole] = useState(COMPANY_ROLES[0]);
  const locked = (id: string) => entries.some((e) => e.candidateId === id && e.stage === "In Training");
  // Students who hid their profile from this company or its sector never appear (and we never say so).
  const pool = CANDIDATES.filter((c) => c.available && !locked(c.id) && !trustExtras(c).hiddenFromUs);
  // An applicant keeps the score from their application; everyone else gets the rule-based score.
  const scoreFor = (c: Candidate, r: string) => entries.find((e) => e.candidateId === c.id && e.opportunityId === r)?.match ?? roleMatch(c, r);
  const scoreOf = (c: Candidate) => (against === "best" ? Math.max(...COMPANY_ROLES.map((r) => scoreFor(c, r))) : scoreFor(c, against));
  const bestRole = (c: Candidate) => COMPANY_ROLES.reduce((b, r) => (scoreFor(c, r) > scoreFor(c, b) ? r : b), COMPANY_ROLES[0]);
  const applied = (c: Candidate) => entries.some((e) => e.candidateId === c.id && COMPANY_ROLES.includes(e.opportunityId));
  const TEST: Record<string, (c: Candidate) => boolean> = {
    m80: (c) => scoreOf(c) >= 80, notApplied: (c) => !applied(c), applied, saved: (c) => saved.includes(c.id), invited: (c) => invites.some((i) => i.candidateId === c.id),
  };
  const uniq = (xs: (string | number)[]) => Array.from(new Set(xs.map(String))).sort();
  const q = search.trim().toLowerCase();
  const base = pool.filter((c) => (!q || [c.name, c.university, c.major, ...c.skills.map((s) => s.name), ...c.interests].join(" ").toLowerCase().includes(q))
    && (more.university === "any" || c.university === more.university) && (more.year === "any" || String(c.year) === more.year)
    && (more.skill === "any" || c.skills.some((s) => s.name === more.skill && (more.minLevel === "any" || s.level >= Number(more.minLevel)) && (more.verifiedOnly === "any" || !!trustExtras(c).verifiedSkills[s.name])))
    && (more.type === "any" || trustExtras(c).type === more.type) && (more.verified === "any" || trustExtras(c).verifiedStudent)
    && (more.soft === "any" || (trustExtras(c).soft[more.soft] ?? 0) >= (more.softMin === "any" ? 0 : Number(more.softMin))));
  const list = base.filter((c) => chips.every((k) => TEST[k](c)))
    .sort((a, b) => (sort === "match" ? scoreOf(b) - scoreOf(a) : sort === "name" ? a.name.localeCompare(b.name) : a.year - b.year));
  const chipList = ([["m80", "Match 80%+"], ["notApplied", "Has not applied"], ["applied", "Applied to you"], ["saved", "Saved"], ["invited", "Invited"]] as [string, string][])
    .map(([k, l]) => ({ key: k, label: l, count: base.filter((c) => (chips.includes(k) ? chips : [...chips, k]).every((x) => TEST[x](c))).length }));
  const sel = list.find((c) => c.id === selId) ?? list[0];
  const moreCount = Object.values(more).filter((v) => v !== "any").length;
  const exportCsv = () => downloadCsv(`students-${MOCK_TODAY}.csv`, ["Name", "University", "Major", "Graduates", "Match %", "Match against", "Top skills", "Applied to you"],
    list.map((c) => [c.name, c.university, c.major, c.year, scoreOf(c), against === "best" ? roleTitle(bestRole(c)) : roleTitle(against), c.skills.map((s) => `${s.name} ${s.level}/10`).join("; "), applied(c) ? "Yes" : "No"]));

  return (
    <>
      <ToolbarBox search={search} onSearch={setSearch} searchLabel="Search all students" placeholder="Search by name, school, skill or interest"
        sort={sort} sorts={[{ key: "match", label: "Best match" }, { key: "name", label: "Name A to Z" }, { key: "year", label: "Graduates soonest" }]} onSort={setSort}
        chips={chipList} active={chips} onToggle={(k) => setChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}
        filterCount={moreCount} filtersOpen={moreOpen} onFiltersOpen={setMoreOpen}
        panel={<>
          <FilterSelect label="University" value={more.university} options={[["any", "Any"], ...uniq(pool.map((c) => c.university)).map((v) => [v, v] as [string, string])]} onChange={(v) => setMore((m) => ({ ...m, university: v }))} />
          <FilterSelect label="Graduates" value={more.year} options={[["any", "Any"], ...uniq(pool.map((c) => c.year)).map((v) => [v, v] as [string, string])]} onChange={(v) => setMore((m) => ({ ...m, year: v }))} />
          <FilterSelect label="Has skill" value={more.skill} options={[["any", "Any"], ...uniq(pool.flatMap((c) => c.skills.map((s) => s.name))).map((v) => [v, v] as [string, string])]} onChange={(v) => setMore((m) => ({ ...m, skill: v }))} />
          {more.skill !== "any" && <FilterSelect label="Level at least" value={more.minLevel} options={[["any", "Any"], ...["4", "5", "6", "7", "8"].map((v) => [v, v] as [string, string])]} onChange={(v) => setMore((m) => ({ ...m, minLevel: v }))} />}
          {more.skill !== "any" && <FilterSelect label="Level" value={more.verifiedOnly} options={[["any", "Self-rated or verified"], ["yes", "Verified only"]]} onChange={(v) => setMore((m) => ({ ...m, verifiedOnly: v }))} />}
          <FilterSelect label="Soft skill" value={more.soft} options={[["any", "Any"], ...INTERVIEW_VISIBLE.map((v) => [v, v] as [string, string])]} onChange={(v) => setMore((m) => ({ ...m, soft: v }))} />
          {more.soft !== "any" && <FilterSelect label="At least" value={more.softMin} options={[["any", "Any"], ...["60", "70", "80"].map((v) => [v, `${v}%`] as [string, string])]} onChange={(v) => setMore((m) => ({ ...m, softMin: v }))} />}
          <FilterSelect label="Type" value={more.type} options={[["any", "Any"], ["University student", "University student"], ["Recent graduate", "Recent graduate"], ["Course learner", "Course or bootcamp"], ["Career switcher", "Career switcher"]]} onChange={(v) => setMore((m) => ({ ...m, type: v }))} />
          <FilterSelect label="Verified student" value={more.verified} options={[["any", "Any"], ["yes", "Only verified"]]} onChange={(v) => setMore((m) => ({ ...m, verified: v }))} />
          {moreCount > 0 && <Button variant="quiet" size="sm" className="h-9" onClick={() => setMore(RESET)}>Reset</Button>}
        </>}>
        <label className="mr-1 inline-flex h-10 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm">
          <span className="text-muted-foreground">Match against</span>
          <select value={against} onChange={(e) => setAgainst(e.target.value)} className="border-0 bg-card p-0 font-medium outline-none">
            <option value="best">Best of my roles</option>{COMPANY_ROLES.map((r) => <option key={r} value={r}>{roleTitle(r)}</option>)}
          </select>
        </label>
        <button type="button" onClick={exportCsv} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export</button>
      </ToolbarBox>
      <ResultsLine shown={list.length} total={pool.length} noun="students" extra="in training are hidden" />
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
        {savedSearches.map((x, i) => (
          <span key={x.name} className="inline-flex items-center gap-1 rounded-full bg-muted pl-3">
            <button type="button" onClick={() => { setMore(x.filters); setChips(x.chips); setSearch(x.q); }} className="py-1">{x.name}</button>
            <button type="button" aria-pressed={x.alert} title="Tell me about new students that match" onClick={() => persist(savedSearches.map((y, j) => (j === i ? { ...y, alert: !y.alert } : y)))} className={cn("rounded-full px-2 py-1 text-xs", x.alert ? "text-signal" : "text-muted-foreground")}>{x.alert ? "Alerts on" : "Alerts off"}</button>
            <button type="button" aria-label={`Delete ${x.name}`} onClick={() => persist(savedSearches.filter((_, j) => j !== i))} className="grid size-6 place-items-center rounded-full hover:bg-quiet-hover"><X className="size-3.5" /></button>
          </span>
        ))}
        <button type="button" disabled={savedSearches.length >= maxSaved} onClick={() => { const name = window.prompt("Name this search", search || "My search"); if (name) { persist([...savedSearches, { name, filters: more, chips, q: search, alert: true }]); toast.success("Search saved. We'll tell you about new students that match."); } }}
          className="rounded-full border border-input px-3 py-1 hover:bg-quiet-hover disabled:opacity-50">{savedSearches.length >= maxSaved ? `Saved searches: ${maxSaved} max` : "Save this search"}</button>
      </div>
      {list.length === 0 ? (
        <div className="rounded-lg border border-card-border bg-card px-6 py-12 text-center shadow-soft"><h2 className="text-lg font-semibold">No students match</h2>
          <Button variant="secondary" className="mt-4" onClick={() => { setChips([]); setSearch(""); setMore(RESET); }}>Clear filters</Button></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <ul className="h-fit divide-y divide-divider overflow-hidden rounded-lg border border-card-border bg-card shadow-soft lg:sticky lg:top-20">
            {list.map((c) => {
              const on = sel?.id === c.id; const sc = scoreOf(c);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => { setSelId(c.id); setInviteRole(bestRole(c)); }} aria-current={on || undefined} className={cn("flex w-full items-center gap-3 p-3 text-left", on && "bg-signal-tint")}>
                    <InitialsAvatar name={c.name} size="sm" className="size-9" />
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.name}{saved.includes(c.id) && <Bookmark className="ml-1 inline size-3.5 text-signal" aria-label="Saved" />}</span>
                      <span className="block truncate text-xs text-muted-foreground">{trustExtras(c).verifiedStudent ? "Verified student · " : `${trustExtras(c).type} · `}{applied(c) ? "Applied to you" : "Not applied"}</span></span>
                    <span className={cn("text-lg font-bold tabular-nums", sc >= 70 && "text-signal")}>{sc}%</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {sel && (() => {
            const target = against === "best" ? bestRole(sel) : against;
            const invited = invites.some((i) => i.candidateId === sel.id && i.opportunityId === inviteRole);
            const req = [...(OPPORTUNITIES.find((o) => o.id === target)?.matchDetails.strong ?? []), ...(OPPORTUNITIES.find((o) => o.id === target)?.matchDetails.missing ?? [])].map((x) => x.toLowerCase());
            return (
              <section className="space-y-5 rounded-lg border border-card-border bg-card p-6 shadow-soft">
                <div className="flex flex-wrap items-start gap-4">
                  <InitialsAvatar name={sel.name} className="size-14" />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-semibold">{sel.name}</h2>
                    <p className="text-sm text-muted-foreground">{sel.major}, {sel.university} · Graduates {sel.year} · Available now</p>
                    <p className="mt-1 text-sm">Best fit: <span className="font-medium">{roleTitle(target)}</span>{applied(sel) && <span className="ml-2 rounded-sm bg-muted px-1.5 text-xs">Applied to you</span>}</p>
                  </div>
                  <MatchScore score={scoreOf(sel)} variant="pill" />
                </div>
                <section>
                  <h3 className="mb-2 text-sm font-semibold">Skills and proof</h3>
                  <ul className="space-y-2">{sel.skills.map((s) => (
                    <li key={s.name} className="rounded-md border border-card-border p-3 text-sm">
                      <div className="flex items-center justify-between"><span className="font-medium">{s.name}{trustExtras(sel).verifiedSkills[s.name] ? <span className="ml-2 rounded-sm bg-signal-tint px-1.5 text-xs text-signal">Verified by {trustExtras(sel).verifiedSkills[s.name]}</span> : <span className="ml-2 rounded-sm bg-muted px-1.5 text-xs text-muted-foreground">Self-rated</span>}{req.includes(s.name.toLowerCase()) && <span className="ml-2 rounded-sm bg-signal-tint px-1.5 text-xs text-signal">Needed for this role</span>}</span><span className="text-xs text-muted-foreground">{s.level}/10</span></div>
                      {s.achievement && <p className="mt-1 text-muted-foreground">{s.achievement}</p>}
                      {s.project && <a href={`https://${s.project}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs underline underline-offset-2">{s.project}<ExternalLink className="size-3" /></a>}
                    </li>))}</ul>
                </section>
                <section><h3 className="mb-2 text-sm font-semibold">Soft skills seen in interviews</h3>
                  <div className="flex flex-wrap gap-2">{Object.entries(trustExtras(sel).soft).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => <span key={k} className="rounded-full bg-muted px-3 py-1 text-sm">{k} <span className="text-muted-foreground">{v}%</span></span>)}</div></section>
                <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">{trustExtras(sel).type}{trustExtras(sel).verifiedStudent && " · Verified student"} · {trustExtras(sel).city} · {trustExtras(sel).mode}. Phone and email appear once an interview is booked; until then, message through Matchline.</p>
                <section><h3 className="mb-2 text-sm font-semibold">Behavioural traits and interests</h3>
                  <div className="flex flex-wrap gap-2">{sel.traits.map((t) => <span key={t.name} className="rounded-full bg-muted px-3 py-1 text-sm">{t.name} <span className="text-muted-foreground">{t.level}/5</span></span>)}
                    {sel.interests.map((i) => <span key={i} className="rounded-full border border-card-border px-3 py-1 text-sm">{i}</span>)}</div></section>
                <div className="flex flex-wrap items-center gap-2 border-t border-divider pt-4">
                  <Button variant="quiet" onClick={() => { setReporting(true); setReportText(""); }}>Report</Button>
                  <Button variant="secondary" aria-pressed={saved.includes(sel.id)} onClick={() => { toggleSaved(sel.id); toast(saved.includes(sel.id) ? "Removed from saved" : `${sel.name} saved`); }}>
                    <Bookmark className="size-4" />{saved.includes(sel.id) ? "Saved" : "Save"}</Button>
                  <span className="ml-auto flex flex-wrap items-center gap-2">
                    <select aria-label="Role to invite to" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="h-10 rounded-md border border-input bg-card px-3 text-sm">
                      {COMPANY_ROLES.map((r) => <option key={r} value={r}>{roleTitle(r)}</option>)}</select>
                    <Button disabled={invited || entries.some((e) => e.candidateId === sel.id && e.opportunityId === inviteRole)}
                      onClick={() => { inviteToApply(sel.id, inviteRole); toast.success(`${sel.name} was invited to apply for ${roleTitle(inviteRole)}.`); }}>
                      <Send className="size-4" />{entries.some((e) => e.candidateId === sel.id && e.opportunityId === inviteRole) ? "Already applied" : invited ? "Invited" : "Invite to apply"}</Button>
                  </span>
                </div>
              </section>
            );
          })()}
        </div>
      )}
      <CenterDialog open={reporting} onOpenChange={setReporting} title={sel ? `Report ${sel.name}` : "Report"}
        footer={<><Button variant="quiet" onClick={() => setReporting(false)}>Cancel</Button><Button variant="danger" disabled={reportText.trim().length < 20} onClick={() => { submitStudentReport("c1", "Stellar Cloud", sel!.id, sel!.name, reportText.trim()); setReporting(false); toast.success("Sent to the Matchline team. They'll tell you the outcome."); }}>Send report</Button></>}>
        <p className="mb-2 text-muted-foreground">For fake profile details, abusive messages or no-shows. The student is told a report was reviewed, not who sent it.</p>
        <textarea value={reportText} onChange={(e) => setReportText(e.target.value)} rows={4} aria-label="What happened" placeholder="What happened? At least 20 characters." className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" />
      </CenterDialog>
    </>
  );
}

export function CompanyCandidates() {
  const [params, setParams] = useSearchParams();
  const { entries } = useHiring();
  // Two tabs: every student on Matchline, or only people who applied to this company.
  // Inside Applicants, a Role menu narrows to one of the company's roles.
  const role = COMPANY_ROLES.includes(params.get("role") ?? "") ? params.get("role")! : "any";
  const tab: "all" | "applicants" = params.get("tab") === "applicants" || role !== "any" ? "applicants" : "all";
  const hiring = useHiring();
  const talentCount = CANDIDATES.filter((c) => c.available && !entries.some((e) => e.candidateId === c.id && e.stage === "In Training")).length;
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<Chip[]>([]);
  const [sort, setSort] = useState<"match" | "new">("match");
  const [compare, setCompare] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const forRole = entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId) && (role === "any" || e.opportunityId === role));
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
  const select = (id: string) => { const n = new URLSearchParams(params); n.set("tab", "applicants"); n.set("c", id); setParams(n, { replace: true }); };
  const setRole = (r: string) => { const n = new URLSearchParams({ tab: "applicants" }); if (r !== "any") n.set("role", r); setParams(n, { replace: true }); };
  const toggleCompare = (id: string) => setCompare((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]));
  const cmp = compare.map((id) => entries.find((e) => e.id === id)!).filter(Boolean);

  return (
    <div className="space-y-5">
      <PageTabs label="Candidates" value={tab}
        tabs={[{ id: "all", label: "All students", count: talentCount }, { id: "applicants", label: "Applicants", count: entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId) && e.stage !== "Rejected").length }]}
        onChange={(id) => { setParams(id === "all" ? {} : { tab: "applicants" }); setCompare([]); }} />
      {tab === "all" ? <TalentSearch saved={hiring.saved} invites={hiring.invites} /> : <>
      <ToolbarBox search={search} onSearch={setSearch} searchLabel="Search candidates" placeholder="Search by name, school or skill"
        sort={sort} sorts={[{ key: "match", label: "Best match" }, { key: "new", label: "Newest" }]} onSort={setSort}
        chips={chipList} active={chips} onToggle={(k) => setChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}>
        <label className="mr-1 inline-flex h-10 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm">
          <span className="text-muted-foreground">Role</span>
          <select value={role} onChange={(e) => setRole(e.target.value)} className="border-0 bg-card p-0 font-medium outline-none">
            <option value="any">All my roles</option>{COMPANY_ROLES.map((r) => <option key={r} value={r}>{roleTitle(r)} ({entries.filter((e) => e.opportunityId === r && e.stage !== "Rejected").length})</option>)}
          </select>
        </label>
        <button type="button" onClick={() => downloadCsv(`applicants-${role}-${MOCK_TODAY}.csv`, ["Name", "University", "Role", "Stage", "Match %", "Tech %", "Behaviour %", "Culture %", "Applied"],
          list.map((e) => { const c = candidateById(e.candidateId); return [c.name, c.university, roleTitle(e.opportunityId), e.stage, e.match, e.breakdown.tech, e.breakdown.behavior, e.breakdown.culture, e.appliedAt]; }))}
          className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export</button>
      </ToolbarBox>
      {list.length > 0 && <ResultsLine shown={list.length} total={forRole.length} noun="candidates" extra={role === "any" ? "across all your roles" : `for ${roleTitle(role)}`} />}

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
                      <span className="block truncate text-xs text-muted-foreground">{e.stage} · {role === "any" ? roleTitle(e.opportunityId) : c.university}</span>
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

      </>}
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
