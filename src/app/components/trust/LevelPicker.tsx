import React from "react";
import { AlertTriangle, Link2, Plus, X } from "lucide-react";
import { cn } from "../../utils/cn";
import { bandOf, fieldOfTrack, levelText, needsProof } from "../../data/taxonomy";

// Skill level 1-10 (plan V2 ground rule 4). Every number shows its meaning for the student's
// field, the interview test line for its band, and asks for proof at 8+. Used in sign-up,
// Edit profile (new skill) and the company's minimum level in Create opportunity.

export const HONESTY = {
  open: "Companies will test what you claim. An honest 6 beats a fake 9: a lower rating that holds up keeps your profile strong.",
  proof: "Level 8+ needs proof. The company will check your links in the interview. Links that aren't yours will lower your profile.",
  many: "You rated several skills 9 or higher. Most students at your stage are between 4 and 7. Want to check again?",
  review: "Your skill levels are what companies will test. You can raise them later step by step, but companies' ratings count more than your own.",
};

export function LevelPicker({ skillId, skillName, track, value, onChange, evidence, onEvidence, mode = "student", min = 1 }: {
  skillId: string; skillName: string; track: string; value: number; onChange: (v: number) => void;
  evidence?: string[]; onEvidence?: (links: string[]) => void;
  /** "company" hides the proof field and talks about the role's minimum. */
  mode?: "student" | "company";
  /** Lowest selectable level (raising a skill starts above the current one). */
  min?: number;
}) {
  const field = fieldOfTrack(track);
  const id = `lvl-${skillId}`;
  const links = evidence ?? [];
  return (
    <div className="space-y-3">
      <div role="radiogroup" aria-labelledby={`${id}-label`} className="flex flex-wrap gap-1.5">
        <span id={`${id}-label`} className="sr-only">{skillName} level</span>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const on = n === value, off = n < min;
          return (
            <button key={n} type="button" role="radio" aria-checked={on} disabled={off} onClick={() => onChange(n)} title={levelText(skillId, n, track)}
              className={cn("grid size-10 place-items-center rounded-md border text-sm font-semibold tabular-nums transition-colors",
                on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:border-secondary-border-hover",
                n >= 8 && !on && "border-dashed", off && "cursor-not-allowed opacity-40")}>
              {n}
            </button>
          );
        })}
      </div>
      {value > 0 && (
        <div className="rounded-md bg-muted p-3 text-sm" aria-live="polite">
          <p><span className="font-semibold">{value} of 10.</span> {levelText(skillId, value, track)}</p>
          <p className="mt-1 text-muted-foreground">{mode === "company" ? `Students at this level: ${field.interview[bandOf(value)].replace(/^You/, "they").replace(/your/g, "their")}` : `In the interview: ${field.interview[bandOf(value)]}`}</p>
        </div>
      )}
      {mode === "student" && needsProof(value) && (
        <div className="space-y-2">
          <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{HONESTY.proof}</p>
          <p className="text-sm font-medium">Proof <span className="font-normal text-muted-foreground">({field.proof})</span></p>
          {links.map((l, i) => (
            <div key={i} className="flex gap-2">
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border border-input bg-card px-3 text-sm focus-within:border-signal">
                <Link2 className="size-4 text-muted-foreground" aria-hidden="true" />
                <input value={l} onChange={(e) => onEvidence?.(links.map((x, j) => (j === i ? e.target.value : x)))} placeholder="https://" aria-label={`Proof link ${i + 1}`} className="min-w-0 flex-1 bg-transparent outline-none" />
              </label>
              <button type="button" aria-label="Remove link" onClick={() => onEvidence?.(links.filter((_, j) => j !== i))} className="grid size-10 place-items-center rounded-md hover:bg-quiet-hover"><X className="size-4" /></button>
            </div>
          ))}
          {links.length < 3 && <button type="button" onClick={() => onEvidence?.([...links, ""])} className="inline-flex items-center gap-1 text-sm underline underline-offset-2"><Plus className="size-4" />Add a link</button>}
        </div>
      )}
    </div>
  );
}
