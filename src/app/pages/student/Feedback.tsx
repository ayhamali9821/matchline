import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { Plus, Star, MessageSquare, X, Lock, Globe } from "lucide-react";
import { PageTabs, ToolbarBox } from "../../components/ui/PageToolbar";
import { KpiCard, KpiRow } from "../../components/ui/KpiCard";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { SidePanel } from "../../components/ui/SidePanel";
import {
  FeedbackBadge,
  feedbackSectionLabelStyles,
  getFeedbackCategoryTone,
  getFeedbackStatusTone,
  getFeedbackVisibilityTone,
} from "../../components/shared/FeedbackBadge";

// ── Types ─────────────────────────────────────────────────────────────────────

type TabType = "all" | "private" | "public";
type FeedbackDirection = "received" | "given";
type FeedbackVisibility = "private" | "public";
type PublicStatus = "pending" | "published" | "hidden" | "rejected";

interface FeedbackRecord {
  id: string;
  direction: FeedbackDirection;
  company: string;
  opportunity: string;
  category: string;
  visibility: FeedbackVisibility;
  publicStatus?: PublicStatus;
  rating: number;
  date: string;
  comment: string;
  strengths?: string[];
  areasToDevelop?: string[];
  whatWorkedWell?: string[];
  whatCouldImprove?: string[];
}

// Eligible company shape for the submission modal
interface EligibleCompany {
  id: string;
  name: string;
  logo?: string;
  opportunity: string;
}

// ── Demo fixtures ─────────────────────────────────────────────────────────────
// Fictional demonstration content — not real company or student testimony.

const INITIAL_FEEDBACK: FeedbackRecord[] = [
  {
    id: "rec-1",
    direction: "received",
    company: "Stellar Cloud",
    opportunity: "Frontend Engineering Intern",
    category: "Interview Feedback",
    visibility: "private",
    rating: 4.2,
    date: "May 14, 2026",
    comment:
      "You explained your React component structure clearly and responded well to follow-up questions. Strengthen your handling of API failures and practise describing how you test loading and error states.",
    strengths: ["Clear technical explanations", "React fundamentals", "Receptiveness to feedback"],
    areasToDevelop: ["API error handling", "Testing approach"],
  },
  {
    id: "giv-1",
    direction: "given",
    company: "Stellar Cloud",
    opportunity: "Frontend Engineering Intern",
    category: "Interview Feedback",
    visibility: "public",
    publicStatus: "published",
    rating: 4.0,
    date: "May 14, 2026",
    comment:
      "The interviewer explained the role clearly and gave me time to discuss my projects. Sharing the interview format beforehand would have helped me prepare more effectively.",
    whatWorkedWell: ["Clear explanation of the role", "Time to discuss projects"],
    whatCouldImprove: ["Advance information about the interview format"],
  },
  {
    id: "giv-2",
    direction: "given",
    company: "TechNova",
    opportunity: "Frontend Training Program",
    category: "Training Feedback",
    visibility: "public",
    publicStatus: "pending",
    rating: 4.3,
    date: "May 12, 2026",
    comment:
      "The training included practical tasks and regular guidance from my mentor. A clearer weekly plan and more structured feedback on completed work would improve the experience.",
    whatWorkedWell: ["Practical assignments", "Accessible mentor support"],
    whatCouldImprove: ["Weekly planning", "Structured task feedback"],
  },
  {
    id: "rec-2",
    direction: "received",
    company: "BrightLabs",
    opportunity: "UI Developer Intern",
    category: "Interview Feedback",
    visibility: "private",
    rating: 3.5,
    date: "May 10, 2026",
    comment:
      "Your interface implementation showed attention to detail, and you explained your design choices clearly. For future interviews, prepare examples of responsive layouts and how you check keyboard accessibility.",
    strengths: ["Attention to detail", "Clear design reasoning"],
    areasToDevelop: ["Responsive layout examples", "Accessibility testing"],
  },
  {
    id: "rec-3",
    direction: "received",
    company: "TechNova",
    opportunity: "Frontend Training Program",
    category: "Training Feedback",
    visibility: "public",
    publicStatus: "published",
    rating: 4.6,
    date: "May 08, 2026",
    comment:
      "During training, you completed assigned interface tasks reliably, asked useful questions, and incorporated mentor feedback into later work. Your next development goal is to estimate tasks more accurately and document implementation decisions.",
    strengths: ["Reliability", "Collaboration", "Response to feedback"],
    areasToDevelop: ["Task estimation", "Technical documentation"],
  },
];

