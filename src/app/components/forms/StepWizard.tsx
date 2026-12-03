import React, { createContext, useContext, useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "../../utils/cn";

// Multi-step form used by sign-up and Create opportunity. Form error rules (plan/UX_REVIEW_PLAN.md):
// - Next / Finish are never disabled. On click with problems: scroll to the first problem and focus
//   it, mark each field (red border, ⚠, a specific message), and show a summary box with links
//   when there are 2 or more. Errors clear as soon as the field is fixed.
// - Steps in the progress bar can be visited freely; a step with known problems shows ⚠.
// - Back on the first step calls onExit (e.g. "Save as draft and leave?").
// Autosave of the step and the data; resume at the same step after a reload.

export interface StepError { field: string; message: string }
export interface WizardStep {
  id: string; title: string; hint?: string;
  /** Problems that block moving on. Each field id matches a <WizardField id>. */
  errors?: StepError[];
  /** Older steps without field-level errors: false blocks with a generic message. */
  valid?: boolean;
  render: () => React.ReactNode;
}

export function useAutosave<T>(key: string, initial: T): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); if (raw) return { ...initial, ...JSON.parse(raw) }; } catch { /* storage blocked */ }
    return initial;
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ } }, [key, value]);
  const clear = () => { try { localStorage.removeItem(key); } catch { /* storage blocked */ } };
  return [value, setValue, clear];
}

const ErrorsCtx = createContext<Map<string, string>>(new Map());
/** The error message for a field, shown only after the user tried to move on. */
export const useFieldError = (field: string) => useContext(ErrorsCtx).get(field);

/** Wraps a question so the wizard can scroll to it and mark it when it has a problem. */
export function WizardField({ id, label, hint, optional, children, className }: {
  id: string; label?: React.ReactNode; hint?: React.ReactNode; optional?: boolean; children: React.ReactNode; className?: string;
}) {
  const error = useFieldError(id);
  return (
    <div data-field={id} className={cn("scroll-mt-28 space-y-1.5 rounded-lg", error && "ring-2 ring-danger ring-offset-4 ring-offset-background", className)}>
      {label && <p className="text-sm font-medium">{label}{optional && <span className="ml-1 font-normal text-muted-foreground">(optional)</span>}{hint && <span className="ml-1 font-normal text-muted-foreground">{hint}</span>}</p>}
      {children}
      {error && <p className="flex items-center gap-1.5 text-sm font-medium text-danger"><AlertTriangle className="size-4 shrink-0" aria-hidden="true" />{error}</p>}
    </div>
  );
}

function problemsOf(step: WizardStep): StepError[] {
  if (step.errors?.length) return step.errors;
  if (step.valid === false) return [{ field: "", message: "Something on this step is still missing." }];
  return [];
}

function focusField(field: string) {
  const el = field ? document.querySelector<HTMLElement>(`[data-field="${field}"]`) : null;
  if (!el) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  window.setTimeout(() => el.querySelector<HTMLElement>("input, textarea, select, button")?.focus({ preventScroll: true }), 350);
}

