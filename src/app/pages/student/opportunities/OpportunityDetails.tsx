import React from "react";
import { Link } from "react-router";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { AlertCircle, Bookmark, BookmarkCheck, Briefcase, CalendarDays, CheckCircle2, Info, MapPin, ShieldAlert, Users, X } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { MatchScore } from "../../../components/ui/MatchScore";
import { SkillChips } from "../../../components/ui/SkillChip";
import { InitialsAvatar } from "../../../components/ui/InitialsAvatar";
import { getCompanyById } from "../../../data/companyData";
import { reasonLine, type Opportunity } from "../../../data/opportunityDetails";
import type { EligibilityResult } from "../../../data/eligibilityPolicy";

function Eligibility({ result }: { result: EligibilityResult }) {
  const box = "flex items-start gap-3 rounded-md px-3 py-2.5 text-sm";
  if (result.status === "eligible")
    return <div className={`${box} bg-status-positive-bg text-status-positive`}><CheckCircle2 className="mt-0.5 size-4 shrink-0" />You can apply to this role.</div>;
  if (result.status === "already_applied")
    return <div className={`${box} bg-status-neutral-bg text-status-neutral`}><CheckCircle2 className="mt-0.5 size-4 shrink-0" /><span>You have applied to this role. Track it in <Link to="/student/my-activity" className="underline underline-offset-2">My activity</Link>.</span></div>;
  if (result.status === "ineligible")
    return (
      <div className={`${box} bg-status-negative-bg text-status-negative`}>
        <ShieldAlert className="mt-0.5 size-4 shrink-0" />
        <div><p className="font-semibold">You can't apply to this role yet.</p><ul className="mt-1 space-y-0.5">{result.reasons.map((r) => <li key={r}>{r}</li>)}</ul></div>
      </div>
    );
  return <div className={`${box} bg-status-waiting-bg text-status-waiting`}><Info className="mt-0.5 size-4 shrink-0" /><span>Applications are paused while the application rules are being finalised.</span></div>;
}

export interface ApplyState {
  message: string; setMessage: (v: string) => void;
  confirmed: boolean; setConfirmed: (v: boolean) => void;
  /** Things to know before applying (below the company's threshold, a hidden company, verified-only roles). */
  notes?: string[];
  submitting: boolean; error: string | null; submit: () => void;
}

