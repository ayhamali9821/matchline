import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Coffee, Pause } from "lucide-react";
import { LogoMark } from "../../layouts/shell/Logo";
import { Button } from "../../components/ui/button";
import { useAutosave } from "../../components/forms/StepWizard";
import { cn } from "../../utils/cn";
import { apiEnabled } from "../../api/client";
import { LiveScenarios } from "./LiveScenarios";

// Scenario assessment (plan V2 student 4a, step 10; BACKEND_HANDOFF.md section 10).
// The backend picks each next situation adaptively and keeps the keys; the student only sends the
// chosen option. One attempt only; pause and resume at the same question; a break every few
// questions. This prototype shows a short sample of the 80-100 situations.

const DEMO: { context: string; prompt: string; options: string[] }[] = [
  { context: "University", prompt: "Your team's slides are due tomorrow and one member hasn't sent their part. What do you do first?", options: ["Message them to ask what is blocking them and agree a time today.", "Write their part yourself so the deadline is safe.", "Tell the lecturer the member didn't contribute."] },
  { context: "Internship", prompt: "Your supervisor gives you feedback that your report is hard to follow.", options: ["Ask which part was hardest and rewrite that section first.", "Explain why you structured it that way.", "Add more detail so nothing is missing."] },
  { context: "Project", prompt: "Two club members disagree on the event date and the discussion is getting heated.", options: ["Agree a rule for deciding (e.g. most members free) and check it together.", "Pick the date yourself to end the argument.", "Postpone the decision to the next meeting."] },
  { context: "Internship", prompt: "You notice a small mistake in a dashboard that the team uses every day.", options: ["Fix it, tell the team what changed, and check related numbers.", "Leave it; it's small and not your task.", "Mention it in the next weekly meeting."] },
  { context: "University", prompt: "A classmate explains a problem quickly and you're not sure you understood.", options: ["Repeat what you understood in your own words and ask if it's right.", "Nod and look it up later.", "Ask them to explain everything again."] },
  { context: "Project", prompt: "The plan you made is a week behind because a supplier is late.", options: ["Re-order the tasks that don't depend on the supplier and tell the team the new dates.", "Wait for the supplier and keep the plan as it is.", "Cancel the parts that depend on the supplier."] },
  { context: "Internship", prompt: "You're given a tool you've never used and a task due in two days.", options: ["Try a small piece today, find what you don't know, and ask one focused question.", "Ask a colleague to do it with you from the start.", "Read the full documentation before starting."] },
  { context: "University", prompt: "You get a lower grade than you expected on a project.", options: ["Compare your work with the marking criteria and note one thing to change next time.", "Ask the lecturer to raise the grade.", "Move on; grades don't matter much."] },
];
const BREAK_EVERY = 4; // the real assessment offers a break every 10

export function StudentScenarios() {
  return apiEnabled ? <LiveScenarios /> : <DemoScenarios />;
}

function DemoScenarios() {
  const navigate = useNavigate();
  const [s, setS] = useAutosave("matchline-scenarios", { i: 0, answers: [] as number[], done: false, onBreak: false });
  const [pick, setPick] = useState<number | null>(null);
  const q = DEMO[s.i];
  const submit = () => {
    if (pick === null) return;
    const answers = [...s.answers, pick];
    const i = s.i + 1;
    setPick(null);
    setS({ i, answers, done: i >= DEMO.length, onBreak: i < DEMO.length && i % BREAK_EVERY === 0 });
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold"><LogoMark size={24} />Matchline</span>
          {!s.done && <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><Pause className="size-4" />Pause and continue later</Link>}
        </div>
        {!s.done && <div>
          <div className="flex justify-between text-sm text-muted-foreground"><span>Situation {Math.min(s.i + 1, DEMO.length)} of {DEMO.length}</span><span>Sample of the 80-100 situations</span></div>
          <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-signal transition-all" style={{ width: `${(s.i / DEMO.length) * 100}%` }} /></div>
        </div>}

        {s.done ? (
          <section className="space-y-4 rounded-lg border border-card-border bg-card p-6 text-center shadow-soft">
            <h1 className="text-2xl font-semibold">Assessment complete</h1>
            <p className="text-muted-foreground">Your 15 soft skill results are ready. Generate your profile to start matching with companies.</p>
            <Button size="lg" onClick={() => { try { localStorage.removeItem("matchline-student-signup"); localStorage.removeItem("matchline-student-signup:step"); } catch { /* storage blocked */ } navigate("/student/profile-generated"); }}>Generate my profile</Button>
          </section>
        ) : s.onBreak ? (
          <section className="space-y-4 rounded-lg border border-card-border bg-card p-6 text-center shadow-soft">
            <Coffee className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
            <h1 className="text-xl font-semibold">Good time for a short break</h1>
            <p className="text-muted-foreground">Your answers are saved. Continue now or come back later; you'll start from situation {s.i + 1}.</p>
            <div className="flex justify-center gap-2"><Button variant="secondary" onClick={() => navigate("/")}>Continue later</Button><Button onClick={() => setS({ ...s, onBreak: false })}>Continue now</Button></div>
          </section>
        ) : (
          <section className="space-y-5 rounded-lg border border-card-border bg-card p-6 shadow-soft">
            <span className="inline-block rounded-sm bg-muted px-2 py-0.5 text-xs font-medium">{q.context}</span>
            <h1 className="text-lg font-semibold leading-snug">{q.prompt}</h1>
            <p className="text-sm text-muted-foreground">What would you do first?</p>
            <div role="radiogroup" aria-label="Your choice" className="space-y-2">
              {q.options.map((o, i) => (
                <button key={i} type="button" role="radio" aria-checked={pick === i} onClick={() => setPick(i)}
                  className={cn("w-full rounded-md border p-4 text-left text-sm", pick === i ? "border-signal bg-signal-tint" : "border-card-border hover:border-secondary-border-hover")}>{o}</button>
              ))}
            </div>
            <div className="flex justify-end"><Button disabled={pick === null} onClick={submit}>Confirm answer</Button></div>
            <p className="text-xs text-muted-foreground">Answers can't be changed after you confirm.</p>
          </section>
        )}
      </div>
    </div>
  );
}
