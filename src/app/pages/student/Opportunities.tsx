import { getLimit } from "../../data/config";
import { useProfile } from "../../data/studentProfile";
import { currentStudent } from "../../api/studentView";
import { getTaxonomy } from "../../data/taxonomy";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Bookmark, Building2, CheckCircle2, SearchX, X } from "lucide-react";
import { FilterSelect, PageTabs, ResultsLine, ToolbarBox } from "../../components/ui/PageToolbar";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { getCompanyById } from "../../data/companyData";
import { evaluateEligibility, ELIGIBILITY_POLICY } from "../../data/eligibilityPolicy";
import { OPPORTUNITIES, daysLeft, type Opportunity } from "../../data/opportunityDetails";
import { apiEnabled } from "../../api/client";
import { appliedIds, applyTo, hydrateStudentOpportunities } from "../../api/studentData";
import { OpportunityCard } from "./opportunities/OpportunityCard";
import { OpportunityDetails } from "./opportunities/OpportunityDetails";
import { CompareDialog } from "./opportunities/CompareDialog";
import { usePrefs, setPrefs } from "../../data/studentPrefs";
import { toast } from "sonner";

type TabType = "discover" | "saved" | "applied";
type SortKey = "match" | "newest" | "closing";
type FilterKey = string;

// Quick filters (centred row): work model, score, deadline, then the student's own
// registration interests, so the chips change with each student.
const filtersFor = (interests: string[]): { key: FilterKey; label: string; test: (o: Opportunity) => boolean }[] => [
  { key: "remote", label: "Remote", test: (o) => o.workModel === "Remote" },
  { key: "hybrid", label: "Hybrid", test: (o) => o.workModel === "Hybrid" },
  { key: "match70", label: "Match 70%+", test: (o) => o.matchScore >= 70 },
  { key: "closing", label: "Closing this week", test: (o) => daysLeft(o) >= 0 && daysLeft(o) <= 7 },
  ...interests.map((i) => ({ key: `i:${i}`, label: i, test: (o: Opportunity) => o.interests.some((x) => x === i || getTaxonomy().interests.find((t) => t.id === x)?.name === i) })),
];

// Filters panel (drop-downs). No "verified" filter: only verified companies can post.
type More = { duration: string; pay: string; start: string; city: string; hours: string };
const MORE_DEFAULT: More = { duration: "any", pay: "any", start: "any", city: "any", hours: "any" };
const CITIES = Array.from(new Set(OPPORTUNITIES.map((o) => o.city))).sort();
const MORE_FIELDS: { key: keyof More; label: string; options: [string, string][]; test: (o: Opportunity, v: string) => boolean }[] = [
  { key: "duration", label: "Duration", options: [["any", "Any"], ["8", "8 weeks or less"], ["12", "12 weeks or less"], ["16", "16 weeks or less"]], test: (o, v) => o.durationWeeks <= Number(v) },
  { key: "pay", label: "Pay", options: [["any", "Any"], ["paid", "Paid"], ["unpaid", "Unpaid"]], test: (o, v) => (v === "paid" ? o.paid : !o.paid) },
  { key: "start", label: "Start", options: [["any", "Any time"], ["2026-06", "June 2026"], ["2026-07", "July 2026"]], test: (o, v) => o.startDate.startsWith(v) },
  { key: "city", label: "City", options: [["any", "Any"], ...CITIES.map((c) => [c, c] as [string, string])], test: (o, v) => o.city === v },
  { key: "hours", label: "Hours", options: [["any", "Any"], ["Full-time", "Full-time"], ["Part-time", "Part-time"]], test: (o, v) => o.hours === v },
];

const SORTS: Record<SortKey, { label: string; cmp: (a: Opportunity, b: Opportunity) => number }> = {
  match: { label: "Best match", cmp: (a, b) => b.matchScore - a.matchScore },
  newest: { label: "Newest", cmp: (a, b) => b.postedAt.localeCompare(a.postedAt) },
  closing: { label: "Closing soon", cmp: (a, b) => a.deadline.localeCompare(b.deadline) },
};

// Demo values the backend would return: the student's open applications today, each company's
// minimum match, and roles open only to verified university students ("Who can apply").
const OPEN_APPLICATIONS = 6;
const COMPANY_THRESHOLD = 70;
const VERIFIED_ONLY = ["o2"];

