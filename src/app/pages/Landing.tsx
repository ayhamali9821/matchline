import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, X } from "lucide-react";
import { PublicNavbar } from "../components/shared/PublicNavbar";
import { PublicFooter } from "../components/shared/PublicFooter";
import { Button } from "../components/ui/button";
import { NetworkDiagram, authNetworkConfigs } from "../components/landing/NetworkDiagram";
import { HorizonIntro, shouldPlayIntro } from "../components/landing/HorizonIntro";
import { SpineSection } from "../components/landing/Spine";
import { HorizonLive, Constellation } from "../components/landing/Backgrounds";
import { CandidatePreview, CvVersusProfile, HorizonStepper, ScoreBreakdown, StatusRail, WordCloud } from "../components/landing/Visuals";

const EASE = [0.22, 1, 0.36, 1] as const; // M3, landing only
const LINES = ["Your skills get you in.", "Not your CV."];

function List({ items, mark = "check" }: { items: string[]; mark?: "check" | "cross" }) {
  return (
    <ul className="space-y-2">
      {items.map((t) => (
        <li key={t} className="flex items-start gap-2 text-muted-foreground">
          {mark === "check"
            ? <Check className="mt-1 size-4 shrink-0 text-foreground" aria-hidden="true" />
            : <X className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function FeatureGrid({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {items.map(([t, d]) => (
        <div key={t}>
          <dt className="font-semibold">{t}</dt>
          <dd className="mt-1 text-sm text-muted-foreground">{d}</dd>
        </div>
      ))}
    </dl>
  );
}

// Final CTA: the spine arrives and draws the Matchline mark around the button
function LogoAroundButton({ onClick }: { onClick: () => void }) {
  const reduce = useReducedMotion();
  const draw = reduce ? {} : { initial: { pathLength: 0 }, whileInView: { pathLength: 1 }, viewport: { once: true, amount: 0.6 } };
  return (
    <div className="relative mx-auto mt-10 h-56 w-full max-w-md">
      <svg aria-hidden="true" viewBox="0 0 400 220" className="absolute inset-0 size-full overflow-visible">
        <motion.line x1={78} y1={178} x2={308} y2={54} stroke="var(--signal)" strokeWidth={10} strokeLinecap="round" {...draw} transition={{ duration: 0.62, ease: EASE, delay: 0.3 }} />
        <motion.circle cx={62} cy={188} r={18} fill="var(--foreground)" initial={reduce ? undefined : { scale: 0 }} whileInView={reduce ? undefined : { scale: 1 }} viewport={{ once: true, amount: 0.6 }} transition={{ duration: 0.3, ease: EASE, delay: 0.2 }} className="[transform-box:fill-box] [transform-origin:center]" />
        <motion.circle cx={326} cy={44} r={22} fill="none" stroke="var(--foreground)" strokeWidth={11} {...draw} transition={{ duration: 0.62, ease: EASE, delay: 0.7 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <Button size="lg" onClick={onClick} className="shadow-soft">Start your profile<ArrowRight className="size-4" /></Button>
      </div>
    </div>
  );
}

export function Landing() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [intro, setIntro] = useState(() => shouldPlayIntro());
  const [ready, setReady] = useState(!intro);
  const onIntroDone = useCallback(() => { setIntro(false); setReady(true); }, []);

  useEffect(() => { document.title = "Matchline · Internships matched on skills"; }, []);

  const words = LINES.join(" ").split(" ");

  return (
    <div className="landing-scope min-h-screen bg-background text-foreground">
      {intro && <HorizonIntro onDone={onIntroDone} targetId="nav-logo-mark" />}
      <PublicNavbar logoHidden={intro} />

      <main>
        {/* Hero */}
        <section id="home" className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 pt-20 pb-[24vh] text-center lg:px-10">
          <HorizonLive />
          <div className="relative -mt-[14vh] flex flex-col items-center">
          <h1 tabIndex={-1} className="font-bold leading-[1.02] tracking-tight text-[clamp(2.75rem,6.5vw,5.25rem)]">
            {LINES.map((line, li) => (
              <span key={li} className={li ? "block text-signal" : "block text-foreground"}>
                {line.split(" ").map((w, i) => (
                  <motion.span
                    key={i}
                    className="inline-block"
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    animate={ready ? { opacity: 1, y: 0 } : undefined}
                    transition={{ delay: (li * 5 + i) * 0.06, duration: 0.62, ease: EASE }}
                  >
                    {w}&nbsp;
                  </motion.span>
                ))}
              </span>
            ))}
          </h1>
          <motion.p
            className="relative mt-7 max-w-[52ch] text-lg text-muted-foreground"
            initial={reduce ? false : { opacity: 0 }}
            animate={ready ? { opacity: 1 } : undefined}
            transition={{ delay: words.length * 0.06 + 0.1, duration: 0.62 }}
          >
            Matchline builds a skills profile for every student and shows companies who fits each role, with the reason behind every score.
          </motion.p>
          <motion.div
            className="relative mt-8 flex flex-wrap justify-center gap-3"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={ready ? { opacity: 1, y: 0 } : undefined}
            transition={{ delay: words.length * 0.06 + 0.2, duration: 0.62, ease: EASE }}
          >
            <Button size="lg" onClick={() => navigate("/student/assessment")}>Start your profile<ArrowRight className="size-4" /></Button>
            <Button size="lg" variant="secondary" onClick={() => navigate("/register/company")}>I'm hiring interns</Button>
          </motion.div>
          </div>
          {/* Start of the spine */}
          <div aria-hidden="true" className="absolute bottom-0 left-1/2 hidden h-24 w-0.5 -translate-x-1/2 bg-brand-accent lg:block" />
        </section>

        <SpineSection
          id="gap" side="right" label="The problem"
          title="Good students get missed. Good roles get buried."
          visual={<WordCloud label="Skills that a CV rarely shows" words={["React", "Teamwork", "SQL", "Curiosity", "Figma", "Python", "Leadership", "Testing", "Communication", "Git", "Research", "Accessibility", "Node.js", "Problem solving"]} />}
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <div><h3 className="mb-2 font-semibold">Students</h3><List mark="cross" items={["A short CV hides real skills", "Interests and potential go unseen", "Searching by hand takes weeks"]} /></div>
            <div><h3 className="mb-2 font-semibold">Companies</h3><List mark="cross" items={["Too many applications to read", "Hard to compare students fairly", "Soft skills are hard to judge"]} /></div>
          </div>
        </SpineSection>

        <SpineSection
          id="how-it-works" side="left" tone="muted" label="How it works"
          title="Four steps from profile to placement"
          intro="Both sides describe what matters to them. Matchline compares the two and explains the result."
          visual={<HorizonStepper steps={[
            { title: "Students take the assessment", text: "Questions about skills, interests, work style and goals build the profile." },
            { title: "Companies post a role", text: "Required skills, seats, duration and the kind of student who fits." },
            { title: "Matchline compares both sides", text: "Every role gets a match score for every student, with the reason." },
            { title: "Apply, interview, start training", text: "Both sides follow the same clear statuses until training begins." },
          ]} />}
        />

        <SpineSection
          id="for-students" side="right" label="For students"
          title="Built for students without a strong CV"
          intro="Your profile shows what you can do today and what to learn next."
          visual={<CvVersusProfile />}
        >
          <FeatureGrid items={[
            ["A skills profile", "Built from the assessment, not from past jobs."],
            ["Scores with reasons", "See which roles fit you and why."],
            ["What to learn next", "The missing skills that would raise your matches."],
            ["Invitations", "Companies can invite you to interview."],
          ]} />
          <div><Button onClick={() => navigate("/student/assessment")}>Start your profile</Button></div>
        </SpineSection>

        <SpineSection
          id="for-companies" side="left" tone="muted" label="For companies"
          title="Find the students who fit, faster"
          intro="Each candidate appears once, for the role that fits them best, with the skills behind the score."
          visual={<CandidatePreview />}
        >
          <FeatureGrid items={[
            ["Ranked candidates", "The best fit for each published role, first."],
            ["Skills, not keywords", "Matched and missing skills for the role you need."],
            ["One pipeline per role", "Applied, interview, matched, in training."],
            ["Interviews and feedback", "Invite, schedule and leave feedback in one place."],
          ]} />
          <div><Button variant="secondary" onClick={() => navigate("/register/company")}>Register your company</Button></div>
        </SpineSection>

        <SpineSection
          id="features" side="right" label="Explainable matching"
          title="Every score comes with its reason"
          intro="A match score is only useful if you can see where it comes from. Toggle the skills to see how the score and the reason change."
          visual={<ScoreBreakdown />}
        />

        <SpineSection
          id="status-tracking" side="left" tone="muted" label="Status tracking"
          title="The same clear status from application to training"
          intro="Students and companies see the same step, named the same way."
          visual={<StatusRail />}
        />

        <SpineSection
          id="feedback" side="right" label="Feedback"
          title="Feedback that helps students grow"
          intro="Companies leave private feedback for the student and public feedback after review. Students rate companies after training."
          visual={<WordCloud label="Words from company feedback" words={["Clear communicator", "Strong React", "Learn SQL", "Great teammate", "Ask more questions", "Reliable", "Write tests", "Quick learner", "Careful with details", "Good presenter"]} />}
        >
          <List items={["Private feedback for the student", "Public feedback after admin review", "Company ratings after training", "Repeated advice turned into next steps"]} />
        </SpineSection>

        <SpineSection
          id="trust" side="left" tone="muted" label="Trust"
          title="Verified companies. Moderated feedback."
          intro="Admins verify every company before it can post, review public feedback, settle disputes and log every action."
          visual={<NetworkDiagram config={authNetworkConfigs.admin} />}
        />

        <SpineSection
          id="measures" side="right" label="What we measure"
          title="Numbers we will publish when they are real"
          intro="Matchline is new. Instead of invented totals, here is what we track for every role and every student."
          visual={
            <dl className="grid gap-4 rounded-lg border border-card-border bg-card p-6 shadow-soft sm:grid-cols-2">
              {[["Match score", "For every student and every published role"], ["Reason", "The matched and missing skills behind each score"], ["Status", "Where each application stands, for both sides"], ["Time to reply", "How long companies take to answer"]].map(([t, d]) => (
                <div key={t} className="border-t-2 border-foreground pt-3"><dt className="font-semibold">{t}</dt><dd className="mt-1 text-sm text-muted-foreground">{d}</dd></div>
              ))}
            </dl>
          }
        />

        {/* Final CTA: the line arrives and draws the mark around the button */}
        <section id="get-started" className="dark relative scroll-mt-20 overflow-hidden bg-background px-6 pt-32 pb-24 text-center text-foreground lg:px-10">
          <Constellation />
          <div aria-hidden="true" className="absolute left-1/2 top-0 hidden h-24 w-0.5 -translate-x-1/2 bg-brand-accent lg:block" />
          <h2 tabIndex={-1} className="relative mx-auto max-w-[20ch] text-3xl font-bold text-foreground lg:text-5xl">Ready to find your match?</h2>
          <p className="relative mx-auto mt-4 max-w-[56ch] text-lg text-muted-foreground">Students build a profile from a short assessment. Companies register, get verified and post their first role.</p>
          <LogoAroundButton onClick={() => navigate("/student/assessment")} />
          <p className="relative text-sm text-muted-foreground">Hiring? <Link to="/register/company" className="font-medium text-foreground underline underline-offset-4">Register your company</Link></p>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

