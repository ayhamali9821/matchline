import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { Button } from "../../components/ui/button";
import {
  COMPANY_PROFILES,
  getOpportunitiesForCompany,
  getAverageRating,
  getReviewsForCompany,
  repliesFast,
  getReplyHours,
  replyLabel,
  type CompanyFullProfile,
} from "../../data/companyData";
import {
  Building2,
  MapPin,
  Clock,
  Star,
  Briefcase,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { Bell, BellRing, Zap } from "lucide-react";
import { usePrefs, setPrefs, toggleIn } from "../../data/studentPrefs";
import { FilterSelect, ResultsLine, ToolbarBox } from "../../components/ui/PageToolbar";

// ── Helpers ───────────────────────────────────────────────────────────────────

function StarRating({ rating, count }: { rating: number; count: number }) {
  if (count === 0) return <span className="text-xs text-[var(--text-muted)] italic">No reviews yet</span>;
  return (
    <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
      <Star className="w-3 h-3 fill-status-waiting text-status-waiting" />
      <span className="font-medium text-[var(--text-main)]">{rating.toFixed(1)}</span>
      <span>({count} review{count !== 1 ? "s" : ""})</span>
    </span>
  );
}

// ── Follow ───────────────────────────────────────────────────────────────────

export function FollowButton({ companyId, name, following, size = "sm" }: { companyId: string; name: string; following: boolean; size?: "sm" | "md" }) {
  return (
    <Button
      size={size}
      variant="secondary"
      aria-pressed={following}
      className={following ? "shrink-0 border-signal text-signal" : "shrink-0"}
      onClick={(e) => {
        e.stopPropagation();
        setPrefs((p) => ({ ...p, follows: toggleIn(p.follows, companyId) }));
        toast(following ? `You unfollowed ${name}` : `Following ${name}. We'll tell you when they post a new role.`);
      }}
    >
      {following ? <BellRing className="size-4" /> : <Bell className="size-4" />}
      {following ? "Following" : "Follow"}
    </Button>
  );
}

// ── Company Card ──────────────────────────────────────────────────────────────

function CompanyCard({ company }: { company: CompanyFullProfile }) {
  const navigate = useNavigate();
  const opportunities = getOpportunitiesForCompany(company.id);
  const avgRating = getAverageRating(company.id);
  const reviewCount = getReviewsForCompany(company.id).length;
  const following = usePrefs().follows.includes(company.id);
  const fast = repliesFast(company.id);

  return (
    <Card className="hover:border-secondary-border-hover transition-colors group flex flex-col">
      <CardContent className="p-5 flex flex-col gap-4 h-full">
        {/* Header: logo + name */}
        <div className="flex items-start gap-3">
          <InitialsAvatar name={company.name} src={company.logo || undefined} kind="company" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-base font-semibold text-[var(--text-main)] leading-snug truncate">
                {company.name}
              </h3>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">{company.industry}</p>
          </div>
          <FollowButton companyId={company.id} name={company.name} following={following} />
        </div>

        {/* Tagline */}
        <p className="text-sm text-[var(--text-muted)] leading-relaxed line-clamp-2">
          {company.tagline}
        </p>

        {/* Meta row */}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {company.city}, {company.country}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {company.workModel}
          </span>
          {replyLabel(company.id) && (
            <span className={`flex items-center gap-1 ${fast ? "font-medium text-signal" : ""}`}>
              <Zap className="w-3 h-3" aria-hidden="true" />
              {replyLabel(company.id)}
            </span>
          )}
        </div>

        {/* Specialties — first 3 */}
        {company.specialties.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {company.specialties.slice(0, 3).map((s) => (
              <Badge key={s} variant="blue" className="text-[10px] px-2 py-0.5">
                {s}
              </Badge>
            ))}
            {company.specialties.length > 3 && (
              <span className="text-[10px] text-[var(--text-muted)] self-center">
                +{company.specialties.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Footer: ratings + opportunities count + CTA */}
        <div className="mt-auto pt-3 border-t border-[var(--border-main)] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex flex-col gap-0.5">
            <StarRating rating={avgRating} count={reviewCount} />
            <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
              <Briefcase className="w-3 h-3" />
              {opportunities.length} open opportunit{opportunities.length !== 1 ? "ies" : "y"}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate(`/student/companies/${company.id}`)}
            className="shrink-0 group-hover:border-secondary-border-hover transition-colors"
          >
            View Profile
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
// Every company listed here is verified: unverified companies can't post, so there is
// no "verified" filter or badge.

type ChipKey = "hiring" | "fast" | "following" | "remote" | "hybrid" | "rated4";
type SortKey = "roles" | "rating" | "reply" | "name";
type More = { industry: string; city: string; size: string };
const MORE_DEFAULT: More = { industry: "any", city: "any", size: "any" };
let followsNow: () => string[] = () => [];
const uniq = (xs: string[]) => Array.from(new Set(xs)).sort();
const MORE_FIELDS: { key: keyof More; label: string; options: [string, string][] }[] = [
  { key: "industry", label: "Industry", options: [["any", "Any"], ...uniq(COMPANY_PROFILES.map((c) => c.industry)).map((v) => [v, v] as [string, string])] },
  { key: "city", label: "City", options: [["any", "Any"], ...uniq(COMPANY_PROFILES.map((c) => c.city)).map((v) => [v, v] as [string, string])] },
  { key: "size", label: "Size", options: [["any", "Any"], ...uniq(COMPANY_PROFILES.map((c) => c.size)).map((v) => [v, v] as [string, string])] },
];
const CHIPS: { key: ChipKey; label: string; test: (c: CompanyFullProfile) => boolean }[] = [
  { key: "hiring", label: "Hiring now", test: (c) => getOpportunitiesForCompany(c.id).length > 0 },
  { key: "fast", label: "Replies within a day", test: (c) => repliesFast(c.id) },
  { key: "following", label: "Following", test: (c) => followsNow().includes(c.id) },
  { key: "remote", label: "Remote", test: (c) => c.workModel === "Remote" },
  { key: "hybrid", label: "Hybrid", test: (c) => c.workModel === "Hybrid" },
  { key: "rated4", label: "Rated 4+", test: (c) => getAverageRating(c.id) >= 4 },
];
const SORTS: Record<SortKey, { label: string; cmp: (a: CompanyFullProfile, b: CompanyFullProfile) => number }> = {
  roles: { label: "Most open roles", cmp: (a, b) => getOpportunitiesForCompany(b.id).length - getOpportunitiesForCompany(a.id).length },
  rating: { label: "Top rated", cmp: (a, b) => getAverageRating(b.id) - getAverageRating(a.id) },
  reply: { label: "Fastest reply", cmp: (a, b) => (getReplyHours(a.id) ?? 999) - (getReplyHours(b.id) ?? 999) },
  name: { label: "Name A to Z", cmp: (a, b) => a.name.localeCompare(b.name) },
};

export function StudentCompanies() {
  const prefs = usePrefs();
  followsNow = () => prefs.follows;
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<ChipKey[]>([]);
  const [sort, setSort] = useState<SortKey>("roles");
  const [more, setMore] = useState<More>(MORE_DEFAULT);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreCount = (Object.keys(more) as (keyof More)[]).filter((k) => more[k] !== "any").length;

  const base = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMPANY_PROFILES.filter((c) => {
      if ((Object.keys(more) as (keyof More)[]).some((k) => more[k] !== "any" && c[k] !== more[k])) return false;
      if (!q) return true;
      return [c.name, c.industry, c.tagline, c.city, ...c.specialties].some((v) => v.toLowerCase().includes(q));
    });
  }, [search, more]);
  const passes = (c: CompanyFullProfile, keys: ChipKey[]) => keys.every((k) => CHIPS.find((x) => x.key === k)!.test(c));
  const filtered = base.filter((c) => passes(c, chips)).sort(SORTS[sort].cmp);
  const chipList = CHIPS.filter((x) => x.key !== "following" || prefs.follows.length > 0 || chips.includes("following")).map((x) => ({ key: x.key, label: x.label, count: base.filter((c) => passes(c, chips.includes(x.key) ? chips : [...chips, x.key])).length }));
  const toggle = (k: ChipKey) => setChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const clearAll = () => { setSearch(""); setChips([]); setMore(MORE_DEFAULT); };

  return (
    <div className="space-y-5">
      <ToolbarBox
        search={search} onSearch={setSearch} searchLabel="Search companies" placeholder="Search by name, industry or skill"
        sort={sort} sorts={(Object.keys(SORTS) as SortKey[]).map((k) => ({ key: k, label: SORTS[k].label }))} onSort={setSort}
        chips={chipList} active={chips} onToggle={toggle}
        filterCount={moreCount} filtersOpen={moreOpen} onFiltersOpen={setMoreOpen}
        panel={<>
          {MORE_FIELDS.map((f) => <FilterSelect key={f.key} label={f.label} value={more[f.key]} options={f.options} onChange={(v) => setMore((m) => ({ ...m, [f.key]: v }))} />)}
          {moreCount > 0 && <Button variant="quiet" size="sm" className="h-9" onClick={() => setMore(MORE_DEFAULT)}>Reset</Button>}
        </>}
      />

      {filtered.length > 0 && <ResultsLine shown={filtered.length} total={COMPANY_PROFILES.length} noun="companies" extra={`sorted by ${SORTS[sort].label.toLowerCase()}`} />}

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((company) => <CompanyCard key={company.id} company={company} />)}
        </div>
      ) : (
        <div className="rounded-lg border border-card-border bg-card px-6 py-12 text-center shadow-soft">
          <Building2 className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold">No companies match these filters</h2>
          <p className="mt-1 text-sm text-muted-foreground">Remove a filter or try another search.</p>
          <Button variant="secondary" className="mt-4" onClick={clearAll}>Clear filters</Button>
        </div>
      )}
    </div>
  );
}
