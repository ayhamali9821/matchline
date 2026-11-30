import React, { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AlertTriangle, ArrowUp, Clock, Lock, Plus, Search, Trash2, Unlock } from "lucide-react";
import { toast } from "sonner";
import { PageTabs } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { Button } from "../../components/ui/button";
import { TrustTag } from "../../components/trust/TrustTag";
import { LevelPicker, HONESTY } from "../../components/trust/LevelPicker";
import { OtpInput } from "../../components/forms/OtpInput";
import { useLimit, withLimits } from "../../data/config";
import { addDays, addSkill, canDelete, canRaise, deleteSkill, raiseProblems, raiseSkill, useSkillTrust, type StudentSkill } from "../../data/skillTrust";
import { matches, needsProof, skillsForTrack, interestsForTrack, levelText, useTaxonomy } from "../../data/taxonomy";
import { editProfile as setProfile, useProfile } from "../../data/studentProfile";
import { submitUnlockRequest } from "../../data/admin";
import { MOCK_TODAY } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";

// Student "Edit profile" (plan/FRONTEND_PLAN_V2.md 4b). Locked: soft-skill results, and the name
// once verified. Technical skills follow the trust rules: no lowering, raise one step with a
// description (proof at 8+), cooldowns, weekly cap, no raise before an interview that needs it,
// delete only self-rated skills, "Ask to unlock" for locked skills. Every block says why and until when.

type Tab = "technical" | "interests" | "preferences" | "contact" | "background" | "track";
const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal";
const fmt = (iso: string) => new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft";
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn("rounded-full px-3.5 py-1.5 text-sm", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>{children}</button>;
}