// Opportunity details as a right-hand panel (O3). Radix handles Esc and focus return.
export function OpportunityDetails({
  opp, open, onOpenChange, saved, onSave, eligibility, apply, returnFocusTo,
}: {
  opp: Opportunity | null; open: boolean; onOpenChange: (o: boolean) => void;
  /** Element that opened the panel; focus goes back to it on close (K3). */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
  saved: boolean; onSave: () => void; eligibility: EligibilityResult | null; apply: ApplyState;
}) {
  return (
    <SheetPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <SheetPrimitive.Portal>
        <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:data-[state=open]:animate-none motion-reduce:data-[state=closed]:animate-none" />
        <SheetPrimitive.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            if (returnFocusTo?.current) {
              e.preventDefault();
              returnFocusTo.current.focus();
            }
          }}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col bg-card shadow-soft sm:inset-y-auto sm:right-4 sm:top-1/2 sm:-translate-y-1/2 sm:max-h-[calc(100dvh-2rem)] sm:rounded-lg sm:border sm:border-card-border data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right motion-reduce:data-[state=open]:animate-none motion-reduce:data-[state=closed]:animate-none"
        >
          {opp && eligibility && (
            <>
              <div className="flex items-start gap-3 border-b border-divider p-6">
                <InitialsAvatar name={opp.companyName} src={getCompanyById(opp.companyId)?.logo} kind="company" />
                <div className="min-w-0 flex-1">
                  <SheetPrimitive.Title className="font-display text-xl font-semibold leading-snug">{opp.title}</SheetPrimitive.Title>
                  <p className="text-sm text-muted-foreground">
                    <Link to={`/student/companies/${opp.companyId}`} className="underline-offset-2 hover:underline" onClick={() => onOpenChange(false)}>{opp.companyName}</Link> · {opp.city}
                  </p>
                </div>
                <SheetPrimitive.Close asChild>
                  <Button variant="quiet" size="sm" aria-label="Close details"><X className="size-4" /></Button>
                </SheetPrimitive.Close>
              </div>

              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
                <section className="flex items-center gap-4">
                  <MatchScore score={opp.matchScore} variant="pill" />
                  <div className="text-sm">
                    <h3 className="font-semibold">Why this match</h3>
                    <p className="text-muted-foreground">{reasonLine(opp.matchDetails.strong, opp.matchDetails.missing)}</p>
                    {opp.matchDetails.missing.length > 0 && (
                      <p className="mt-1 text-muted-foreground">Adding {opp.matchDetails.missing[0]} to your profile is the clearest way to raise this score.</p>
                    )}
                  </div>
                </section>

                <section>
                  <h3 className="mb-2 text-sm font-semibold">Skills for this role</h3>
                  <SkillChips matched={opp.matchDetails.strong} missing={opp.matchDetails.missing} editing />
                </section>

                <dl className="grid grid-cols-2 gap-4 text-sm">
                  {([
                    [MapPin, "Location", opp.city === opp.workModel ? opp.city : `${opp.city} · ${opp.workModel}`],
                    [CalendarDays, "Closes", new Date(opp.deadline).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })],
                    [Users, "Seats", `${opp.seats} intern${opp.seats === 1 ? "" : "s"} · ${opp.applicantsCount} applied`],
                    [Briefcase, "Duration", `${opp.durationWeeks} weeks`],
                  ] as const).map(([Icon, label, value]) => (
                    <div key={label} className="flex gap-2">
                      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <div><dt className="text-muted-foreground">{label}</dt><dd className="font-medium">{value}</dd></div>
                    </div>
                  ))}
                </dl>

                {opp.description && (
                  <section className="text-sm">
                    <h3 className="mb-1 font-semibold">About the role</h3>
                    <p className="max-w-prose text-muted-foreground">{opp.description}</p>
                  </section>
                )}

                <Eligibility result={eligibility} />

                {eligibility.status === "eligible" && (
                  <section className="space-y-4">
                    <div>
                      <label htmlFor="apply-message" className="mb-1.5 block text-sm font-medium">
                        Message to {opp.companyName} <span className="text-muted-foreground">(optional)</span>
                      </label>
                      <textarea id="apply-message" rows={3} value={apply.message} onChange={(e) => apply.setMessage(e.target.value)}
                        placeholder="A short note about why this role interests you"
                        className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm" />
                    </div>
                    <p className="text-sm text-muted-foreground">{opp.companyName} will see your profile, your skills, this match score and your message.</p>
                    {apply.notes?.map((n) => <p key={n} className="mb-2 flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertCircle className="mt-0.5 size-4 shrink-0" />{n}</p>)}
                    <label className="flex cursor-pointer items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={apply.confirmed} onChange={(e) => apply.setConfirmed(e.target.checked)} />
                      My profile is up to date and I agree to share it with {opp.companyName}.
                    </label>
                  </section>
                )}

                {apply.error && (
                  <p role="alert" className="flex items-start gap-2 rounded-md bg-status-negative-bg px-3 py-2 text-sm text-status-negative">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />{apply.error}
                  </p>
                )}
              </div>

              <div className="flex gap-2 border-t border-divider p-4">
                <Button variant="secondary" onClick={onSave} aria-pressed={saved}>
                  {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}{saved ? "Saved" : "Save"}
                </Button>
                {eligibility.status === "eligible" ? (
                  <Button className="flex-1" onClick={apply.submit} disabled={!apply.confirmed} loading={apply.submitting}>
                    Apply to {opp.companyName}
                  </Button>
                ) : (
                  <SheetPrimitive.Close asChild><Button variant="secondary" className="flex-1">Close</Button></SheetPrimitive.Close>
                )}
              </div>
            </>
          )}
        </SheetPrimitive.Content>
      </SheetPrimitive.Portal>
    </SheetPrimitive.Root>
  );
}
