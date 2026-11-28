import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Bookmark, Building2, CheckCircle2, ChevronDown, ChevronUp, Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { MOCK_STUDENTS } from "../../data/mockData";
import { getCompanyById } from "../../data/companyData";
import { evaluateEligibility, ELIGIBILITY_POLICY } from "../../data/eligibilityPolicy";
import { OPPORTUNITIES, daysLeft, type Opportunity } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";
import { OpportunityCard } from "./opportunities/OpportunityCard";
import { OpportunityDetails } from "./opportunities/OpportunityDetails";

type TabType = "discover" | "saved" | "applied";
type SortKey = "match" | "newest" | "closing";
type FilterKey = "remote" | "hybrid" | "match70" | "closing" | "Engineering" | "Data" | "Design";

// Quick filters (centred row)
const FILTERS: { key: FilterKey; label: string; test: (o: Opportunity) => boolean }[] = [
  { key: "remote", label: "Remote", test: (o) => o.workModel === "Remote" },
  { key: "hybrid", label: "Hybrid", test: (o) => o.workModel === "Hybrid" },
  { key: "match70", label: "Match 70%+", test: (o) => o.matchScore >= 70 },
  { key: "closing", label: "Closing this week", test: (o) => daysLeft(o) >= 0 && daysLeft(o) <= 7 },
  { key: "Engineering", label: "Engineering", test: (o) => o.field === "Engineering" },
  { key: "Data", label: "Data", test: (o) => o.field === "Data" },
  { key: "Design", label: "Design", test: (o) => o.field === "Design" },
];

// More filters (drop-downs, shown under the quick filters)
type More = { duration: string; pay: string; start: string; company: string; hours: string };
const MORE_DEFAULT: More = { duration: "any", pay: "any", start: "any", company: "any", hours: "any" };
const MORE_FIELDS: { key: keyof More; label: string; options: [string, string][]; test: (o: Opportunity, v: string) => boolean }[] = [
  { key: "duration", label: "Duration", options: [["any", "Any"], ["8", "8 weeks or less"], ["12", "12 weeks or less"], ["16", "16 weeks or less"]], test: (o, v) => o.durationWeeks <= Number(v) },
  { key: "pay", label: "Pay", options: [["any", "Any"], ["paid", "Paid"], ["unpaid", "Unpaid"]], test: (o, v) => (v === "paid" ? o.paid : !o.paid) },
  { key: "start", label: "Start", options: [["any", "Any time"], ["2026-06", "June 2026"], ["2026-07", "July 2026"]], test: (o, v) => o.startDate.startsWith(v) },
  { key: "company", label: "Company", options: [["any", "Any"], ["verified", "Verified only"]], test: (o) => o.companyVerified },
  { key: "hours", label: "Hours", options: [["any", "Any"], ["Full-time", "Full-time"], ["Part-time", "Part-time"]], test: (o, v) => o.hours === v },
];

const SORTS: Record<SortKey, { label: string; cmp: (a: Opportunity, b: Opportunity) => number }> = {
  match: { label: "Best match", cmp: (a, b) => b.matchScore - a.matchScore },
  newest: { label: "Newest", cmp: (a, b) => b.postedAt.localeCompare(a.postedAt) },
  closing: { label: "Closing soon", cmp: (a, b) => a.deadline.localeCompare(b.deadline) },
};

