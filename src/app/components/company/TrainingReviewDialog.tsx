import React, { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { CenterDialog } from "../ui/SidePanel";
import { cn } from "../../utils/cn";

// End-of-training review (plan V2 company 6): one short review, no skill ratings and no effect on
// the student's levels. It feeds the company's Training track record and its interview accuracy.

export interface TrainingReview { completion: "Completed" | "Left early" | "Stopped by company"; performance: number; wouldHire: "Yes" | "Maybe" | "No"; feedback: string }

export function TrainingReviewDialog({ open, onOpenChange, student, role, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; student: string; role: string; onSave: (r: TrainingReview) => void }) {
  const [r, setR] = useState<TrainingReview>({ completion: "Completed", performance: 0, wouldHire: "Maybe", feedback: "" });
  const pill = (on: boolean) => cn("rounded-full px-3 py-1.5 text-sm", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover");
  return (
    <CenterDialog open={open} onOpenChange={onOpenChange} title={`Training review · ${student}`} width="max-w-lg"
      footer={<><Button variant="quiet" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!r.performance || r.feedback.trim().length < 20} onClick={() => { onSave(r); onOpenChange(false); toast.success("Thanks. This appears in your training track record."); }}>Send review</Button></>}>
      <div className="space-y-4">
        <p className="text-muted-foreground">{role}. This doesn't change {student}'s skill levels. It shows students how your trainings go.</p>
        <fieldset><legend className="mb-2 font-medium">Did they finish?</legend><div className="flex flex-wrap gap-2">{(["Completed", "Left early", "Stopped by company"] as const).map((c) => <button key={c} type="button" aria-pressed={r.completion === c} onClick={() => setR({ ...r, completion: c })} className={pill(r.completion === c)}>{c}</button>)}</div></fieldset>
        <fieldset><legend className="mb-2 font-medium">Overall performance</legend>
          <div role="radiogroup" aria-label="Overall performance" className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={r.performance === n} aria-label={`${n} of 5`} onClick={() => setR({ ...r, performance: n })}><Star className={cn("size-7", n <= r.performance ? "fill-rating text-rating" : "text-divider")} /></button>)}</div></fieldset>
        <fieldset><legend className="mb-2 font-medium">Would you hire them?</legend><div className="flex gap-2">{(["Yes", "Maybe", "No"] as const).map((w) => <button key={w} type="button" aria-pressed={r.wouldHire === w} onClick={() => setR({ ...r, wouldHire: w })} className={pill(r.wouldHire === w)}>{w}</button>)}</div></fieldset>
        <label className="block"><span className="mb-1 block font-medium">Short feedback for {student}</span>
          <textarea value={r.feedback} onChange={(e) => setR({ ...r, feedback: e.target.value })} rows={3} placeholder="At least 20 characters" className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" /></label>
      </div>
    </CenterDialog>
  );
}
