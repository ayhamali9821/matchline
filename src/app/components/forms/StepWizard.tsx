import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "../../utils/cn";

// Multi-step form for sign-up and Create opportunity (plan V2 phase 2): progress bar, Back/Next,
// autosave of the step and the data, resume at the same step after a reload.

export interface WizardStep { id: string; title: string; hint?: string; valid?: boolean; render: () => React.ReactNode }

export function useAutosave<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); if (raw) return { ...initial, ...JSON.parse(raw) }; } catch { /* storage blocked */ }
    return initial;
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ } }, [key, value]);
  const clear = () => { try { localStorage.removeItem(key); } catch { /* storage blocked */ } };
  return [value, setValue, clear];
}

export function StepWizard({ storageKey, steps, onFinish, finishLabel = "Finish", saving }: {
  storageKey: string; steps: WizardStep[]; onFinish: () => void; finishLabel?: string; saving?: boolean;
}) {
  const [pos, setPos] = useAutosave(`${storageKey}:step`, { i: 0 });
  const i = Math.min(pos.i, steps.length - 1);
  const step = steps[i];
  const go = (n: number) => { setPos({ i: n }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const last = i === steps.length - 1;
  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <nav aria-label="Progress">
        <ol className="flex gap-1.5">
          {steps.map((s, n) => (
            <li key={s.id} className="flex-1">
              <button type="button" disabled={n > i} onClick={() => go(n)} aria-current={n === i ? "step" : undefined} aria-label={`Step ${n + 1}: ${s.title}`}
                className={cn("block h-1.5 w-full rounded-full", n < i ? "bg-foreground" : n === i ? "bg-signal" : "bg-muted", n < i && "cursor-pointer")} />
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-muted-foreground">Step {i + 1} of {steps.length}</p>
      </nav>
      <header>
        <h1 className="text-2xl font-semibold">{step.title}</h1>
        {step.hint && <p className="mt-1 text-muted-foreground">{step.hint}</p>}
      </header>
      <div className="space-y-5">{step.render()}</div>
      <div className="flex items-center justify-between gap-3 border-t border-divider pt-5">
        <Button variant="quiet" disabled={i === 0} onClick={() => go(i - 1)}><ArrowLeft className="size-4" />Back</Button>
        <span className="text-xs text-muted-foreground">Saved on this device</span>
        {last
          ? <Button disabled={step.valid === false} loading={saving} onClick={onFinish}><Check className="size-4" />{finishLabel}</Button>
          : <Button disabled={step.valid === false} onClick={() => go(i + 1)}>Next<ArrowRight className="size-4" /></Button>}
      </div>
    </div>
  );
}