export function StudentOpportunities() {
  const student = MOCK_STUDENTS[0];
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
  const [applied, setApplied] = useState<string[]>([]);

  // Details panel + apply form
  const [selected, setSelected] = useState<Opportunity | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<Opportunity | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const isSaved = (id: string) => saved.includes(id);
  const isApplied = (id: string) => applied.includes(id);
  const eligibilityFor = (o: Opportunity) =>
    evaluateEligibility({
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

  const submit = async () => {
    if (!selected || submitting) return;
    const recheck = eligibilityFor(selected);
    if (recheck.status !== "eligible") {
      setSubmitError(recheck.status === "already_applied" ? "You have already applied to this role." : recheck.reasons[0] ?? "You can't apply to this role yet.");
      return;
    }
    if (!confirmed) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await new Promise<void>((res) => setTimeout(res, 900));
      setApplied((prev) => [...prev, selected.id]);
      setDetailsOpen(false);
      setSuccess(selected);
    } catch {
      setSubmitError("Something went wrong and your application was not sent. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const discover = useMemo(() => {
    const q = search.trim().toLowerCase();
    return OPPORTUNITIES.filter((o) => {
      if (companyFilterId && o.companyId !== companyFilterId) return false;
      if (q && !`${o.title} ${o.companyName} ${o.matchDetails.strong.join(" ")} ${o.matchDetails.missing.join(" ")}`.toLowerCase().includes(q)) return false;
      if (!filters.every((k) => FILTERS.find((f) => f.key === k)!.test(o))) return false;
      return MORE_FIELDS.every((f) => more[f.key] === "any" || f.test(o, more[f.key]));
    }).sort(SORTS[sort].cmp);
  }, [search, filters, sort, companyFilterId, more]);

  const list =
    activeTab === "discover" ? discover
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

      {/* Toolbar box: tabs, search, sort, more filters; quick filters centred below */}
      <div className="space-y-4 rounded-lg border border-card-border bg-card p-4 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Opportunity lists" className="inline-flex rounded-md bg-muted p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn("rounded-sm px-5 py-1.5 text-sm", activeTab === t.id ? "bg-card font-semibold text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
              >
                {t.label} <span className="tabular-nums">{t.count}</span>
              </button>
            ))}
          </div>
          {activeTab === "discover" && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex h-10 w-full items-center gap-2 rounded-md border border-input bg-card px-3 text-sm sm:w-80 xl:w-96">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by role, company or skill" aria-label="Search opportunities" className="min-w-0 flex-1 border-0 bg-transparent p-0 outline-none focus:outline-none" />
              </label>
              <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm">
                <span className="text-muted-foreground">Sort</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="border-0 bg-transparent p-0 text-sm outline-none">
                  {(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>{SORTS[k].label}</option>)}
                </select>
              </label>
              <button
                type="button"
                aria-expanded={moreOpen}
                aria-controls="more-filters"
                onClick={() => setMoreOpen((o) => !o)}
                className={cn("inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm", moreOpen ? "border-foreground bg-quiet-hover font-medium" : "border-input bg-card hover:border-secondary-border-hover")}
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />More filters
                {moreCount > 0 && <span className="rounded-sm bg-primary px-1.5 text-xs tabular-nums text-primary-foreground">{moreCount}</span>}
                {moreOpen ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />}
              </button>
            </div>
          )}
        </div>

        {activeTab === "discover" && (
          <div className="flex flex-wrap justify-center gap-2 border-t border-divider pt-4">
            {FILTERS.map((f) => {
              const on = filters.includes(f.key);
              return (
                <button key={f.key} type="button" aria-pressed={on} onClick={() => toggleFilter(f.key)}
                  className={cn("inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-sm", on ? "bg-primary text-primary-foreground hover:bg-primary-hover" : "bg-muted text-foreground hover:bg-quiet-hover")}>
                  {f.label}{on && <X className="size-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        {activeTab === "discover" && moreOpen && (
          <div id="more-filters" className="flex flex-wrap justify-center gap-3 rounded-md bg-quiet-hover p-3">
            {MORE_FIELDS.map((f) => (
              <label key={f.key} className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm">
                <span className="text-muted-foreground">{f.label}</span>
                <select value={more[f.key]} onChange={(e) => setMore((m) => ({ ...m, [f.key]: e.target.value }))} className="border-0 bg-transparent p-0 text-sm font-medium outline-none">
                  {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
            ))}
            {moreCount > 0 && <Button variant="quiet" size="sm" onClick={() => setMore(MORE_DEFAULT)}>Reset</Button>}
          </div>
        )}
      </div>

      {activeTab === "discover" && list.length > 0 && (
        <p className="text-center text-sm text-muted-foreground" aria-live="polite">
          Showing <span className="tabular-nums">{list.length}</span> of <span className="tabular-nums">{OPPORTUNITIES.length}</span> roles · sorted by {SORTS[sort].label.toLowerCase()}
        </p>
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
        apply={{ message, setMessage, confirmed, setConfirmed, submitting, error: submitError, submit }}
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
                <div className="mx-auto mt-4 w-fit"><MatchScore score={success.matchScore} /></div>
                <div className="mt-6 flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => { setSuccess(null); setActiveTab("applied"); }}>See my applications</Button>
                  <Button className="flex-1" onClick={() => setSuccess(null)}>Keep browsing</Button>
                </div>
              </>
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