export function StudentOpportunities() {
  const student = currentStudent();
  const FILTERS = filtersFor(student.interests);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const companyFilterId = searchParams.get("company");
  const opportunityFilterId = searchParams.get("opportunity");
  const companyFilter = companyFilterId ? getCompanyById(companyFilterId) : null;

  const [activeTab, setActiveTab] = useState<TabType>("discover");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterKey[]>([]);
  const [sort, setSort] = useState<SortKey>("match");
  const [more, setMore] = useState<More>(MORE_DEFAULT);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreCount = (Object.keys(more) as (keyof More)[]).filter((k) => more[k] !== "any").length;
  const [saved, setSaved] = useState<string[]>([]);
  const [applied, setApplied] = useState<string[]>(() => (apiEnabled ? appliedIds : []));

  // Details panel + apply form
  const [selected, setSelected] = useState<Opportunity | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const profile = useProfile();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Opportunity | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  // Compare two roles side by side
  const { compare } = usePrefs();
  const [compareOpen, setCompareOpen] = useState(false);
  const toggleCompare = (o: Opportunity) => setPrefs((p) => {
    if (p.compare.includes(o.id)) return { ...p, compare: p.compare.filter((x) => x !== o.id) };
    if (p.compare.length >= 2) { toast("You can compare two roles. Remove one first."); return p; }
    return { ...p, compare: [...p.compare, o.id] };
  });
  const compareItems = compare.map((id) => OPPORTUNITIES.find((o) => o.id === id)).filter(Boolean) as Opportunity[];

  const isSaved = (id: string) => saved.includes(id);
  const isApplied = (id: string) => applied.includes(id);
  // API mode: the backend decides eligibility when the student applies; the panel always offers Apply.
  const eligibilityFor = (o: Opportunity): ReturnType<typeof evaluateEligibility> => apiEnabled
    ? (isApplied(o.id) ? { status: "already_applied", reasons: [] } as unknown as ReturnType<typeof evaluateEligibility> : { status: "eligible", reasons: [] } as unknown as ReturnType<typeof evaluateEligibility>)
    : evaluateEligibility({
      studentStatus: student.status,
      opportunityStatus: o.status,
      matchScore: o.matchScore,
      alreadyApplied: isApplied(o.id),
      policy: ELIGIBILITY_POLICY,
    });

  const openDetails = (o: Opportunity, trigger?: HTMLElement) => {
    triggerRef.current = trigger ?? null;
    setSelected(o);
    setMessage("");
    setConfirmed(false);
    setSubmitError(null);
    setDetailsOpen(true);
  };

  // Open a specific opportunity from the URL (?opportunity=o1)
  useEffect(() => {
    if (!opportunityFilterId) return;
    const o = OPPORTUNITIES.find((x) => x.id === opportunityFilterId);
    if (o) openDetails(o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opportunityFilterId]);

  const onDetailsOpenChange = (open: boolean) => {
    setDetailsOpen(open);
    if (!open && opportunityFilterId) {
      const next = new URLSearchParams(searchParams);
      next.delete("opportunity");
      setSearchParams(next, { replace: true });
    }
  };

  const toggleSave = (o: Opportunity) =>
    setSaved((prev) => (prev.includes(o.id) ? prev.filter((id) => id !== o.id) : [...prev, o.id]));

  const clearCompanyFilter = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("company");
    setSearchParams(next, { replace: true });
  };

  // Apply rules (plan V2 4c): open-applications limit, verified-only roles, below-threshold note,
  // and a warning when the company is one the student hid from.
  const openLimit = getLimit("student.open_applications_max");
  const openNow = OPEN_APPLICATIONS + applied.length;
  const hidden = (() => { try { return JSON.parse(localStorage.getItem("matchline-student-visibility") ?? "{}") as { hideCompanies?: string[] }; } catch { return {}; } })();
  const applyNotes = (o: Opportunity) => [
    ...(o.matchScore < COMPANY_THRESHOLD ? [`Your match (${o.matchScore}%) is below what this company asked for (${COMPANY_THRESHOLD}%). You can still apply.`] : []),
    ...(hidden.hideCompanies?.includes(o.companyId) ? [`You hid your profile from ${o.companyName}. Applying shows your profile to them for this role only.`] : []),
    ...(VERIFIED_ONLY.includes(o.id) ? [profile.verified ? "This role is open to verified university students only. You're verified." : "This role is open to verified university students only. Verify in Settings to apply."] : []),
  ];
  const submit = async () => {
    if (!selected || submitting) return;
    if (!apiEnabled && openNow >= openLimit) { setSubmitError(`You have ${openNow} open applications, the most allowed is ${openLimit}. Withdraw one or wait for an answer.`); return; }
    if (!apiEnabled && VERIFIED_ONLY.includes(selected.id) && !profile.verified) { setSubmitError("This role is open to verified university students only. Verify in Settings → Verification."); return; }
    const recheck = eligibilityFor(selected);
    if (!apiEnabled && recheck.status !== "eligible") {
      setSubmitError(recheck.status === "already_applied" ? "You have already applied to this role." : recheck.reasons[0] ?? "You can't apply to this role yet.");
      return;
    }
    if (!confirmed) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (apiEnabled) { await applyTo(selected.id, message); void hydrateStudentOpportunities(); }
      else await new Promise<void>((res) => setTimeout(res, 900));
      setApplied((prev) => [...prev, selected.id]);
      setDetailsOpen(false);
      setSuccess(selected);
    } catch (e) {
      setSubmitError(apiEnabled ? (e as Error).message : "Something went wrong and your application was not sent. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const discover = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OPPORTUNITIES.filter((o) => {
      if (companyFilterId && o.companyId !== companyFilterId) return false;
      if (q && !`${o.title} ${o.companyName} ${o.interests.join(" ")} ${o.matchDetails.strong.join(" ")} ${o.matchDetails.missing.join(" ")}`.toLowerCase().includes(q)) return false;
      return MORE_FIELDS.every((f) => more[f.key] === "any" || f.test(o, more[f.key]));
    });
  }, [search, companyFilterId, more]);
  const passes = (o: Opportunity, keys: FilterKey[]) => keys.every((k) => FILTERS.find((f) => f.key === k)!.test(o));
  const discoverList = useMemo(() => discover.filter((o) => passes(o, filters)).sort(SORTS[sort].cmp), [discover, filters, sort]);
  // Each chip shows how many roles you would see with it turned on.
  const chips = FILTERS.map((f) => ({ key: f.key, label: f.label, count: discover.filter((o) => passes(o, filters.includes(f.key) ? filters : [...filters, f.key])).length }));

  const list =
    activeTab === "discover" ? discoverList
    : activeTab === "saved" ? OPPORTUNITIES.filter((o) => isSaved(o.id))
    : OPPORTUNITIES.filter((o) => isApplied(o.id));

  const toggleFilter = (k: FilterKey) => setFilters((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));
  const clearAll = () => { setFilters([]); setSearch(""); setMore(MORE_DEFAULT); };

  const tabs: { id: TabType; label: string; count: number }[] = [
    { id: "discover", label: "Discover", count: OPPORTUNITIES.length },
    { id: "saved", label: "Saved", count: saved.length },
    { id: "applied", label: "Applied", count: applied.length },
  ];

  return (
    <div className="space-y-5">
      {companyFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-quiet-hover px-4 py-3 text-sm">
          <span className="flex min-w-0 items-center gap-2 font-medium"><Building2 className="size-4 shrink-0" />Showing roles from {companyFilter.name}</span>
          <span className="flex items-center gap-2">
            <Button variant="quiet" size="sm" onClick={() => navigate(`/student/companies/${companyFilterId}`)}>View company</Button>
            <Button variant="quiet" size="sm" onClick={clearCompanyFilter} aria-label="Show roles from all companies"><X className="size-4" /></Button>
          </span>
        </div>
      )}

      <PageTabs label="Opportunity lists" tabs={tabs} value={activeTab} onChange={setActiveTab} />

      {activeTab === "discover" && (
        <ToolbarBox
          search={search} onSearch={setSearch} searchLabel="Search opportunities" placeholder="Search by role, company or skill"
          sort={sort} sorts={(Object.keys(SORTS) as SortKey[]).map((k) => ({ key: k, label: SORTS[k].label }))} onSort={setSort}
          chips={chips} active={filters} onToggle={toggleFilter}
          filterCount={moreCount} filtersOpen={moreOpen} onFiltersOpen={setMoreOpen}
          panel={<>
            {MORE_FIELDS.map((f) => (
              <FilterSelect key={f.key} label={f.label} value={more[f.key]} options={f.options} onChange={(v) => setMore((m) => ({ ...m, [f.key]: v }))} />
            ))}
            {moreCount > 0 && <Button variant="quiet" size="sm" className="h-9" onClick={() => setMore(MORE_DEFAULT)}>Reset</Button>}
          </>}
        />
      )}

      {activeTab === "discover" && list.length > 0 && (
        <ResultsLine shown={list.length} total={OPPORTUNITIES.length} noun="roles" extra={`sorted by ${SORTS[sort].label.toLowerCase()}`} />
      )}

      {list.length > 0 ? (
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((o) => (
            <OpportunityCard
              key={o.id}
              opp={o}
              saved={isSaved(o.id)}
              applied={isApplied(o.id)}
              onSave={() => toggleSave(o)}
              onOpen={(el) => openDetails(o, el)}
              comparing={compare.includes(o.id)}
              onCompare={() => toggleCompare(o)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-card-border bg-card px-6 py-12 text-center shadow-soft">
          {activeTab === "discover" ? (
            <>
              <SearchX className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">No roles match these filters</h2>
              <p className="mx-auto mt-1 max-w-prose text-sm text-muted-foreground">
                {companyFilter ? `${companyFilter.name} has no open roles that fit this search.` : "Remove a filter or try another search."}
              </p>
              <Button variant="secondary" className="mt-4" onClick={companyFilter ? clearCompanyFilter : clearAll}>
                {companyFilter ? "Show all companies" : "Clear filters"}
              </Button>
            </>
          ) : activeTab === "saved" ? (
            <>
              <Bookmark className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">No saved roles yet</h2>
              <p className="mt-1 text-sm text-muted-foreground">Save roles from Discover to compare them and apply later.</p>
              <Button className="mt-4" onClick={() => setActiveTab("discover")}>Browse roles</Button>
            </>
          ) : (
            <>
              <CheckCircle2 className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">No applications yet</h2>
              <p className="mt-1 text-sm text-muted-foreground">Open a role in Discover and apply from its details.</p>
              <Button className="mt-4" onClick={() => setActiveTab("discover")}>Browse roles</Button>
            </>
          )}
        </div>
      )}

      <OpportunityDetails
        opp={selected}
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        saved={selected ? isSaved(selected.id) : false}
        onSave={() => selected && toggleSave(selected)}
        eligibility={selected ? eligibilityFor(selected) : null}
        apply={{ message, setMessage, confirmed, setConfirmed, submitting, error: submitError, submit, notes: selected ? applyNotes(selected) : [] }}
        returnFocusTo={triggerRef}
      />

      <DialogPrimitive.Root open={!!success} onOpenChange={(o) => !o && setSuccess(null)}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay" />
          <DialogPrimitive.Content aria-describedby={undefined} className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-card p-6 text-center shadow-soft">
            {success && (
              <>
                <CheckCircle2 className="mx-auto size-10 text-status-positive" aria-hidden="true" />
                <DialogPrimitive.Title className="mt-3 font-display text-xl font-semibold">Application sent to {success.companyName}</DialogPrimitive.Title>
                <p className="mt-1 text-sm text-muted-foreground">{success.title}. Follow its progress in My activity.</p>
                <div className="mx-auto mt-4 w-fit"><MatchScore score={success.matchScore} variant="pill" /></div>
                <div className="mt-6 flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => { setSuccess(null); setActiveTab("applied"); }}>See my applications</Button>
                  <Button className="flex-1" onClick={() => setSuccess(null)}>Keep browsing</Button>
                </div>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      {compareItems.length > 0 && (
        <div role="region" aria-label="Compare" className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-xl items-center gap-3 rounded-lg border border-panel-border bg-panel p-3 shadow-soft md:bottom-6">
          <span className="min-w-0 flex-1 truncate text-sm">
            {compareItems.length === 1 ? <>Pick one more role to compare with <span className="font-semibold">{compareItems[0].title}</span></> : <><span className="font-semibold">{compareItems[0].title}</span> and <span className="font-semibold">{compareItems[1].title}</span></>}
          </span>
          <Button variant="quiet" size="sm" onClick={() => setPrefs((p) => ({ ...p, compare: [] }))}>Clear</Button>
          <Button size="sm" disabled={compareItems.length < 2} onClick={() => setCompareOpen(true)}>Compare</Button>
        </div>
      )}

      <CompareDialog
        items={compareItems} open={compareOpen} onOpenChange={setCompareOpen}
        onOpen={(o) => { setCompareOpen(false); openDetails(o); }}
        onRemove={(o) => { toggleCompare(o); setCompareOpen(false); }}
      />
    </div>
  );
}
