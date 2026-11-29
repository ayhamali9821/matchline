import React, { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ExternalLink, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { CenterDialog } from "../ui/SidePanel";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { COMPANY_ID, COMPANY_NAME, candidateById, decideAfterInterview, markNoShow, type Entry, type RejectReason, type Verdict } from "../../data/hiring";
import { INTERVIEW_VISIBLE } from "../../data/softSkills";
import { getTaxonomy, levelText } from "../../data/taxonomy";
import { submitEvidenceReport } from "../../data/admin";
import { cn } from "../../utils/cn";

// Decision after an interview (plan/FRONTEND_PLAN_V2.md 5c, company 5). Five short steps:
// decision + reason, technical skills (As described / Stronger / Weaker with a gap 1-5, and the
// evidence question at 8+), the 6 interview-visible soft skills, feedback + private note, review.
// The company never sees how much a student's level drops; the backend decides that.

const REASONS: { key: RejectReason; title: string }[] = [
  { key: "better-fit", title: "Better fit found" }, { key: "skill", title: "Skill gap" }, { key: "behavior", title: "Behaviour gap" }, { key: "both", title: "Skill and behaviour gap" },
];
const GAPS = ["Small slips; knows it overall.", "Needed help on some common tasks.", "Clearly below the level they claimed.", "The basics were shaky.", "Could not show the skill at all."];
const EVIDENCE_REASONS = ["Not the student's work", "Broken link", "Doesn't show the skill"];
type Rating = { verdict?: Verdict; gap?: number; evidence?: "valid" | "not-valid"; evidenceReason?: string };
// Demo proof links the student attached for skills at 8+ (from their profile).
const PROOF: Record<string, string[]> = { React: ["github.com/student/shop-dashboard"], JavaScript: ["github.com/student/chat-app"], "UI Design": ["behance.net/student"] };

function VerdictRow({ name, sub, value, onChange, showEvidence }: { name: string; sub?: string; value: Rating; onChange: (r: Rating) => void; showEvidence?: string[] }) {
  return (
    <li className="space-y-2 rounded-md border border-card-border p-3">
      <div><p className="font-medium">{name}</p>{sub && <p className="text-xs text-muted-foreground">{sub}</p>}</div>
      <div role="radiogroup" aria-label={`${name}: did the student show this?`} className="flex flex-wrap gap-1.5">
        {([["as-described", "As described"], ["stronger", "Stronger"], ["weaker", "Weaker"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={value.verdict === k} onClick={() => onChange({ ...value, verdict: k, gap: k === "weaker" ? value.gap : undefined })}
            className={cn("rounded-full px-3 py-1.5 text-sm", value.verdict === k ? (k === "weaker" ? "bg-status-waiting-bg font-medium text-status-waiting ring-1 ring-status-waiting" : "bg-signal-tint font-medium text-signal ring-1 ring-signal") : "bg-muted hover:bg-quiet-hover")}>{l}</button>
        ))}
      </div>
      {value.verdict === "weaker" && (
        <div role="radiogroup" aria-label={`${name}: how big is the gap?`} className="grid gap-1">
          {GAPS.map((t, i) => (
            <label key={i} className={cn("flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm", value.gap === i + 1 ? "bg-status-waiting-bg" : "hover:bg-quiet-hover")}>
              <input type="radio" name={`gap-${name}`} checked={value.gap === i + 1} onChange={() => onChange({ ...value, gap: i + 1 })} className="mt-0.5 accent-[var(--signal)]" /><span><b>{i + 1}</b> · {t}</span>
            </label>
          ))}
        </div>
      )}
      {showEvidence && (
        <div className="space-y-2 rounded-md bg-muted p-3 text-sm">
          <p className="font-medium">Is the evidence valid?</p>
          <ul>{showEvidence.map((l) => <li key={l}><a href={`https://${l}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{l}<ExternalLink className="size-3.5" /></a></li>)}</ul>
          <div className="flex flex-wrap gap-1.5">{([["valid", "Valid"], ["not-valid", "Not valid"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={value.evidence === k} onClick={() => onChange({ ...value, evidence: k })} className={cn("rounded-full px-3 py-1 text-sm", value.evidence === k ? "bg-primary text-primary-foreground" : "bg-card")}>{l}</button>)}</div>
          {value.evidence === "not-valid" && <select value={value.evidenceReason ?? ""} onChange={(e) => onChange({ ...value, evidenceReason: e.target.value })} aria-label="Why it's not valid" className="h-9 w-full rounded-md border border-input bg-card px-2"><option value="">Why?</option>{EVIDENCE_REASONS.map((r) => <option key={r}>{r}</option>)}</select>}
          {value.evidence === "not-valid" && <p className="text-xs text-muted-foreground">This goes to the Matchline team to confirm. The student can appeal.</p>}
        </div>
      )}
    </li>
  );
}

export function DecisionDialog({ entry, open, onOpenChange, initial }: { entry: Entry; open: boolean; onOpenChange: (o: boolean) => void; initial?: "offer" | "not-selected" }) {
  const cand = candidateById(entry.candidateId);
  const opp = OPPORTUNITIES.find((o) => o.id === entry.opportunityId)!;
  const [step, setStep] = useState(0);
  const [decision, setDecision] = useState<"offer" | "not-selected" | undefined>(initial);
  const [reason, setReason] = useState<RejectReason>();
  const [tech, setTech] = useState<Record<string, Rating>>({});
  const [soft, setSoft] = useState<Record<string, Rating>>({});
  const [feedback, setFeedback] = useState(""), [note, setNote] = useState(""), [idChecked, setIdChecked] = useState(false);
  const [noShow, setNoShow] = useState(false);

  const shared = useMemo(() => {
    const req = [...opp.matchDetails.strong, ...opp.matchDetails.missing].map((s) => s.toLowerCase());
    return cand.skills.filter((s) => req.includes(s.name.toLowerCase()));
  }, [cand, opp]);
  const skillId = (name: string) => getTaxonomy().skills.find((s) => s.name.toLowerCase() === name.toLowerCase())?.id;
  const ratingOk = (r?: Rating) => !!r?.verdict && (r.verdict !== "weaker" || !!r.gap);
  const techDone = shared.every((s) => ratingOk(tech[s.name]) && (s.level < 8 || !PROOF[s.name] || (tech[s.name]?.evidence && (tech[s.name]!.evidence === "valid" || tech[s.name]!.evidenceReason))));
  const softDone = INTERVIEW_VISIBLE.every((k) => ratingOk(soft[k]));
  const anyWeakerTech = shared.some((s) => tech[s.name]?.verdict === "weaker");
  const anyWeakerSoft = INTERVIEW_VISIBLE.some((k) => soft[k]?.verdict === "weaker");
  const reasonConflict = (reason === "skill" || reason === "both") && step >= 1 && techDone && !anyWeakerTech ? "You chose Skill gap, so at least one skill must be Weaker." :
    (reason === "behavior" || reason === "both") && step >= 2 && softDone && !anyWeakerSoft ? "You chose Behaviour gap, so at least one soft skill must be Weaker." : "";
  const feedbackOk = decision === "offer" || feedback.trim().length >= 50;
  const canNext = [!!decision && (decision === "offer" || !!reason), techDone && !(reason === "skill" || reason === "both") || (techDone && anyWeakerTech), softDone && (!(reason === "behavior" || reason === "both") || anyWeakerSoft), feedbackOk, true][step];
  const titles = ["Decision", "Technical skills", "Soft skills seen in the interview", "Feedback", "Review"];

  const reset = () => { setStep(0); setDecision(initial); setReason(undefined); setTech({}); setSoft({}); setFeedback(""); setNote(""); setIdChecked(false); setNoShow(false); };
  const close = () => { reset(); onOpenChange(false); };
  const submit = () => {
    decideAfterInterview(entry.id, {
      decision: decision!, reason,
      skills: shared.map((s) => ({ name: s.name, declared: s.level, verdict: tech[s.name].verdict!, gap: tech[s.name].gap, evidence: tech[s.name].evidence, evidenceReason: tech[s.name].evidenceReason })),
      soft: INTERVIEW_VISIBLE.map((k) => ({ name: k, verdict: soft[k].verdict!, gap: soft[k].gap })),
      feedback: feedback.trim(), privateNote: note.trim(), idChecked,
    });
    for (const s of shared) if (tech[s.name]?.evidence === "not-valid") submitEvidenceReport(COMPANY_ID, COMPANY_NAME, entry.candidateId, cand.name, s.name, s.level, PROOF[s.name] ?? [], tech[s.name].evidenceReason ?? "", new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }));
    toast.success(decision === "offer" ? `Offer sent to ${cand.name}.` : `${cand.name} has been told. Your ratings update their verified levels.`);
    close();
  };

  if (noShow) return (
    <CenterDialog open={open} onOpenChange={(o) => !o && close()} title={`${cand.name} didn't come?`}
      footer={<><Button variant="quiet" onClick={() => setNoShow(false)}>Back</Button><Button variant="danger" onClick={() => { markNoShow(entry.id); toast("Recorded as a no-show."); close(); }}>Record a no-show</Button></>}>
      <p>Use this only if the student didn't attend and didn't cancel at least 24 hours before. It's recorded on their profile; repeated no-shows go to the Matchline team.</p>
    </CenterDialog>
  );

  return (
    <CenterDialog open={open} onOpenChange={(o) => !o && close()} width="max-w-2xl" title={<span>{cand.name} · {titles[step]} <span className="text-sm font-normal text-muted-foreground">({step + 1} of 5)</span></span>}
      footer={<>
        {step > 0 ? <Button variant="quiet" onClick={() => setStep(step - 1)}><ArrowLeft className="size-4" />Back</Button> : <Button variant="quiet" onClick={() => setNoShow(true)}><UserX className="size-4" />Didn't come</Button>}
        {step < 4 ? <Button disabled={!canNext} onClick={() => setStep(step + 1)}>Next<ArrowRight className="size-4" /></Button>
          : <Button variant={decision === "offer" ? "primary" : "danger"} onClick={submit}><Check className="size-4" />{decision === "offer" ? "Send offer" : "Send decision"}</Button>}
      </>}>
      <div className="space-y-4">
        {step === 0 && <>
          <p className="text-muted-foreground">{opp.title}. After the interview, rate what you saw. It keeps students' profiles honest.</p>
          <div className="grid gap-2 sm:grid-cols-2">{([["offer", "Send offer"], ["not-selected", "Not selected"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={decision === k} onClick={() => setDecision(k)} className={cn("rounded-md border p-4 text-left font-medium", decision === k ? "border-signal bg-signal-tint" : "border-card-border")}>{l}</button>)}</div>
          {decision === "not-selected" && <fieldset><legend className="mb-2 font-medium">Main reason</legend><div className="grid gap-2 sm:grid-cols-2">{REASONS.map((r) => <button key={r.key} type="button" aria-pressed={reason === r.key} onClick={() => setReason(r.key)} className={cn("rounded-md border p-3 text-left text-sm", reason === r.key ? "border-signal bg-signal-tint font-medium" : "border-card-border")}>{r.title}</button>)}</div></fieldset>}
        </>}
        {step === 1 && <>
          <p className="text-sm text-muted-foreground">Only the skills this role needs and the student listed. Did the student show each one at their level?</p>
          {shared.length === 0 ? <p className="text-sm">No shared skills to rate.</p> : <ul className="space-y-2">{shared.map((s) => (
            <VerdictRow key={s.name} name={`${s.name} · student's level ${s.level}/10`} sub={skillId(s.name) ? levelText(skillId(s.name)!, Math.max(1, s.level), "cs") : undefined} value={tech[s.name] ?? {}} onChange={(r) => setTech({ ...tech, [s.name]: r })} showEvidence={s.level >= 8 ? PROOF[s.name] : undefined} />
          ))}</ul>}
        </>}
        {step === 2 && <>
          <p className="text-sm text-muted-foreground">Only skills you can see in an interview. Teamwork, planning and the like show in training, so they aren't rated here. These move a profile only a little.</p>
          <ul className="space-y-2">{INTERVIEW_VISIBLE.map((k) => <VerdictRow key={k} name={k} value={soft[k] ?? {}} onChange={(r) => setSoft({ ...soft, [k]: r })} />)}</ul>
        </>}
        {step === 3 && <>
          <label className="block"><span className="mb-1 block font-medium">Feedback for {cand.name} {decision === "not-selected" ? <span className="font-normal text-muted-foreground">(required, 50+ characters; only they see it)</span> : <span className="font-normal text-muted-foreground">(optional)</span>}</span>
            <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={4} placeholder="What went well, and the one thing to work on." className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" />
            {decision === "not-selected" && <span className="text-xs tabular-nums text-muted-foreground">{feedback.trim().length}/50</span>}</label>
          <label className="block"><span className="mb-1 block font-medium">Private note <span className="font-normal text-muted-foreground">(only your company sees it)</span></span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={idChecked} onChange={(e) => setIdChecked(e.target.checked)} className="size-4 accent-[var(--signal)]" />I checked the student's ID or student card</label>
        </>}
        {step === 4 && <>
          <dl className="divide-y divide-divider rounded-md border border-card-border text-sm">
            <div className="flex gap-3 p-3"><dt className="w-28 shrink-0 text-muted-foreground">Decision</dt><dd>{decision === "offer" ? "Send offer" : `Not selected · ${REASONS.find((r) => r.key === reason)?.title}`}</dd></div>
            <div className="flex gap-3 p-3"><dt className="w-28 shrink-0 text-muted-foreground">Technical</dt><dd>{shared.map((s) => `${s.name}: ${tech[s.name]?.verdict === "weaker" ? `weaker (gap ${tech[s.name]?.gap})` : tech[s.name]?.verdict?.replace("-", " ")}${tech[s.name]?.evidence === "not-valid" ? ", evidence not valid" : ""}`).join(" · ") || "—"}</dd></div>
            <div className="flex gap-3 p-3"><dt className="w-28 shrink-0 text-muted-foreground">Soft</dt><dd>{INTERVIEW_VISIBLE.filter((k) => soft[k]?.verdict !== "as-described").map((k) => `${k}: ${soft[k]?.verdict === "weaker" ? `weaker (gap ${soft[k]?.gap})` : soft[k]?.verdict}`).join(" · ") || "All as described"}</dd></div>
          </dl>
          <p className="flex items-start gap-2 rounded-md bg-muted p-3 text-sm"><AlertTriangle className="mt-0.5 size-4 shrink-0" />Your ratings update the student's verified levels. How much they change depends on platform rules.</p>
        </>}
        {reasonConflict && <p role="alert" className="text-sm text-danger">{reasonConflict}</p>}
      </div>
    </CenterDialog>
  );
}