export function StepWizard({ storageKey, steps, onFinish, finishLabel = "Finish", saving, onExit, aside, goRef }: {
  storageKey: string; steps: WizardStep[]; onFinish: () => void; finishLabel?: string; saving?: boolean;
  /** Back on the first step. Without it, Back is hidden there. */
  onExit?: () => void;
  /** Optional side content (e.g. a live preview) shown next to the form on wide screens. */
  aside?: React.ReactNode;
  /** Lets the page jump to a step (e.g. "Edit" on the review). */
  goRef?: React.MutableRefObject<((n: number) => void) | null>;
}) {
  const [pos, setPos] = useAutosave(`${storageKey}:step`, { i: 0 });
  const [tried, setTried] = useState<string[]>([]); // steps where the user pressed Next with problems
  const i = Math.min(pos.i, steps.length - 1);
  const step = steps[i];
  const problems = problemsOf(step);
  const showing = tried.includes(step.id) ? problems : [];
  const errorMap = new Map(showing.filter((e) => e.field).map((e) => [e.field, e.message]));
  const go = (n: number) => { setPos({ i: n }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const last = i === steps.length - 1;
  if (goRef) goRef.current = go;

  const next = () => {
    if (problems.length) { setTried((t) => [...new Set([...t, step.id])]); window.setTimeout(() => focusField(problems[0].field), 30); return; }
    if (last) {
      // Finishing: any earlier step with problems is listed first.
      const firstBad = steps.findIndex((s) => problemsOf(s).length > 0);
      if (firstBad >= 0) { setTried((t) => [...new Set([...t, steps[firstBad].id])]); go(firstBad); return; }
      onFinish();
    } else go(i + 1);
  };

  return (
    <div className={cn("mx-auto w-full", aside ? "max-w-6xl" : "max-w-3xl")}>
      <div className={cn(aside && "lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8")}>
        <div className="min-w-0 space-y-6 pb-24">
          <nav aria-label="Progress">
            <ol className="flex gap-1.5">
              {steps.map((s, n) => {
                const bad = tried.includes(s.id) && problemsOf(s).length > 0;
                return (
                  <li key={s.id} className="min-w-0 flex-1">
                    <button type="button" onClick={() => go(n)} aria-current={n === i ? "step" : undefined} className="group block w-full text-left">
                      <span className={cn("block h-1.5 w-full rounded-full", n < i ? "bg-foreground" : n === i ? "bg-signal" : "bg-muted group-hover:bg-quiet-hover")} />
                      <span className={cn("mt-2 flex items-center gap-1 truncate text-xs", n === i ? "font-semibold text-foreground" : "text-muted-foreground")}>
                        {bad && <AlertTriangle className="size-3.5 shrink-0 text-danger" aria-label="Has problems" />}{n + 1}. {s.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          <header>
            <h1 className="text-2xl font-semibold">{step.title}</h1>
            {step.hint && <p className="mt-1 text-muted-foreground">{step.hint}</p>}
          </header>
          {showing.length >= 2 && (
            <div role="alert" className="rounded-lg border border-danger/40 bg-danger-tint p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-danger"><AlertTriangle className="size-4" />{showing.length} things left before you continue</p>
              <ul className="mt-2 space-y-1 pl-6">{showing.map((e) => <li key={e.field + e.message}><button type="button" onClick={() => focusField(e.field)} className="text-left underline underline-offset-2">{e.message}</button></li>)}</ul>
            </div>
          )}
          {showing.length === 1 && !showing[0].field && <p role="alert" className="flex items-center gap-2 rounded-lg bg-danger-tint p-3 text-sm font-medium text-danger"><AlertTriangle className="size-4" />{showing[0].message}</p>}
          <ErrorsCtx.Provider value={errorMap}><div className="space-y-6">{step.render()}</div></ErrorsCtx.Provider>
        </div>
        {aside && <aside className="hidden lg:block"><div className="sticky top-24">{aside}</div></aside>}
      </div>
      <div className="sticky bottom-0 z-20 -mx-4 border-t border-divider bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-t-lg">
        <div className={cn("mx-auto flex items-center justify-between gap-3", aside ? "max-w-6xl" : "max-w-3xl")}>
          {i === 0 && !onExit ? <span /> : <Button variant="quiet" onClick={() => (i === 0 ? onExit?.() : go(i - 1))}><ArrowLeft className="size-4" />Back</Button>}
          <span className="hidden text-xs text-muted-foreground sm:block">Saved on this device</span>
          <span className="flex items-center gap-3">
            {showing.length > 0 && <span className="text-sm font-medium text-danger">{showing.length} left</span>}
            {last
              ? <Button loading={saving} onClick={next}><Check className="size-4" />{finishLabel}</Button>
              : <Button onClick={next}>Next<ArrowRight className="size-4" /></Button>}
          </span>
        </div>
      </div>
    </div>
  );
}
