import React, { useMemo, useState } from "react";
import { ArrowLeft, Check, Info } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { CenterDialog } from "../ui/SidePanel";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { candidateById, rejectAfterInterview, rejectAtScreen, type Entry, type RejectReason, type Severity } from "../../data/hiring";
import { cn } from "../../utils/cn";

// Rejection. Before an interview it is a plain screening rejection (one confirm, no effect
// on the student). After an interview the company must give a reason in under 15
// seconds, with no text boxes: Better fit / Skill gap / Behaviour gap / Both.

const REASONS: { key: RejectReason; title: string; text: string }[] = [
  { key: "better-fit", title: "Better fit found", text: "Another candidate fits this role better. Nothing changes on the student's profile." },
  { key: "skill", title: "Skill gap", text: "A required skill was below the level on the profile." },
  { key: "behavior", title: "Behaviour gap", text: "Communication, teamwork or another trait fell short." },
  { key: "both", title: "Skill and behaviour gap", text: "Both of the above." },
];

const LEGEND = (n: number) =>
  n === 0 ? "Showed no knowledge of this skill."
  : n <= 3 ? "Surface knowledge only, no more than the general terms."
  : n <= 6 ? "Beginner to intermediate, clearly below the level on the profile."
  : n === 7 ? "Solid basics, but missing the depth this role needs."
  : "Advanced and convincing. Pick this when the gap is in another skill.";

const SEVERITIES: { key: Severity; label: string }[] = [{ key: "mild", label: "Mild" }, { key: "clear", label: "Clear" }, { key: "severe", label: "Severe" }];