export function UpdateProfile() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "technical";
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true });
  const p = useProfile();
  const skills = useSkillTrust();
  const t = useTaxonomy();
  const descMin = useLimit("skill.raise_description_min"), descMax = useLimit("skill.raise_description_max");
  const minI = useLimit("student.interests_min"), maxI = useLimit("student.interests_max");
  const skillName = (id: string) => t.skills.find((s) => s.id === id)?.name ?? id;

  const [raise, setRaise] = useState<StudentSkill | null>(null);
  const [desc, setDesc] = useState(""), [proof, setProof] = useState<string[]>([""]);
  const [adding, setAdding] = useState(false), [addQ, setAddQ] = useState(""), [newSkill, setNewSkill] = useState<{ id: string; level: number; evidence: string[] } | null>(null);
  const [unlock, setUnlock] = useState<StudentSkill | null>(null), [unlockLinks, setUnlockLinks] = useState<string[]>([""]);
  const [del, setDel] = useState<StudentSkill | null>(null);
  const [contact, setContact] = useState({ email: p.email, phone: p.phone, linkedin: p.linkedin, portfolio: p.portfolio, city: p.city });
  const [code, setCode] = useState(""), [codeFor, setCodeFor] = useState<"" | "email" | "phone">("");
  const [interests, setInterests] = useState(p.interests);
  const [prefs, setPrefs] = useState({ modes: p.modes, cities: p.cities, from: p.from, to: p.to, hours: String(p.hours), pay: p.pay });
  const [track, setTrack] = useState(p.track), [confirmTrack, setConfirmTrack] = useState(false);

  const target = raise ? canRaise(raise) : null;
  const to = target && target.ok ? target.to : 0;
  const problems = raise ? raiseProblems(to, desc, proof) : [];
  const trackYear = addDays(p.trackChangedAt ?? "2000-01-01", 365);
  const canChangeTrack = trackYear <= MOCK_TODAY;
  const { mine, others } = skillsForTrack([p.track, p.track2 ?? ""].filter(Boolean));
  const addable = [...mine, ...others].filter((s) => !skills.some((x) => x.skillId === s.id) && matches(addQ, s));
  const it = interestsForTrack([p.track]);

  return (
    <div className="space-y-6">
      <PageTabs label="Edit profile sections" value={tab} onChange={setTab}
        tabs={[{ id: "technical", label: "Technical skills" }, { id: "interests", label: "Interests" }, { id: "preferences", label: "Preferences" }, { id: "contact", label: "Contact" }, { id: "background", label: "Background" }, { id: "track", label: "Track" }]} />
      <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"><Lock className="size-4" />Soft skills come from your assessment and can't be edited.{p.verified && " Your name is locked because you are verified."}</p>

      {tab === "technical" && (
        <section className="space-y-4">
          <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{withLimits("You can raise a skill one level at a time and only companies can lower it. After a raise, that skill waits {skill.raise_cooldown_days} days; you can raise up to {skill.raises_per_week_max} skills a week. Verified skills can't be removed.")}</p>
          <ul className="space-y-3">
            {skills.map((s) => {
              const c = canRaise(s);
              const last = [...s.history].reverse().find((h) => h.by === "student" && h.description);
              return (
                <li key={s.skillId} className={card}>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="min-w-0 flex-1"><span className="font-semibold">{skillName(s.skillId)}</span> <span className="ml-1 text-sm tabular-nums">{s.self}/10</span></span>
                    <TrustTag skill={s} />
                    {c.ok && <Button size="sm" onClick={() => { setRaise(s); setDesc(""); setProof(s.evidence.length ? s.evidence : [""]); }}><ArrowUp className="size-4" />Raise to {c.to}</Button>}
                    {s.locked && <Button size="sm" variant="secondary" onClick={() => { setUnlock(s); setUnlockLinks([""]); }}><Unlock className="size-4" />Ask to unlock</Button>}
                    {canDelete(s) && <button type="button" onClick={() => setDel(s)} aria-label={`Remove ${skillName(s.skillId)}`} className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-quiet-hover"><Trash2 className="size-4" /></button>}
                  </div>
                  {!c.ok && <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">{s.locked ? <Lock className="size-4" /> : <Clock className="size-4" />}{c.reason}{c.until && ` You can raise it from ${fmt(c.until)}.`}</p>}
                  {last && <p className="mt-2 text-xs text-muted-foreground">Last raise: "{last.description}" · companies see this</p>}
                </li>
              );
            })}
          </ul>
          <Button variant="secondary" onClick={() => { setAdding(true); setAddQ(""); setNewSkill(null); }}><Plus className="size-4" />Add a skill</Button>
        </section>
      )}

      {tab === "interests" && (
        <section className={cn(card, "space-y-4")}>
          <p className="text-sm text-muted-foreground">Pick {minI} to {maxI}. What you want to grow into, even without the skills yet.</p>
          {[["For your track", it.mine], ["Other interests", it.others]].map(([label, list]) => (
            <div key={label as string}><h2 className="mb-2 text-sm font-semibold text-muted-foreground">{label as string}</h2>
              <div className="flex flex-wrap gap-2">{(list as typeof it.mine).map((i) => { const on = interests.includes(i.id); return <Chip key={i.id} on={on} onClick={() => setInterests(on ? interests.filter((x) => x !== i.id) : interests.length >= maxI ? interests : [...interests, i.id])}>{i.name}</Chip>; })}</div></div>
          ))}
          <Button disabled={interests.length < minI || interests.length > maxI} onClick={() => { setProfile({ interests }); toast.success("Interests saved"); }}>Save interests</Button>
        </section>
      )}

      {tab === "preferences" && (
        <section className={cn(card, "space-y-4")}>
          <div><h2 className="mb-2 text-sm font-medium">Work mode</h2><div className="flex flex-wrap gap-2">{["On site", "Online", "Hybrid"].map((m) => <Chip key={m} on={prefs.modes.includes(m)} onClick={() => setPrefs({ ...prefs, modes: prefs.modes.includes(m) ? prefs.modes.filter((x) => x !== m) : [...prefs.modes, m] })}>{m}</Chip>)}</div></div>
          <div><h2 className="mb-2 text-sm font-medium">Cities</h2><div className="flex flex-wrap gap-2">{["Amman", "Irbid", "Zarqa", "Aqaba", "Salt", "Madaba", "Remote only"].map((c) => <Chip key={c} on={prefs.cities.includes(c)} onClick={() => setPrefs({ ...prefs, cities: prefs.cities.includes(c) ? prefs.cities.filter((x) => x !== c) : [...prefs.cities, c] })}>{c}</Chip>)}</div></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label><span className="mb-1 block text-sm font-medium">Available from</span><input type="date" value={prefs.from} onChange={(e) => setPrefs({ ...prefs, from: e.target.value })} className={input} /></label>
            <label><span className="mb-1 block text-sm font-medium">Until</span><input type="date" value={prefs.to} onChange={(e) => setPrefs({ ...prefs, to: e.target.value })} className={input} /></label>
            <label><span className="mb-1 block text-sm font-medium">Hours per week</span><input type="number" value={prefs.hours} onChange={(e) => setPrefs({ ...prefs, hours: e.target.value })} className={input} /></label>
          </div>
          <div><h2 className="mb-2 text-sm font-medium">Pay</h2><div className="flex flex-wrap gap-2">{["Paid only", "Unpaid is fine", "Either"].map((x) => <Chip key={x} on={prefs.pay === x} onClick={() => setPrefs({ ...prefs, pay: x })}>{x}</Chip>)}</div></div>
          <Button disabled={!prefs.modes.length || !prefs.cities.length} onClick={() => { setProfile({ ...prefs, hours: Number(prefs.hours) || 0 }); toast.success("Preferences saved"); }}>Save preferences</Button>
        </section>
      )}

      {tab === "contact" && (
        <section className={cn(card, "space-y-4")}>
          <label className="block"><span className="mb-1 block text-sm font-medium">Name {p.verified && <Lock className="inline size-3.5" />}</span><input value={p.name} disabled className={cn(input, "bg-muted")} />
            {p.verified && <span className="mt-1 block text-xs text-muted-foreground">Locked after verification. Ask for a name fix in Settings.</span>}</label>
          {(["email", "phone"] as const).map((k) => (
            <div key={k} className="space-y-2">
              <label className="block"><span className="mb-1 block text-sm font-medium">{k === "email" ? "Email" : "Phone"}</span>
                <span className="flex gap-2"><input value={contact[k]} onChange={(e) => setContact({ ...contact, [k]: e.target.value })} className={input} />
                  <Button variant="secondary" disabled={contact[k] === p[k]} onClick={() => { setCodeFor(k); setCode(""); toast(`Code sent to ${contact[k]}`); }}>Confirm</Button></span></label>
              {codeFor === k && <div className="rounded-md border border-card-border p-3"><OtpInput label={`Code sent to ${contact[k]}`} value={code} onChange={(v) => { setCode(v); if (v.length === 6) { setProfile({ [k]: contact[k] }); setCodeFor(""); toast.success(`${k === "email" ? "Email" : "Phone"} changed`); } }} onResend={() => toast("New code sent")} /></div>}
            </div>
          ))}
          <div className="grid gap-3 sm:grid-cols-3">
            <label><span className="mb-1 block text-sm font-medium">City</span><input value={contact.city} onChange={(e) => setContact({ ...contact, city: e.target.value })} className={input} /></label>
            <label><span className="mb-1 block text-sm font-medium">LinkedIn</span><input value={contact.linkedin} onChange={(e) => setContact({ ...contact, linkedin: e.target.value })} className={input} /></label>
            <label><span className="mb-1 block text-sm font-medium">Portfolio</span><input value={contact.portfolio} onChange={(e) => setContact({ ...contact, portfolio: e.target.value })} className={input} /></label>
          </div>
          <Button onClick={() => { setProfile({ city: contact.city, linkedin: contact.linkedin, portfolio: contact.portfolio }); toast.success("Saved"); }}>Save</Button>
        </section>
      )}

      {tab === "background" && (
        <section className={cn(card, "space-y-4 text-sm")}>
          <div><h2 className="font-semibold">University</h2><p className="text-muted-foreground">{p.university} · {p.major} · class of {p.gradYear}</p></div>
          <div><h2 className="font-semibold">Courses</h2>{p.courses.map((c) => <p key={c.name} className="text-muted-foreground">{c.name} · {c.provider} · {c.date}</p>)}</div>
          <div><h2 className="font-semibold">Experience</h2>{p.experience.map((x) => <p key={x.company} className="text-muted-foreground">{x.role} · {x.company} · {x.months} months</p>)}</div>
          <Button variant="secondary" onClick={() => { setProfile({ courses: [...p.courses, { name: "New course", provider: "", date: String(new Date().getFullYear()) }] }); toast("Course added. Edit its details."); }}><Plus className="size-4" />Add a course</Button>
        </section>
      )}

      {tab === "track" && (
        <section className={cn(card, "space-y-4")}>
          <p className="text-sm text-muted-foreground">{withLimits("Your track decides which skills and interests you see first. You can change it {student.track_change_per_year} time a year.")}</p>
          {!canChangeTrack && <p className="flex items-center gap-2 rounded-md bg-muted p-3 text-sm"><Clock className="size-4" />You changed your track on {fmt(p.trackChangedAt!)}. You can change it again from {fmt(trackYear)}.</p>}
          <select value={track} onChange={(e) => setTrack(e.target.value)} disabled={!canChangeTrack} aria-label="Track" className={input}>
            {t.fields.map((f) => <optgroup key={f.id} label={f.name}>{t.tracks.filter((x) => x.field === f.id && !x.hidden).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>)}
          </select>
          <Button disabled={!canChangeTrack || track === p.track} onClick={() => setConfirmTrack(true)}>Change track</Button>
        </section>
      )}

      {/* Raise a skill */}
      <CenterDialog open={!!raise} onOpenChange={(o) => !o && setRaise(null)} title={raise && `Raise ${skillName(raise.skillId)} to ${to}`} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setRaise(null)}>Cancel</Button><Button disabled={problems.length > 0} onClick={() => { raiseSkill(raise!.skillId, desc, proof); setRaise(null); toast.success(withLimits("Raised. You can raise this skill again in {skill.raise_cooldown_days} days.")); }}>Raise to {to}</Button></>}>
        {raise && <div className="space-y-4">
          <div className="rounded-md bg-muted p-3"><p><b>{to} of 10.</b> {levelText(raise.skillId, to, p.track)}</p></div>
          <label className="block"><span className="mb-1 block font-medium">What improved?</span>
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} maxLength={descMax} placeholder="e.g. I built a dashboard with routing and tests for my graduation project." className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" />
            <span className="mt-1 flex justify-between text-xs text-muted-foreground"><span>Companies see this and may ask you about it.</span><span className="tabular-nums">{desc.trim().length}/{descMax} · min {descMin}</span></span></label>
          {needsProof(to) && <>
            <p className="rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting">{HONESTY.proof}</p>
            {proof.map((l, i) => <input key={i} value={l} onChange={(e) => setProof(proof.map((x, j) => (j === i ? e.target.value : x)))} placeholder="https://" aria-label={`Proof link ${i + 1}`} className={input} />)}
          </>}
          <p className="text-sm text-muted-foreground">{withLimits("After this, you can't raise this skill again for {skill.raise_cooldown_days} days.")}</p>
        </div>}
      </CenterDialog>

      {/* Add a skill */}
      <CenterDialog open={adding} onOpenChange={setAdding} title={newSkill ? `Add ${skillName(newSkill.id)}` : "Add a skill"} width="max-w-lg"
        footer={newSkill && <><Button variant="quiet" onClick={() => setNewSkill(null)}>Back</Button><Button disabled={!newSkill.level || (needsProof(newSkill.level) && !newSkill.evidence.some((e) => e.trim()))} onClick={() => { addSkill(newSkill.id, newSkill.level, newSkill.evidence.filter((e) => e.trim())); setAdding(false); toast.success("Skill added"); }}>Add skill</Button></>}>
        {newSkill ? <div className="space-y-3"><p className="rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting">{HONESTY.open}</p>
          <LevelPicker skillId={newSkill.id} skillName={skillName(newSkill.id)} track={p.track} value={newSkill.level} onChange={(v) => setNewSkill({ ...newSkill, level: v, evidence: needsProof(v) && !newSkill.evidence.length ? [""] : newSkill.evidence })} evidence={newSkill.evidence} onEvidence={(ev) => setNewSkill({ ...newSkill, evidence: ev })} /></div>
          : <div className="space-y-3">
            <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-signal"><Search className="size-4 text-muted-foreground" /><input value={addQ} onChange={(e) => setAddQ(e.target.value)} placeholder="Search skills" aria-label="Search skills" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
            <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">{addable.slice(0, 30).map((s) => <button key={s.id} type="button" onClick={() => setNewSkill({ id: s.id, level: 0, evidence: [] })} className="rounded-full bg-muted px-3 py-1.5 text-sm hover:bg-quiet-hover">{s.name}</button>)}</div>
            {addQ.trim() && addable.length === 0 && <button type="button" className="text-sm underline" onClick={() => { toast.success(`"${addQ.trim()}" sent as a suggestion`); setAdding(false); }}>Suggest "{addQ.trim()}"</button>}
          </div>}
      </CenterDialog>

      {/* Ask to unlock */}
      <CenterDialog open={!!unlock} onOpenChange={(o) => !o && setUnlock(null)} title={unlock && `Ask to unlock ${skillName(unlock.skillId)}`} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setUnlock(null)}>Cancel</Button><Button onClick={() => { submitUnlockRequest("s1", p.name, skillName(unlock!.skillId), unlock!.verified ?? unlock!.self, unlock!.self, unlockLinks.filter((l) => l.trim())); setUnlock(null); toast.success("Sent to the admin. You'll get their answer as a notification."); }}>Send request</Button></>}>
        {unlock && <div className="space-y-3">
          <p>This skill locked after {unlock.strikes} raises that companies lowered again. It stays at the verified level ({unlock.verified}) until an admin unlocks it.</p>
          <p className="text-sm text-muted-foreground">New proof helps the admin decide.</p>
          {unlockLinks.map((l, i) => <input key={i} value={l} onChange={(e) => setUnlockLinks(unlockLinks.map((x, j) => (j === i ? e.target.value : x)))} placeholder="https:// (new project or certificate)" aria-label={`New proof ${i + 1}`} className={input} />)}
          {unlockLinks.length < 3 && <button type="button" className="text-sm underline" onClick={() => setUnlockLinks([...unlockLinks, ""])}>Add a link</button>}
        </div>}
      </CenterDialog>

      <CenterDialog open={!!del} onOpenChange={(o) => !o && setDel(null)} title={del && `Remove ${skillName(del.skillId)}?`}
        footer={<><Button variant="quiet" onClick={() => setDel(null)}>Cancel</Button><Button variant="danger" onClick={() => { deleteSkill(del!.skillId); setDel(null); toast("Skill removed"); }}>Remove</Button></>}>
        <p>It's self-rated, so you can remove it. Skills a company verified can't be removed.</p>
      </CenterDialog>

      <CenterDialog open={confirmTrack} onOpenChange={setConfirmTrack} title="Change your track?"
        footer={<><Button variant="quiet" onClick={() => setConfirmTrack(false)}>Cancel</Button><Button onClick={() => { setProfile({ track, trackChangedAt: MOCK_TODAY }); setConfirmTrack(false); toast.success("Track changed"); }}>Change track</Button></>}>
        <p>{withLimits("Your skills stay, but the skills and roles you see first will change. You can't change it again for a year.")} <Link to="/student/profile" className="underline">Back to profile</Link></p>
      </CenterDialog>
    </div>
  );
}