// Prototype: companies eligible for student feedback — interviewed the student,
// passed the interview, and accepted them for training (application status "Matched").
// In production this would be derived from the authenticated student's application records.
const ELIGIBLE_COMPANIES_DEMO: EligibleCompany[] = [
  {
    id: "c3",
    name: "TechNova",
    logo: "https://images.unsplash.com/photo-1572044162444-ad60f128bdea?auto=format&fit=crop&w=64&h=64&q=80",
    opportunity: "Frontend Training Program",
  },
];

// ── Shared star components ────────────────────────────────────────────────────

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`w-3.5 h-3.5 ${
 star <= Math.round(rating)
 ? "fill-status-waiting text-status-waiting"
 : "text-muted-foreground "
 }`}
        />
      ))}
    </div>
  );
}

function StarRatingInput({
  value,
  onChange,
  error,
}: {
  value: number;
  onChange: (v: number) => void;
  error?: string;
}) {
  const [hovered, setHovered] = useState(0);
  return (
    <div>
      <div
        className="flex items-center gap-1"
        onMouseLeave={() => setHovered(0)}
        role="group"
        aria-label="Overall rating"
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            aria-label={`${star} out of 5`}
            aria-pressed={value === star}
            onClick={() => onChange(star)}
            onMouseEnter={() => setHovered(star)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" && star < 5) onChange(star + 1);
              if (e.key === "ArrowLeft" && star > 1) onChange(star - 1);
            }}
            className="p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Star
              className={`w-7 h-7 transition-colors ${
 star <= (hovered || value)
 ? "fill-status-waiting text-status-waiting"
 : "text-muted-foreground "
 }`}
            />
          </button>
        ))}
        {value > 0 && (
          <span className="ml-2 text-sm font-medium text-[var(--text-main)]">
            {value} out of 5
          </span>
        )}
      </div>
      {error && (
        <p className="text-xs text-status-negative mt-1" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// ── Publication status helpers ────────────────────────────────────────────────

function publicStatusNote(status: PublicStatus): string {
  switch (status) {
    case "pending":  return "Awaiting approval before public display.";
    case "published": return "Published publicly.";
    case "hidden":   return "Not currently displayed publicly.";
    case "rejected": return "Not approved for public display.";
  }
}

// ── Feedback card ─────────────────────────────────────────────────────────────

function FeedbackCard({
  record,
  onClick,
}: {
  record: FeedbackRecord;
  onClick: () => void;
}) {
  const isGiven = record.direction === "given";
  const hasReceivedSections =
    !isGiven &&
    ((record.strengths?.length ?? 0) > 0 || (record.areasToDevelop?.length ?? 0) > 0);
  const hasGivenSections =
    isGiven &&
    ((record.whatWorkedWell?.length ?? 0) > 0 || (record.whatCouldImprove?.length ?? 0) > 0);

  return (
    <Card className="cursor-pointer hover:border-secondary-border-hover transition-colors" onClick={onClick}>
      <CardContent className="p-5 sm:p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-base leading-snug">
              {isGiven ? `Given to ${record.company}` : `Received from ${record.company}`}
            </h4>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <FeedbackBadge tone={getFeedbackCategoryTone(record.category)}>
                {record.category}
              </FeedbackBadge>
              <FeedbackBadge
                tone={getFeedbackVisibilityTone(record.visibility)}
                icon={record.visibility === "private" ? Lock : Globe}
              >
                {record.visibility === "private" ? "Private" : "Public"}
              </FeedbackBadge>
              {record.visibility === "public" && record.publicStatus === "published" && (
                <FeedbackBadge tone={getFeedbackStatusTone("Published")}>Published</FeedbackBadge>
              )}
              {record.visibility === "public" &&
                record.publicStatus &&
                record.publicStatus !== "published" && (
                  <FeedbackBadge tone={getFeedbackStatusTone(record.publicStatus)}>
                    {record.publicStatus === "pending"
                      ? "Pending"
                      : record.publicStatus === "hidden"
                      ? "Hidden"
                      : "Rejected"}
                  </FeedbackBadge>
                )}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1.5">
              {record.opportunity} · {record.date}
            </p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-0.5 shrink-0">
            <StarRating rating={record.rating} />
            <span className="text-sm font-semibold">{record.rating.toFixed(1)} / 5</span>
          </div>
        </div>

        {/* Comment */}
        <p className="text-sm text-[var(--text-main)] leading-relaxed mb-4">{record.comment}</p>

        {/* Supporting sections — received */}
        {hasReceivedSections && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-main)]">
            {(record.strengths?.length ?? 0) > 0 && (
              <div>
                <h5 className={`text-xs font-semibold ${feedbackSectionLabelStyles.strengths} uppercase tracking-wider mb-2`}>
                  Strengths
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {record.strengths!.map((s) => (
                    <FeedbackBadge key={s} tone="strength">{s}</FeedbackBadge>
                  ))}
                </div>
              </div>
            )}
            {(record.areasToDevelop?.length ?? 0) > 0 && (
              <div>
                <h5 className={`text-xs font-semibold ${feedbackSectionLabelStyles.areas} uppercase tracking-wider mb-2`}>
                  Areas to Develop
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {record.areasToDevelop!.map((a) => (
                    <FeedbackBadge key={a} tone="areas">{a}</FeedbackBadge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Supporting sections — given */}
        {hasGivenSections && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-main)]">
            {(record.whatWorkedWell?.length ?? 0) > 0 && (
              <div>
                <h5 className={`text-xs font-semibold ${feedbackSectionLabelStyles.strengths} uppercase tracking-wider mb-2`}>
                  What Worked Well
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {record.whatWorkedWell!.map((s) => (
                    <FeedbackBadge key={s} tone="strength">{s}</FeedbackBadge>
                  ))}
                </div>
              </div>
            )}
            {(record.whatCouldImprove?.length ?? 0) > 0 && (
              <div>
                <h5 className={`text-xs font-semibold ${feedbackSectionLabelStyles.areas} uppercase tracking-wide mb-2`}>
                  AREAS TO DEVELOP
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {record.whatCouldImprove!.map((a) => (
                    <FeedbackBadge key={a} tone="areas">{a}</FeedbackBadge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Status notes */}
        {record.visibility === "private" && (
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            This feedback is not publicly displayed.
          </p>
        )}
        {record.visibility === "public" &&
          record.publicStatus &&
          record.publicStatus !== "published" && (
            <div className="mt-3 p-2.5 bg-status-waiting-bg rounded-lg border border-transparent text-xs text-status-waiting">
              {publicStatusNote(record.publicStatus)}
            </div>
          )}
      </CardContent>
    </Card>
  );
}

// ── Main page component ───────────────────────────────────────────────────────

export function StudentFeedback() {

  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [search, setSearch] = useState("");
  const [direction, setDirection] = useState<FeedbackDirection[]>([]);
  const [sort, setSort] = useState<"newest" | "rating">("newest");

  // Feedback records — seeded with demo fixtures; new submissions append here
  const [feedbackRecords, setFeedbackRecords] = useState<FeedbackRecord[]>(INITIAL_FEEDBACK);

  // Details drawer
  const [selectedRecord, setSelectedRecord] = useState<FeedbackRecord | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);

  // Submission modal
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitCompanyId, setSubmitCompanyId] = useState(
    ELIGIBLE_COMPANIES_DEMO.length === 1 ? ELIGIBLE_COMPANIES_DEMO[0].id : ""
  );
  const [submitRating, setSubmitRating] = useState(0);
  const [submitComment, setSubmitComment] = useState("");
  const [submitErrors, setSubmitErrors] = useState<Record<string, string>>({});
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Refs for focus management
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const submitModalRef = useRef<HTMLDivElement>(null);

  // ── Focus trap: submission modal ──
  useEffect(() => {
    if (!showSubmitModal) return;
    const modal = submitModalRef.current;
    if (!modal) return;
    const getFocusables = () =>
      Array.from(
        modal.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    // Focus first element
    setTimeout(() => getFocusables()[0]?.focus(), 10);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeSubmitModal();
        return;
      }
      if (e.key === "Tab") {
        const focusables = getFocusables();
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showSubmitModal]);

  // ── Helpers ───────────────────────────────────────────────────────────────

  function openSubmitModal() {
    setSubmitCompanyId(ELIGIBLE_COMPANIES_DEMO.length === 1 ? ELIGIBLE_COMPANIES_DEMO[0].id : "");
    setSubmitRating(0);
    setSubmitComment("");
    setSubmitErrors({});
    setSubmitError("");
    setShowSubmitModal(true);
  }

  function closeSubmitModal() {
    setShowSubmitModal(false);
    addButtonRef.current?.focus();
  }

  function validateSubmit(): boolean {
    const errs: Record<string, string> = {};
    if (!submitCompanyId) errs.company = "Select an eligible company.";
    if (submitRating === 0) errs.rating = "Choose an overall rating.";
    if (!submitComment.trim()) errs.comment = "Enter your feedback.";
    setSubmitErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    if (!validateSubmit()) return;

    setSubmitBusy(true);
    try {
      // Prototype: simulated async submission
      await new Promise<void>((resolve, reject) =>
        setTimeout(() => resolve(), 1200)
      );

      const company = ELIGIBLE_COMPANIES_DEMO.find((c) => c.id === submitCompanyId)!;
      const now = new Date();
      const dateStr = now.toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      });

      const newRecord: FeedbackRecord = {
        id: `giv-${now.getTime()}`,
        direction: "given",
        company: company.name,
        opportunity: company.opportunity,
        category: "Training Feedback",
        visibility: "public",
        publicStatus: "pending",
        rating: submitRating,
        date: dateStr,
        comment: submitComment.trim(),
      };

      setFeedbackRecords((prev) => [newRecord, ...prev]);
      closeSubmitModal();
      toast.success("Your feedback has been submitted.");
    } catch {
      setSubmitError("We couldn't submit your feedback. Please try again.");
    } finally {
      setSubmitBusy(false);
    }
  }

  // ── Derived data ──────────────────────────────────────────────────────────

  const receivedCount = feedbackRecords.filter((f) => f.direction === "received").length;
  const givenCount    = feedbackRecords.filter((f) => f.direction === "given").length;
  const privateCount  = feedbackRecords.filter(
    (f) => f.direction === "received" && f.visibility === "private"
  ).length;
  const publicCount   = feedbackRecords.filter((f) => f.visibility === "public").length;

  const fromCompanies = feedbackRecords.filter((f) => f.direction === "received");
  const avgRating = fromCompanies.length ? fromCompanies.reduce((n, f) => n + f.rating, 0) / fromCompanies.length : 0;
  const tally = (lists: (string[] | undefined)[]) => {
    const m = new Map<string, Set<string>>();
    fromCompanies.forEach((f, i) => (lists[i] ?? []).forEach((t) => m.set(t, (m.get(t) ?? new Set()).add(f.company))));
    return [...m.entries()].map(([t, cs]) => [t, cs.size] as [string, number]).sort((a, b) => b[1] - a[1]).slice(0, 4);
  };
  const summary = {
    from: fromCompanies.length,
    strengths: tally(fromCompanies.map((f) => f.strengths)),
    areas: tally(fromCompanies.map((f) => f.areasToDevelop)),
  };
  const pendingCount = feedbackRecords.filter((f) => f.publicStatus === "pending").length;

  const tabRecords: Record<TabType, FeedbackRecord[]> = {
    all:     feedbackRecords,
    private: feedbackRecords.filter(
      (f) => f.direction === "received" && f.visibility === "private"
    ),
    public:  feedbackRecords.filter((f) => f.visibility === "public"),
  };

  const TABS: { id: TabType; label: string }[] = [
    { id: "all",     label: "All" },
    { id: "private", label: "Private" },
    { id: "public",  label: "Public" },
  ];

  const EMPTY_COPY: Record<TabType, { title: string; description: string }> = {
    all:     { title: "No feedback yet.", description: "Feedback you receive and share will appear here." },
    private: { title: "No private feedback yet.", description: "Private feedback from companies will appear here." },
    public:  { title: "No public feedback yet.", description: "Public feedback you receive or share will appear here." },
  };

  const activeRecords = tabRecords[activeTab];
  const q = search.trim().toLowerCase();
  const searched = activeRecords.filter((f) => !q || [f.company, f.opportunity, f.comment, ...(f.strengths ?? []), ...(f.areasToDevelop ?? [])].join(" ").toLowerCase().includes(q));
  const visible = searched
    .filter((f) => direction.length === 0 || direction.includes(f.direction))
    .sort((a, b) => (sort === "rating" ? b.rating - a.rating : new Date(b.date).getTime() - new Date(a.date).getTime()));
  const { title: emptyTitle, description: emptyDesc } = EMPTY_COPY[activeTab];

  const selectedCompanyForModal = ELIGIBLE_COMPANIES_DEMO.find((c) => c.id === submitCompanyId);
  const hasEligibleCompanies = ELIGIBLE_COMPANIES_DEMO.length > 0;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">
      <PageTabs
        label="Feedback sections"
        tabs={TABS.map((t) => ({ ...t, count: tabRecords[t.id].length }))}
        value={activeTab}
        onChange={setActiveTab}
      />

      <KpiRow>
        <KpiCard label="Received from companies" value={receivedCount} hint={`${privateCount} private`} onClick={() => { setActiveTab("all"); setDirection(["received"]); }} />
        <KpiCard label="Given to companies" value={givenCount} hint="Your reviews" onClick={() => { setActiveTab("all"); setDirection(["given"]); }} />
        <KpiCard label="Average rating" value={avgRating ? avgRating.toFixed(1) : "–"} hint="From companies, out of 5" />
        <KpiCard label="Waiting for review" value={pendingCount} accent={pendingCount > 0} hint="Public feedback an admin checks first" onClick={() => setActiveTab("public")} />
      </KpiRow>

      {/* What companies say: strengths and areas pulled from every received feedback */}
      {activeTab !== "public" && (summary.strengths.length > 0 || summary.areas.length > 0) && (
        <section aria-labelledby="fb-summary" className="rounded-lg border border-card-border bg-card p-5 shadow-soft sm:p-6">
          <h2 id="fb-summary" className="text-lg font-semibold">What companies say about you</h2>
          <p className="text-sm text-muted-foreground">From {summary.from} pieces of feedback. Click a skill to see where it came from.</p>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            {([["You do well", summary.strengths, "strength"], ["Work on next", summary.areas, "areas"]] as const).map(([label, items, tone]) => (
              <div key={label}>
                <h3 className={`mb-2 text-sm font-semibold ${tone === "strength" ? feedbackSectionLabelStyles.strengths : feedbackSectionLabelStyles.areas}`}>{label}</h3>
                <ul className="space-y-1.5">
                  {items.map(([t, c]) => (
                    <li key={t}>
                      <button type="button" onClick={() => setSearch(t)} className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-quiet-hover">
                        <span>{t}</span><span className="text-xs tabular-nums text-muted-foreground">{c === 1 ? "1 company" : `${c} companies`}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <ToolbarBox
        search={search} onSearch={setSearch} searchLabel="Search feedback" placeholder="Search by company, role or skill"
        sort={sort} sorts={[{ key: "newest", label: "Newest" }, { key: "rating", label: "Highest rating" }]} onSort={setSort}
        chips={[
          { key: "received", label: "Received", count: searched.filter((f) => f.direction === "received").length },
          { key: "given", label: "Given", count: searched.filter((f) => f.direction === "given").length },
        ]}
        active={direction}
        onToggle={(k) => setDirection((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}
      >
        <Button ref={addButtonRef} size="sm" className="h-10" onClick={openSubmitModal}><Plus className="size-4" aria-hidden="true" />Add feedback</Button>
      </ToolbarBox>

      <div role="tabpanel" aria-label={TABS.find((t) => t.id === activeTab)?.label} className="space-y-4">
        {activeTab === "private" && <p className="text-center text-sm text-muted-foreground">Only you can see private feedback.</p>}
        {visible.length > 0 ? (
          visible.map((record) => (
            <FeedbackCard key={record.id} record={record} onClick={() => { setSelectedRecord(record); setShowDrawer(true); }} />
          ))
        ) : (
          <div className="rounded-lg border border-card-border bg-card px-6 py-12 text-center shadow-soft">
            <MessageSquare className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold">{emptyTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{emptyDesc}</p>
            {(search || direction.length > 0) && <Button variant="secondary" className="mt-4" onClick={() => { setSearch(""); setDirection([]); }}>Clear filters</Button>}
          </div>
        )}
      </div>

      <SidePanel
        open={showDrawer && !!selectedRecord}
        onOpenChange={setShowDrawer}
        title={selectedRecord ? (selectedRecord.direction === "given" ? `Your feedback to ${selectedRecord.company}` : `Feedback from ${selectedRecord.company}`) : ""}
        subtitle={selectedRecord && `${selectedRecord.opportunity} · ${selectedRecord.date}`}
      >
        {selectedRecord && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <StarRating rating={selectedRecord.rating} />
              <span className="text-sm font-semibold">{selectedRecord.rating.toFixed(1)} / 5</span>
              <FeedbackBadge tone={getFeedbackCategoryTone(selectedRecord.category)}>{selectedRecord.category}</FeedbackBadge>
              <FeedbackBadge tone={getFeedbackVisibilityTone(selectedRecord.visibility)} icon={selectedRecord.visibility === "private" ? Lock : Globe}>
                {selectedRecord.visibility === "private" ? "Private" : "Public"}
              </FeedbackBadge>
              {selectedRecord.publicStatus && (
                <FeedbackBadge tone={getFeedbackStatusTone(selectedRecord.publicStatus)}>
                  {selectedRecord.publicStatus[0].toUpperCase() + selectedRecord.publicStatus.slice(1)}
                </FeedbackBadge>
              )}
            </div>
            {selectedRecord.publicStatus && <p className="text-sm text-muted-foreground">{publicStatusNote(selectedRecord.publicStatus)}</p>}
            <p className="border-l-2 border-signal pl-3 text-sm leading-relaxed">{selectedRecord.comment}</p>
            {([
              ["Strengths", selectedRecord.direction === "received" ? selectedRecord.strengths : selectedRecord.whatWorkedWell, "strength"],
              [selectedRecord.direction === "received" ? "Areas to develop" : "What could improve", selectedRecord.direction === "received" ? selectedRecord.areasToDevelop : selectedRecord.whatCouldImprove, "areas"],
            ] as const).map(([label, items, tone]) => (items?.length ?? 0) > 0 && (
              <section key={label}>
                <h3 className={`mb-2 text-sm font-semibold ${tone === "strength" ? feedbackSectionLabelStyles.strengths : feedbackSectionLabelStyles.areas}`}>
                  {selectedRecord.direction === "given" && tone === "strength" ? "What worked well" : label}
                </h3>
                <div className="flex flex-wrap gap-2">{items!.map((x) => <FeedbackBadge key={x} tone={tone}>{x}</FeedbackBadge>)}</div>
              </section>
            ))}
          </>
        )}
      </SidePanel>

      {/* ── Feedback submission modal ── */}
      {showSubmitModal && (
        <div
          className="fixed inset-0 bg-overlay z-50 flex items-center justify-center p-4"
          onClick={closeSubmitModal}
        >
          <div
            ref={submitModalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-modal-title"
            className="bg-[var(--bg-main)] rounded-xl shadow-2xl w-full max-w-[520px] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 sm:p-7 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="submit-modal-title" className="text-xl font-bold">
                    Add feedback
                  </h2>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    Share feedback about a company that interviewed you and accepted you for
                    training.
                  </p>
                </div>
                <button
                  onClick={closeSubmitModal}
                  aria-label="Close"
                  className="p-2 hover:bg-muted rounded-lg shrink-0 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!hasEligibleCompanies ? (
                /* ── No eligible companies ── */
                <>
                  <div className="py-6 text-center space-y-3">
                    <h3 className="font-bold text-lg">No eligible companies yet</h3>
                    <p className="text-sm text-[var(--text-muted)] max-w-xs mx-auto">
                      You can give feedback after a company interviews you, marks your interview as
                      passed, and accepts you for training.
                    </p>
                  </div>
                  <Button variant="outline" className="w-full" onClick={closeSubmitModal}>
                    Close
                  </Button>
                </>
              ) : (
                /* ── Submission form ── */
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {/* Company field */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">Company</label>
                    <p className="text-xs text-[var(--text-muted)] mb-3">
                      Only companies that interviewed you, passed your interview, and accepted you
                      for training are shown.
                    </p>

                    {ELIGIBLE_COMPANIES_DEMO.length === 1 ? (
                      /* Single eligible company — read-only card */
                      <div className="flex items-center gap-3 p-3 rounded-lg border border-[var(--border-main)] bg-[var(--bg-secondary)]">
                        <InitialsAvatar name={ELIGIBLE_COMPANIES_DEMO[0].name} kind="company" size="sm" className="size-10" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm">{ELIGIBLE_COMPANIES_DEMO[0].name}</p>
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {ELIGIBLE_COMPANIES_DEMO[0].opportunity}
                          </p>
                        </div>
                        <FeedbackBadge tone="published" className="shrink-0">
                          Accepted for training
                        </FeedbackBadge>
                      </div>
                    ) : (
                      /* Multiple eligible companies — dropdown */
                      <select
                        value={submitCompanyId}
                        onChange={(e) => setSubmitCompanyId(e.target.value)}
                        aria-describedby={submitErrors.company ? "company-error" : undefined}
                        className="w-full px-3 py-2 rounded-md border border-input bg-[var(--bg-main)] text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <option value="">Select an eligible company</option>
                        {ELIGIBLE_COMPANIES_DEMO.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    )}

                    {submitErrors.company && (
                      <p id="company-error" className="text-xs text-status-negative mt-1" role="alert">
                        {submitErrors.company}
                      </p>
                    )}
                  </div>

                  {/* Rating */}
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Overall rating <span className="text-status-negative">*</span>
                    </label>
                    <StarRatingInput
                      value={submitRating}
                      onChange={(v) => {
                        setSubmitRating(v);
                        if (v > 0) setSubmitErrors((e) => ({ ...e, rating: "" }));
                      }}
                      error={submitErrors.rating}
                    />
                  </div>

                  {/* Comment */}
                  <div>
                    <label htmlFor="submit-comment" className="block text-sm font-semibold mb-2">
                      Your feedback <span className="text-status-negative">*</span>
                    </label>
                    <textarea
                      id="submit-comment"
                      rows={5}
                      maxLength={1000}
                      value={submitComment}
                      onChange={(e) => {
                        setSubmitComment(e.target.value);
                        if (e.target.value.trim()) setSubmitErrors((err) => ({ ...err, comment: "" }));
                      }}
                      placeholder="Describe your interview experience and communication with the company."
                      aria-describedby={
                        [submitErrors.comment ? "comment-error" : "", "comment-counter"]
                          .filter(Boolean)
                          .join(" ") || undefined
                      }
                      className="w-full px-3 py-2 rounded-md border border-input bg-[var(--bg-main)] text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    />
                    <div className="flex justify-between mt-1">
                      {submitErrors.comment ? (
                        <p id="comment-error" className="text-xs text-status-negative" role="alert">
                          {submitErrors.comment}
                        </p>
                      ) : (
                        <span />
                      )}
                      <span
                        id="comment-counter"
                        className="text-xs text-[var(--text-muted)]"
                        aria-live="polite"
                      >
                        {submitComment.length} / 1000
                      </span>
                    </div>
                  </div>

                  {/* Submission error */}
                  {submitError && (
                    <p className="text-sm text-status-negative bg-status-negative-bg p-3 rounded-lg border border-transparent" role="alert">
                      {submitError}
                    </p>
                  )}

                  {/* Footer actions */}
                  <div className="flex gap-3 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={closeSubmitModal}
                      disabled={submitBusy}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={submitBusy}
                    >
                      {submitBusy ? "Submitting…" : "Submit feedback"}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