export function RejectDialog({ entry, open, onOpenChange }: { entry: Entry | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [reason, setReason] = useState<RejectReason | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [traits, setTraits] = useState<Record<string, Severity>>({});
  const [step, setStep] = useState<"reason" | "detail" | "confirm">("reason");
  const [quick, setQuick] = useState("");

  const cand = entry ? candidateById(entry.candidateId) : null;
  const opp = entry ? OPPORTUNITIES.find((o) => o.id === entry.opportunityId) : null;
  const afterInterview = !!entry && (entry.stage === "Interview" || !!entry.interview);

  // Only skills both the role asks for and the student declared can be rated.
  const shared = useMemo(() => {
    if (!cand || !opp) return [];
    const required = [...opp.matchDetails.strong, ...opp.matchDetails.missing].map((s) => s.toLowerCase());
    return cand.skills.filter((s) => required.includes(s.name.toLowerCase()));
  }, [cand, opp]);

  const reset = () => { setQuick(""); setReason(null); setScores({}); setTraits({}); setStep("reason"); };
  const close = (o: boolean) => { if (!o) reset(); onOpenChange(o); };
  const needsSkills = reason === "skill" || reason === "both";
  const needsTraits = reason === "behavior" || reason === "both";
  const skillsDone = !needsSkills || shared.every((s) => scores[s.name] !== undefined);
  const traitsDone = !needsTraits || Object.keys(traits).length > 0;
  const gaps = shared.filter((s) => scores[s.name] !== undefined && scores[s.name] < s.level).map((s) => s.name);

  const confirm = () => {
    if (!entry || !cand) return;
    if (!afterInterview) {
      rejectAtScreen(entry.id);
      toast(`${cand.name} was not shortlisted. Their profile is unchanged.`);
    } else {
      rejectAfterInterview(entry.id, {
        reason: reason!,
        skills: needsSkills ? shared.map((s) => ({ name: s.name, declared: s.level, observed: scores[s.name] })) : undefined,
        traits: needsTraits ? Object.entries(traits).map(([name, severity]) => ({ name, severity })) : undefined,
      });
      toast(`${cand.name} was told the role is closed for them.`);
    }
    close(false);
  };

  if (!entry || !cand || !opp) return null;

  if (!afterInterview) {
    return (
      <CenterDialog open={open} onOpenChange={close} title={`Not a fit: ${cand.name}?`}
        footer={<><Button variant="secondary" onClick={() => close(false)}>Cancel</Button><Button variant="danger" disabled={!quick} onClick={confirm}>Send answer</Button></>}>
        <p className="text-muted-foreground">Every applicant gets an answer. There was no interview, so their profile doesn't change and they can apply to your other roles.</p>
        <fieldset className="mt-3"><legend className="mb-2 font-medium">Quick reason <span className="font-normal text-muted-foreground">(the student sees it)</span></legend>
          <div className="flex flex-wrap gap-2">{["Skills don't match yet", "Seats filled", "Availability doesn't match", "Looking for a different track"].map((q) => (
            <button key={q} type="button" aria-pressed={quick === q} onClick={() => setQuick(q)} className={cn("rounded-full px-3 py-1.5 text-sm", quick === q ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted")}>{q}</button>))}</div>
        </fieldset>
      </CenterDialog>
    );
  }

  return (
    <CenterDialog open={open} onOpenChange={close} width="max-w-2xl"
      title={step === "confirm" ? "Check before you confirm" : `Reject after interview: ${cand.name}`}
      footer={step === "reason" ? (
        <><Button variant="secondary" onClick={() => close(false)}>Cancel</Button>
          <Button disabled={!reason} onClick={() => setStep(reason === "better-fit" ? "confirm" : "detail")}>Next</Button></>
      ) : step === "detail" ? (
        <><Button variant="quiet" onClick={() => setStep("reason")}><ArrowLeft className="size-4" />Back</Button>
          <Button disabled={!skillsDone || !traitsDone} onClick={() => setStep("confirm")}>Next</Button></>
      ) : (
        <><Button variant="quiet" onClick={() => setStep(reason === "better-fit" ? "reason" : "detail")}><ArrowLeft className="size-4" />Back</Button>
          <Button variant="danger" onClick={confirm}>Confirm rejection</Button></>
      )}
    >
      <p className="-mt-1 mb-4 text-muted-foreground">{opp.title}. Pick only, no writing. It takes a few seconds.</p>

      {step === "reason" && (
        <div role="radiogroup" aria-label="Main reason" className="grid gap-3 sm:grid-cols-2">
          {REASONS.map((r, i) => (
            <button key={r.key} type="button" role="radio" aria-checked={reason === r.key} onClick={() => setReason(r.key)}
              className={cn("rounded-lg border p-4 text-left transition-colors", i === 0 && "sm:col-span-2",
                reason === r.key ? "border-signal bg-signal-tint ring-1 ring-signal" : "border-card-border hover:border-secondary-border-hover")}>
              <span className="flex items-center justify-between font-semibold">{r.title}{reason === r.key && <Check className="size-4 text-signal" />}</span>
              <span className="mt-1 block text-muted-foreground">{r.text}</span>
            </button>
          ))}
        </div>
      )}

      {step === "detail" && (
        <div className="space-y-6">
          {needsSkills && (
            <section>
              <h3 className="font-semibold">Level you saw in the interview</h3>
              <p className="text-muted-foreground">Only skills this role asks for and the student listed.</p>
              <div className="mt-3 space-y-4">
                {shared.map((s) => {
                  const v = scores[s.name];
                  return (
                    <div key={s.name} className="rounded-md border border-card-border p-3">
                      <div className="flex items-baseline justify-between"><span className="font-medium">{s.name}</span><span className="text-xs text-muted-foreground">On the profile: {s.level}/10</span></div>
                      <div className="mt-2 grid grid-cols-11 gap-1" role="radiogroup" aria-label={`${s.name} level`}>
                        {Array.from({ length: 11 }, (_, n) => (
                          <button key={n} type="button" role="radio" aria-checked={v === n} onClick={() => setScores((p) => ({ ...p, [s.name]: n }))}
                            className={cn("h-8 rounded text-sm tabular-nums", v === n ? "bg-signal font-semibold text-on-signal" : n === s.level ? "border border-dashed border-secondary-border bg-card" : "bg-muted hover:bg-quiet-hover")}>
                            {n}
                          </button>
                        ))}
                      </div>
                      {v !== undefined && <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground"><Info className="mt-px size-3.5 shrink-0" />{v}/10: {LEGEND(v)}</p>}
                    </div>
                  );
                })}
                {shared.length === 0 && <p className="text-muted-foreground">This student listed none of the role's skills. Choose "Better fit found" instead.</p>}
              </div>
            </section>
          )}
          {needsTraits && (
            <section>
              <h3 className="font-semibold">Traits that fell short</h3>
              <p className="text-muted-foreground">From the student's profile. Pick each one and how strong the gap was.</p>
              <div className="mt-3 space-y-2">
                {cand.traits.map((t) => {
                  const on = traits[t.name];
                  return (
                    <div key={t.name} className={cn("flex flex-wrap items-center justify-between gap-2 rounded-md border p-3", on ? "border-signal" : "border-card-border")}>
                      <label className="flex items-center gap-2 font-medium">
                        <input type="checkbox" checked={!!on} onChange={() => setTraits((p) => { const n = { ...p }; if (n[t.name]) delete n[t.name]; else n[t.name] = "clear"; return n; })} className="size-4 accent-[var(--signal)]" />
                        {t.name}
                      </label>
                      {on && (
                        <div className="inline-flex rounded-md bg-muted p-0.5" role="radiogroup" aria-label={`${t.name} severity`}>
                          {SEVERITIES.map((s) => (
                            <button key={s.key} type="button" role="radio" aria-checked={on === s.key} onClick={() => setTraits((p) => ({ ...p, [t.name]: s.key }))}
                              className={cn("rounded-sm px-3 py-1 text-sm", on === s.key ? "bg-card font-semibold shadow-soft" : "text-muted-foreground")}>{s.label}</button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {step === "confirm" && (
        <div className="space-y-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md bg-muted p-3"><dt className="text-xs text-muted-foreground">Reason</dt><dd className="font-medium">{REASONS.find((r) => r.key === reason)?.title}</dd></div>
            <div className="rounded-md bg-muted p-3"><dt className="text-xs text-muted-foreground">Gaps reported</dt><dd className="font-medium">{[...gaps, ...Object.keys(traits)].join(", ") || "None"}</dd></div>
          </dl>
          <div className="rounded-md border border-signal bg-signal-tint p-3">
            <p className="font-semibold text-signal">What {cand.name.split(" ")[0]} will see</p>
            <p className="mt-1">"{opp.title} is closed for you. Thank you for interviewing."
              {reason !== "better-fit" && (gaps.length || Object.keys(traits).length) ? ` Plus a private tip to review ${[...gaps, ...Object.keys(traits)].join(", ")} before the next interview.` : ""}</p>
            <p className="mt-2 text-xs text-muted-foreground">Your company name and the numbers are never shown. A single report never changes a profile; only the same gap seen by another company does, and only slightly.</p>
          </div>
        </div>
      )}
    </CenterDialog>
  );
}
