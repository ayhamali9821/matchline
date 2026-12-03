import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { apiEnabled } from "../../api/client";
import { currentStudent } from "../../api/studentView";
import { BadgeCheck, CalendarDays, ChevronRight, Copy, Edit, Eye, Link2, Lock, MapPin, MessageSquare, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { SidePanel, CenterDialog } from "../../components/ui/SidePanel";
import { PublicProfile, publicSlug } from "../../components/student/PublicProfile";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { TrustTag } from "../../components/trust/TrustTag";
import { demoStudentStrength } from "../../data/profileStrength";
import { useProfile, softRanked, type InterviewRecord } from "../../data/studentProfile";
import { useSkillTrust } from "../../data/skillTrust";
import { useTaxonomy, needsProof } from "../../data/taxonomy";
import { submitReviewRequest } from "../../data/admin";
import { cn } from "../../utils/cn";

// Student "View profile" (plan/FRONTEND_PLAN_V2.md 4b): header, technical skills with trust tags,
// soft skills high to low (top 5 + all 15), interests with "What to learn next", "Skills companies
// want", background, interview history with what changed, profile strength and activity.

const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft sm:p-6";
const fmt = (iso: string) => new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Section({ title, action, children, id }: { title: string; action?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} aria-labelledby={`${id ?? title}-h`} className={cn(card, "scroll-mt-24")}>
      <div className="mb-4 flex items-baseline justify-between gap-3"><h2 id={`${id ?? title}-h`} className="text-lg font-semibold">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

export function StudentProfile() {
  const navigate = useNavigate();
  const p = useProfile();
  const skills = useSkillTrust();
  const t = useTaxonomy();
  const [params, setParams] = useSearchParams();
  const [preview, setPreview] = useState(params.get("preview") === "company");
  const [share, setShare] = useState(false);
  const [allSoft, setAllSoft] = useState(false);
  const [open, setOpen] = useState<InterviewRecord | null>(null);
  const [review, setReview] = useState<{ iv: InterviewRecord; skill: string; from: number; to: number } | null>(null);
  const [note, setNote] = useState("");
  const legacy = currentStudent();
  const strength = demoStudentStrength();

  const skillName = (id: string) => t.skills.find((s) => s.id === id)?.name ?? id;
  const ranked = [...skills].sort((a, b) => (b.verified ?? b.self) - (a.verified ?? a.self));
  const soft = softRanked(p);
  const track = t.tracks.find((x) => x.id === p.track);
  const mySkillIds = skills.map((s) => s.skillId);
  const interests = p.interests.map((id) => t.interests.find((i) => i.id === id)).filter(Boolean) as NonNullable<ReturnType<typeof t.interests.find>>[];
  const wanted = t.skills.filter((s) => s.tracks.includes(p.track) && !mySkillIds.includes(s.id)).sort((a, b) => b.demand - a.demand).slice(0, 3);
  const done = p.interviews.filter((i) => i.result !== "Waiting");
  const offers = done.filter((i) => i.result === "Offer").length;
  const verifiedCount = skills.filter((s) => s.verified !== null).length;
  const best = ranked[0], bestSoft = soft[0];
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/p/${publicSlug(legacy)}`;
  const copyLink = async () => { try { await navigator.clipboard.writeText(shareUrl); toast.success("Link copied"); } catch { toast("Select the link and copy it"); } };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className={card} aria-label="Your profile">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <InitialsAvatar name={p.name} className="size-20 text-2xl" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold">{p.name}</h2>
              {p.verified && <Badge variant="status-progress"><BadgeCheck className="size-3.5" />Verified student · until {fmt(p.verifiedUntil!)}</Badge>}
              <Badge variant="status-positive">Active</Badge>
            </div>
            <p className="text-muted-foreground">{track?.name}{p.track2 && ` + ${t.tracks.find((x) => x.id === p.track2)?.name}`} · {p.university} · class of {p.gradYear}</p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1"><MapPin className="size-4" />{p.city}</span>
              {p.linkedin && <a href={`https://${p.linkedin}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:underline"><Link2 className="size-4" />LinkedIn</a>}
              {p.portfolio && <a href={`https://${p.portfolio}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline-offset-2 hover:underline"><Link2 className="size-4" />Portfolio</a>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:flex-col">
            <Button onClick={() => navigate("/student/update-profile")}><Edit className="size-4" />Edit profile</Button>
            <Button variant="secondary" onClick={() => setPreview(true)}><Eye className="size-4" />See it as a company</Button>
            {/* The public link needs a backend page first (owner to decide); hidden in API mode. */}
            {!apiEnabled && <Button variant="quiet" onClick={() => setShare(true)}><Link2 className="size-4" />Share</Button>}
          </div>
        </div>
        {best && bestSoft && (
          <p className="mt-5 flex items-start gap-2 rounded-md bg-signal-tint p-3 text-sm text-signal"><Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span><b>How companies see you:</b> strongest in {skillName(best.skillId)} and {bestSoft.skill.toLowerCase()}; most of your matches are {track?.name ?? "your track"} roles.</span></p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          {/* Technical skills */}
          <Section id="technical" title="Technical skills" action={<Link to="/student/update-profile?tab=technical" className="text-sm underline underline-offset-4">Update skills</Link>}>
            <ul className="divide-y divide-divider">
              {ranked.map((s) => {
                const level = s.verified ?? s.self;
                return (
                  <li key={s.skillId} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 first:pt-0 last:pb-0">
                    <span className="w-32 shrink-0 font-medium">{skillName(s.skillId)}</span>
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="h-2 flex-1 rounded-full bg-muted"><span className={cn("block h-full rounded-full", s.verified !== null ? "bg-signal" : "bg-foreground/40")} style={{ width: `${level * 10}%` }} /></span>
                      <span className="w-10 text-right text-sm font-semibold tabular-nums">{level}/10</span>
                    </span>
                    <TrustTag skill={s} />
                    {s.locked && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3.5" />Locked</span>}
                    {needsProof(s.self) && s.evidence[0] && <a href={`https://${s.evidence[0]}`} target="_blank" rel="noreferrer" className="w-full text-xs text-muted-foreground underline underline-offset-2 sm:w-auto">Proof: {s.evidence[0]}</a>}
                  </li>
                );
              })}
            </ul>
          </Section>

          {/* Soft skills */}
          <Section title="Soft skills" action={<span className="text-xs text-muted-foreground">From your assessment</span>}>
            <p className="mb-4 text-sm text-muted-foreground">Companies can adjust the ones they see in an interview. You can't retake the assessment.</p>
            <ul className="space-y-2.5">
              {(allSoft ? soft : soft.slice(0, 5)).map((x) => (
                <li key={x.skill} className="grid grid-cols-[11rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm">
                  <span className="truncate">{x.skill}</span>
                  <span className="h-2 rounded-full bg-muted"><span className="block h-full rounded-full bg-signal" style={{ width: `${x.value}%` }} /></span>
                  <span className="text-right font-semibold tabular-nums">{x.value}%</span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setAllSoft(!allSoft)} className="mt-4 text-sm underline underline-offset-2">{allSoft ? "Show top 5" : "Show all 15"}</button>
          </Section>

          {/* Interview history */}
          <Section id="interviews" title="Interview history">
            {p.interviews.length === 0 ? <p className="text-sm text-muted-foreground">No interviews yet.</p> : (
              <ul className="divide-y divide-divider">
                {p.interviews.map((iv) => (
                  <li key={iv.id}>
                    <button type="button" onClick={() => setOpen(iv)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-quiet-hover">
                      <InitialsAvatar name={iv.company} kind="company" size="sm" />
                      <span className="min-w-0 flex-1"><span className="block font-medium">{iv.company} · {iv.role}</span><span className="text-sm text-muted-foreground">{fmt(iv.date)} · {iv.mode}</span></span>
                      <Badge variant={iv.result === "Offer" ? "status-positive" : iv.result === "Waiting" ? "status-waiting" : "status-neutral"}>{iv.result}</Badge>
                      <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div className="space-y-6">
          {/* Profile strength + activity */}
          <section className={card} aria-label="Profile strength">
            <div className="flex items-center gap-4">
              <div className="relative grid size-16 shrink-0 place-items-center">
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--muted)" strokeWidth="4" /><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--signal)" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${strength.score} 100`} /></svg>
                <span className="text-sm font-bold tabular-nums">{strength.score}%</span>
              </div>
              <div><p className="font-semibold">Profile strength</p>{strength.steps[0] && <p className="text-sm text-muted-foreground">Next: {strength.steps[0].next}</p>}</div>
            </div>
            <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-divider pt-4 text-center">
              <div><dt className="text-xs text-muted-foreground">Interviews</dt><dd className="text-xl font-bold tabular-nums">{p.interviews.length}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Reached an offer</dt><dd className="text-xl font-bold tabular-nums">{done.length ? Math.round((offers / done.length) * 100) : 0}%</dd></div>
              <div><dt className="text-xs text-muted-foreground">Verified skills</dt><dd className="text-xl font-bold tabular-nums">{verifiedCount}</dd></div>
            </dl>
          </section>

          {/* Skills companies want */}
          {wanted.length > 0 && (
            <section className={card} aria-labelledby="wanted-h">
              <h2 id="wanted-h" className="text-lg font-semibold">Skills companies want</h2>
              <p className="mb-3 text-sm text-muted-foreground">Most asked for in {track?.name} roles, and not on your profile yet.</p>
              <ul className="space-y-2">{wanted.map((s) => <li key={s.id} className="flex items-center justify-between gap-3 text-sm"><span className="font-medium">{s.name}</span><span className="text-muted-foreground">{s.demand}% of roles</span></li>)}</ul>
            </section>
          )}

          {/* Interests */}
          <Section title="Interests" action={<Link to="/student/update-profile?tab=interests" className="text-sm underline underline-offset-4">Edit</Link>}>
            <ul className="space-y-4">
              {interests.map((i) => {
                const have = i.skills.filter((k) => mySkillIds.includes(k));
                const nextSkill = i.skills.find((k) => !mySkillIds.includes(k));
                return (
                  <li key={i.id}>
                    <div className="flex items-baseline justify-between gap-2"><span className="font-medium">{i.name}</span><span className="text-xs text-muted-foreground">{have.length} of {i.skills.length} skills</span></div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-signal" style={{ width: `${i.skills.length ? (have.length / i.skills.length) * 100 : 0}%` }} /></div>
                    {nextSkill && <p className="mt-1 text-xs text-muted-foreground">What to learn next: <b className="text-foreground">{skillName(nextSkill)}</b></p>}
                  </li>
                );
              })}
            </ul>
          </Section>

          {/* Background */}
          <Section title="Background">
            <ul className="space-y-3 text-sm">
              <li><p className="font-medium">{p.university}</p><p className="text-muted-foreground">{p.major} · class of {p.gradYear}</p></li>
              {p.courses.map((c) => <li key={c.name}><p className="font-medium">{c.name} <span className="ml-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">Self-reported</span></p><p className="text-muted-foreground">{c.provider} · {c.date}</p></li>)}
              {p.experience.map((x) => <li key={x.company}><p className="font-medium">{x.role}</p><p className="text-muted-foreground">{x.company} · {x.months} months</p></li>)}
            </ul>
          </Section>
        </div>
      </div>

      {/* Interview details */}
      <SidePanel open={!!open} onOpenChange={(o) => !o && setOpen(null)} width="max-w-xl" title={open && `${open.company} · ${open.role}`}
        subtitle={open && <>{fmt(open.date)} · {open.mode} · match at the time {open.matchThen}%</>}
        footer={open && open.result !== "Waiting" && <>
          {!open.rated && <Button onClick={() => navigate("/student/feedback?tab=write")}><Star className="size-4" />Rate this company</Button>}
          {open.changes.some((c) => c.to < c.from) && <Button variant="secondary" onClick={() => { const c = open.changes.find((x) => x.to < x.from)!; setReview({ iv: open, skill: c.skill, from: c.from, to: c.to }); setNote(""); }}>Request a review</Button>}
        </>}>
        {open && <>
          <div className="flex flex-wrap items-center gap-2"><Badge variant={open.result === "Offer" ? "status-positive" : open.result === "Waiting" ? "status-waiting" : "status-neutral"}>{open.result}</Badge>{open.reason && <span className="text-sm text-muted-foreground">Reason: {open.reason}</span>}</div>
          {open.result === "Waiting" && <p className="flex items-center gap-2 rounded-md bg-muted p-3 text-sm"><CalendarDays className="size-4" />Interview on {fmt(open.date)}. <Link to="/student/interview-prep?o=o1" className="underline">Prepare</Link></p>}
          {open.changes.length > 0 && (
            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">What changed on your profile</h3>
              <ul className="space-y-1.5 text-sm">{open.changes.map((c) => (
                <li key={c.skill} className="flex items-center justify-between gap-3"><span>{c.skill}</span>
                  <span className={cn("tabular-nums", c.to < c.from ? "font-semibold text-status-waiting" : "text-status-positive")}>{c.to === c.from ? `${c.to}${c.kind === "soft" ? "%" : ""} · confirmed` : `${c.from} → ${c.to}${c.kind === "soft" ? "%" : ""}`}</span></li>
              ))}</ul>
            </section>
          )}
          {open.feedback && <section><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Feedback from {open.company}</h3><p className="rounded-md bg-muted p-3 text-sm">{open.feedback}</p></section>}
          {open.questions.length > 0 && <section><h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><MessageSquare className="size-3.5" />Messages</h3>
            <ul className="space-y-2 text-sm">{open.questions.map((q, i) => <li key={i} className={cn("rounded-md p-3", q.from === "you" ? "ml-6 bg-signal-tint" : "mr-6 bg-muted")}>{q.text}</li>)}</ul></section>}
        </>}
      </SidePanel>

      <CenterDialog open={!!review} onOpenChange={(o) => !o && setReview(null)} title="Request a review" width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setReview(null)}>Cancel</Button><Button disabled={note.trim().length < 20} onClick={() => { submitReviewRequest("s1", p.name, review!.iv.company, review!.skill, review!.from, review!.to, note.trim()); setReview(null); toast.success("Sent. An admin will review it and tell you the result."); }}>Send to admin</Button></>}>
        {review && <div className="space-y-3">
          <p>{review.iv.company} lowered <b>{review.skill}</b> from {review.from} to {review.to}. An admin compares it with your other ratings and the company's record.</p>
          <label className="block"><span className="mb-1 block font-medium">Why do you think it's not fair?</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" placeholder="At least 20 characters" /></label>
        </div>}
      </CenterDialog>

      <SidePanel open={preview} onOpenChange={(o) => { setPreview(o); if (!o && params.get("preview")) setParams({}, { replace: true }); }} title="How companies see you" subtitle="Companies never see your email, phone or profile strength before an interview is booked." width="max-w-xl">
        <PublicProfile student={legacy} />
      </SidePanel>
      <CenterDialog open={share} onOpenChange={setShare} title="Share your profile">
        <p className="mb-3 text-muted-foreground">Anyone with this link sees the same profile companies see.</p>
        <div className="flex gap-2"><input readOnly value={shareUrl} aria-label="Profile link" className="h-10 min-w-0 flex-1 rounded-md border border-input bg-muted px-3 text-sm" /><Button onClick={copyLink}><Copy className="size-4" />Copy</Button></div>
      </CenterDialog>
    </div>
  );
}
