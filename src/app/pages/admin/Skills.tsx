import React, { useState } from "react";
import { AlertTriangle, Eye, EyeOff, GitMerge, Lock, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { PageTabs, ToolbarBox, FilterSelect, ResultsLine } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { AdminTable, DecisionDialog, ModeratorNote, fmtDate, useCan, useParam } from "../../components/admin/AdminKit";
import { LevelPicker } from "../../components/trust/LevelPicker";
import { markSuggestion, useAdmin } from "../../data/admin";
import { matches, useTaxonomy, type Field, type Interest, type Skill, type Track } from "../../data/taxonomy";
import { addAlias, addField, mergeSkill, mergeTrack, saveField, saveInterest, saveSkill, saveTrack } from "../../data/taxonomyAdmin";
import { SOFT_SKILL_GROUPS, INTERVIEW_VISIBLE } from "../../data/softSkills";
import { cn } from "../../utils/cn";

// Skills & Interests (plan V2 admin 5, 6, 10). Everything is organised by track:
//  - Technical skills: name, other names, the tracks they belong to (1+), optional own level texts.
//  - Interests: name, other names, tracks, and the skills the field needs ("What to learn next").
//  - Soft skills: the fixed 15, view only.
//  - Suggestions: typed by students, with the student's track.
//  - Tracks & fields: tracks under 5 fields; each field has its level texts, proof type and
//    interview lines (versioned editor with a student preview).

type Tab = "skills" | "interests" | "soft" | "suggestions" | "tracks";
const field = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal";
const STUDENTS = 800; // mock total for the market-gap card

function Chips<T extends { id: string; name: string }>({ all, value, onChange, label }: { all: T[]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
        {all.map((x) => { const on = value.includes(x.id); return (
          <button key={x.id} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== x.id) : [...value, x.id])}
            className={on ? "rounded-full bg-signal-tint px-2.5 py-1 text-xs font-medium text-signal ring-1 ring-signal" : "rounded-full bg-muted px-2.5 py-1 text-xs"}>{x.name}</button>
        ); })}
      </div>
    </fieldset>
  );
}

function Aliases({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState("");
  const add = () => { const v = t.trim(); if (v && !value.includes(v)) onChange([...value, v]); setT(""); };
  return (
    <div>
      <span className="mb-1 block font-medium">Other names</span>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {value.map((a) => <span key={a} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs">{a}<button type="button" aria-label={`Remove ${a}`} onClick={() => onChange(value.filter((x) => x !== a))}><X className="size-3" /></button></span>)}
        {value.length === 0 && <span className="text-xs text-muted-foreground">None yet.</span>}
      </div>
      <div className="flex gap-2"><input value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="Another name students type" aria-label="Add another name" className={field} /><Button size="sm" variant="secondary" className="h-10" onClick={add}>Add</Button></div>
    </div>
  );
}

function FieldEditor({ f, onClose }: { f: Field; onClose: () => void }) {
  const t = useTaxonomy();
  const [d, setD] = useState<Field>(f);
  const [preview, setPreview] = useState(6);
  const [confirm, setConfirm] = useState(false);
  const track = t.tracks.find((x) => x.field === f.id)?.id ?? "cs";
  const sampleSkill = t.skills.find((s) => s.tracks.includes(track))?.id ?? "js";
  return (
    <CenterDialog open onOpenChange={(o) => !o && onClose()} title={`${f.name} · level texts (version ${f.version})`} width="max-w-3xl"
      footer={<><Button variant="quiet" onClick={onClose}>Cancel</Button><Button onClick={() => setConfirm(true)}>Save as version {f.version + 1}</Button></>}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-2">
          {d.levels.map((l, i) => (
            <div key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-2">
              <span className={cn("mt-2 grid size-7 place-items-center rounded-md text-xs font-semibold", i >= 7 ? "border border-dashed border-input" : "bg-muted")}>{i + 1}</span>
              <span className="grid gap-1">
                <input value={l.en} onChange={(e) => setD({ ...d, levels: d.levels.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)) })} aria-label={`Level ${i + 1} English`} className={field} />
                <input dir="rtl" value={l.ar} placeholder="بالعربي" onChange={(e) => setD({ ...d, levels: d.levels.map((x, j) => (j === i ? { ...x, ar: e.target.value } : x)) })} aria-label={`Level ${i + 1} Arabic`} className={field} />
              </span>
            </div>
          ))}
          <label className="block pt-2"><span className="mb-1 block font-medium">Proof for 8-10</span><input value={d.proof} onChange={(e) => setD({ ...d, proof: e.target.value })} className={field} /></label>
          {(["basic", "working", "strong"] as const).map((b) => (
            <label key={b} className="block"><span className="mb-1 block font-medium">Interview line, levels {b === "basic" ? "1-4" : b === "working" ? "5-7" : "8-10"}</span>
              <input value={d.interview[b]} onChange={(e) => setD({ ...d, interview: { ...d.interview, [b]: e.target.value } })} className={field} /></label>
          ))}
        </div>
        <aside className="space-y-2">
          <p className="text-sm font-semibold">See it as a student</p>
          <p className="text-xs text-muted-foreground">Preview with the saved texts. Past ratings never change; new texts apply to new ratings.</p>
          <LevelPicker skillId={sampleSkill} skillName="Preview" track={track} value={preview} onChange={setPreview} evidence={[]} onEvidence={() => {}} />
        </aside>
      </div>
      <DecisionDialog open={confirm} onOpenChange={setConfirm} title={`Save ${f.name} as version ${f.version + 1}`} options={[{ key: "s", label: "Save" }]}
        onConfirm={(_, r) => { saveField(d, r); onClose(); }} />
    </CenterDialog>
  );
}

export function AdminSkills() {
  const t = useTaxonomy();
  const a = useAdmin();
  const { can } = useCan();
  const [tab, setTab] = useParam("tab", "skills");
  const [trackF, setTrackF] = useParam("track", "any");
  const [search, setSearch] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [skillEdit, setSkillEdit] = useState<Skill | null>(null);
  const [interestEdit, setInterestEdit] = useState<Interest | null>(null);
  const [trackEdit, setTrackEdit] = useState<Track | null>(null);
  const [fieldEdit, setFieldEdit] = useState<Field | null>(null);
  const [merge, setMerge] = useState<{ kind: "skill" | "track"; from: string; into: string } | null>(null);
  const [mapping, setMapping] = useState<{ id: string; to: string } | null>(null);
  const edit = can("skills");

  const inTrack = (tracks: string[]) => trackF === "any" || tracks.includes(trackF);
  const skills = t.skills.filter((s) => matches(search, s) && inTrack(s.tracks)).sort((x, y) => y.demand - x.demand);
  const interests = t.interests.filter((i) => matches(search, i) && inTrack(i.tracks));
  const suggestions = a.suggestions.filter((g) => g.status === "Open" && (!search || g.text.toLowerCase().includes(search.toLowerCase())) && (trackF === "any" || g.track === trackF)).sort((x, y) => y.count - x.count);
  const trackName = (id: string) => t.tracks.find((x) => x.id === id)?.name ?? id;
  const thinTracks = t.tracks.filter((tr) => !tr.hidden && t.skills.filter((s) => s.tracks.includes(tr.id)).length < 4);
  // Market gap per track: roles that need the skill vs students who have it (mock: students ~ demand x 2.4).
  const gapPool = t.skills.filter((s) => inTrack(s.tracks)).map((s) => ({ s, roles: s.demand, have: Math.round(((s.demand * 2.4 + s.name.length * 3) / STUDENTS) * 100) }));
  const gap = gapPool.sort((x, y) => (y.roles - y.have) - (x.roles - x.have))[0];
  const trackOptions: [string, string][] = [["any", "All tracks"], ...t.fields.flatMap((f) => t.tracks.filter((tr) => tr.field === f.id).map((tr) => [tr.id, `${tr.name}`] as [string, string]))];
  const newSkill = (track?: string, name = ""): Skill => ({ id: `k-${Date.now()}`, name, aliases: [], tracks: track && track !== "any" ? [track] : [], demand: 0 });

  return (
    <div className="space-y-5">
      <PageTabs label="Skills and interests" value={tab as Tab} onChange={setTab}
        tabs={[{ id: "skills", label: "Technical skills", count: t.skills.length }, { id: "interests", label: "Interests", count: t.interests.length }, { id: "soft", label: "Soft skills", count: 15 }, { id: "suggestions", label: "Suggestions", count: a.suggestions.filter((g) => g.status === "Open").length }, { id: "tracks", label: "Tracks & fields", count: t.tracks.length }]} />
      {!edit && <ModeratorNote />}

      {tab === "skills" && gap && (
        <section aria-label="Market gap" className="flex flex-col gap-3 rounded-lg border border-card-border bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Biggest market gap{trackF !== "any" && ` in ${trackName(trackF)}`}</p>
            <p className="text-lg"><b>{gap.s.name}</b> is required by <b className="tabular-nums">{gap.roles}%</b> of roles and held by <b className="tabular-nums">{gap.have}%</b> of students.</p>
          </div>
          <div className="w-full max-w-xs space-y-1.5 text-xs">
            <div className="flex items-center gap-2"><span className="w-16 text-muted-foreground">Roles</span><span className="h-2 flex-1 rounded-full bg-muted"><span className="block h-full rounded-full bg-foreground" style={{ width: `${gap.roles}%` }} /></span></div>
            <div className="flex items-center gap-2"><span className="w-16 text-muted-foreground">Students</span><span className="h-2 flex-1 rounded-full bg-muted"><span className="block h-full rounded-full bg-signal" style={{ width: `${gap.have}%` }} /></span></div>
          </div>
        </section>
      )}
      {tab === "skills" && thinTracks.length > 0 && (
        <p className="flex items-start gap-2 rounded-lg bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />Few skills: {thinTracks.map((tr) => `${tr.name} (${t.skills.filter((s) => s.tracks.includes(tr.id)).length})`).join(", ")}. Students in these tracks see a short list.</p>
      )}

      {tab !== "soft" && tab !== "tracks" && (
        <ToolbarBox search={search} onSearch={setSearch} placeholder="Search names and other names" filtersOpen={filtersOpen} onFiltersOpen={setFiltersOpen} filterCount={trackF !== "any" ? 1 : 0}
          panel={<FilterSelect label="Track" value={trackF} onChange={setTrackF} options={trackOptions} />}>
          {edit && tab === "skills" && <>
            <Button size="sm" variant="quiet" onClick={() => setMerge({ kind: "skill", from: t.skills[0].id, into: t.skills[1].id })}><GitMerge className="size-4" />Merge</Button>
            <Button size="sm" onClick={() => setSkillEdit(newSkill(trackF))}><Plus className="size-4" />Add skill</Button>
          </>}
          {edit && tab === "interests" && <Button size="sm" onClick={() => setInterestEdit({ id: `i-${Date.now()}`, name: "", aliases: [], tracks: trackF !== "any" ? [trackF] : [], skills: [] })}><Plus className="size-4" />Add interest</Button>}
        </ToolbarBox>
      )}

      {tab === "skills" && <>
        <ResultsLine shown={skills.length} total={t.skills.length} noun="skills" extra="most wanted first" />
        <AdminTable label="Technical skills" rows={skills} onOpen={edit ? (s) => setSkillEdit({ ...s }) : undefined} columns={[
          { key: "n", label: "Skill", render: (s) => <span className="font-semibold">{s.name}{s.ownLevels && <Badge variant="status-progress" className="ml-2">Custom text</Badge>}</span> },
          { key: "t", label: "Tracks", render: (s) => <span className="flex flex-wrap gap-1">{s.tracks.slice(0, 4).map((x) => <span key={x} className="rounded-sm bg-muted px-1.5 py-0.5 text-xs">{trackName(x)}</span>)}{s.tracks.length > 4 && <span className="text-xs text-muted-foreground">+{s.tracks.length - 4}</span>}</span> },
          { key: "a", label: "Other names", render: (s) => <span className="text-muted-foreground">{s.aliases.join(", ") || "—"}</span> },
          { key: "d", label: "Roles need it", className: "md:text-right", render: (s) => <span className="tabular-nums">{s.demand}%</span> },
        ]} />
      </>}

      {tab === "interests" && <>
        <p className="text-center text-sm text-muted-foreground">An interest is what the student wants to work in. Its skills drive "What to learn next"; they are never added to a profile.</p>
        <AdminTable label="Interests" rows={interests} onOpen={edit ? (i) => setInterestEdit({ ...i }) : undefined} columns={[
          { key: "n", label: "Interest", render: (i) => <span className="font-semibold">{i.name}</span> },
          { key: "t", label: "Tracks", render: (i) => <span className="text-sm text-muted-foreground">{i.tracks.map(trackName).join(", ")}</span> },
          { key: "k", label: "Skills the field needs", render: (i) => <span className="flex flex-wrap gap-1">{i.skills.map((k) => <span key={k} className="rounded-sm bg-signal-tint px-1.5 py-0.5 text-xs text-signal">{t.skills.find((s) => s.id === k)?.name ?? k}</span>)}</span> },
          { key: "a", label: "Other names", render: (i) => <span className="text-muted-foreground">{i.aliases.join(", ") || "—"}</span> },
        ]} />
      </>}

      {tab === "soft" && (
        <section className="space-y-4">
          <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"><Lock className="size-4" />Built in. Companies can rate the 6 marked "Interview" after an interview; the rest keep their assessment score.</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {SOFT_SKILL_GROUPS.map((g) => (
              <div key={g.group} className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
                <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{g.group}</h2><Badge variant="status-neutral">Built in</Badge></div>
                <ul className="space-y-1.5 text-sm">{g.skills.map((s) => <li key={s} className="flex items-center justify-between gap-2">{s}{INTERVIEW_VISIBLE.includes(s) && <span className="rounded-sm bg-signal-tint px-1.5 py-0.5 text-xs text-signal">Interview</span>}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "suggestions" && <>
        <p className="text-center text-sm text-muted-foreground">Typed by students and not in the list yet, most asked first. "Add" opens the form with the student's track filled in.</p>
        <AdminTable label="Suggestions" rows={suggestions} empty="No open suggestions." columns={[
          { key: "t", label: "Typed by students", render: (g) => <span className="font-semibold">{g.text}</span> },
          { key: "k", label: "Kind · track", render: (g) => <span className="text-muted-foreground">{g.kind}{g.track && ` · ${trackName(g.track)}`}</span> },
          { key: "c", label: "Students", className: "md:text-right", render: (g) => <span className="tabular-nums">{g.count}</span> },
          { key: "f", label: "First seen", render: (g) => <span className="text-muted-foreground">{fmtDate(g.firstAt)}</span> },
          { key: "x", label: "", className: "md:text-right", render: (g) => edit && <span className="inline-flex flex-wrap gap-1.5">
            <Button size="sm" onClick={() => { if (g.kind === "Skill") setSkillEdit({ ...newSkill(g.track, g.text), id: `k-from-${g.id}` }); else setInterestEdit({ id: `i-from-${g.id}`, name: g.text, aliases: [], tracks: g.track ? [g.track] : [], skills: [] }); }}>Add</Button>
            <Button size="sm" variant="secondary" onClick={() => setMapping({ id: g.id, to: (g.kind === "Skill" ? t.skills : t.interests)[0].name })}>Map to existing</Button>
            <Button size="sm" variant="quiet" onClick={() => { markSuggestion(g.id, "Dismissed"); toast(`${g.text} dismissed`); }}>Dismiss</Button>
          </span> },
        ]} />
      </>}

      {tab === "tracks" && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-end gap-2">
            {edit && <>
              <Button size="sm" variant="quiet" onClick={() => setMerge({ kind: "track", from: t.tracks[0].id, into: t.tracks[1].id })}><GitMerge className="size-4" />Merge tracks</Button>
              <Button size="sm" variant="secondary" onClick={() => setFieldEdit({ id: `field-${Date.now()}`, name: "", nameAr: "", version: 0, proof: "", levels: Array.from({ length: 10 }, () => ({ en: "", ar: "" })), interview: { basic: "", working: "", strong: "" } })}><Plus className="size-4" />Add field</Button>
              <Button size="sm" onClick={() => setTrackEdit({ id: `tr-${Date.now()}`, field: t.fields[0].id, name: "", nameAr: "", aliases: [] })}><Plus className="size-4" />Add track</Button>
            </>}
          </div>
          {t.fields.map((f) => (
            <section key={f.id} className="rounded-lg border border-card-border bg-card shadow-soft">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider p-4">
                <div><h2 className="font-semibold">{f.name} <span className="text-sm font-normal text-muted-foreground" dir="rtl">{f.nameAr}</span></h2>
                  <p className="text-sm text-muted-foreground">Proof: {f.proof || "—"} · Level texts version {f.version}{f.levels.some((l) => !l.ar) && " · Arabic texts missing"}</p></div>
                {edit && <Button size="sm" variant="secondary" onClick={() => setFieldEdit(f)}>Edit level texts</Button>}
              </div>
              <ul className="divide-y divide-divider">
                {t.tracks.filter((tr) => tr.field === f.id).map((tr) => {
                  const n = t.skills.filter((s) => s.tracks.includes(tr.id)).length;
                  return (
                    <li key={tr.id} className={cn("flex flex-wrap items-center gap-3 px-4 py-3 text-sm", tr.hidden && "opacity-60")}>
                      <span className="min-w-0 flex-1"><span className="font-medium">{tr.name}</span>{tr.hidden && <Badge variant="status-neutral" className="ml-2">Hidden</Badge>}<span className="ml-2 text-xs text-muted-foreground" dir="rtl">{tr.nameAr}</span></span>
                      <span className={cn("text-xs tabular-nums", n < 4 ? "font-medium text-status-waiting" : "text-muted-foreground")}>{n} skills</span>
                      {edit && <><Button size="sm" variant="quiet" onClick={() => setTrackEdit(tr)}>Edit</Button>
                        <Button size="sm" variant="quiet" onClick={() => saveTrack({ ...tr, hidden: !tr.hidden })}>{tr.hidden ? <><Eye className="size-4" />Show</> : <><EyeOff className="size-4" />Hide</>}</Button></>}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <p className="text-sm text-muted-foreground">A track in use is never deleted, only hidden from sign-up. Students who pick "Other" send a suggestion.</p>
        </div>
      )}

      {/* Skill form */}
      <CenterDialog open={!!skillEdit} onOpenChange={(o) => !o && setSkillEdit(null)} title={t.skills.some((s) => s.id === skillEdit?.id) ? `Edit ${skillEdit?.name}` : "Add a skill"} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setSkillEdit(null)}>Cancel</Button><Button disabled={!skillEdit?.name.trim() || !skillEdit?.tracks.length} onClick={() => {
          const s = skillEdit!; saveSkill({ ...s, name: s.name.trim() });
          const from = s.id.startsWith("k-from-") ? s.id.slice(7) : ""; if (from) markSuggestion(from, "Added");
          setSkillEdit(null); toast.success("Saved"); }}>Save</Button></>}>
        {skillEdit && <div className="space-y-4">
          <label className="block"><span className="mb-1 block font-medium">Name</span><input value={skillEdit.name} onChange={(e) => setSkillEdit({ ...skillEdit, name: e.target.value })} className={field} /></label>
          <Aliases value={skillEdit.aliases} onChange={(v) => setSkillEdit({ ...skillEdit, aliases: v })} />
          <Chips label="Tracks (at least one)" all={t.tracks.filter((x) => !x.hidden)} value={skillEdit.tracks} onChange={(v) => setSkillEdit({ ...skillEdit, tracks: v })} />
          {!skillEdit.tracks.length && <p className="text-xs text-danger">Pick at least one track, or no student will see this skill.</p>}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!skillEdit.ownLevels} onChange={(e) => setSkillEdit({ ...skillEdit, ownLevels: e.target.checked ? t.fields[0].levels.map((l) => ({ ...l })) : undefined })} className="size-4 accent-[var(--signal)]" />Write its own level texts (only when the field's texts don't fit)</label>
          {skillEdit.ownLevels && <div className="max-h-56 space-y-1.5 overflow-y-auto">{skillEdit.ownLevels.map((l, i) => (
            <div key={i} className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-2"><span className="text-xs font-semibold">{i + 1}</span>
              <input value={l.en} onChange={(e) => setSkillEdit({ ...skillEdit, ownLevels: skillEdit.ownLevels!.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)) })} aria-label={`Level ${i + 1}`} className={field} /></div>
          ))}</div>}
        </div>}
      </CenterDialog>

      {/* Interest form */}
      <CenterDialog open={!!interestEdit} onOpenChange={(o) => !o && setInterestEdit(null)} title={t.interests.some((i) => i.id === interestEdit?.id) ? `Edit ${interestEdit?.name}` : "Add an interest"} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setInterestEdit(null)}>Cancel</Button><Button disabled={!interestEdit?.name.trim() || !interestEdit?.tracks.length} onClick={() => {
          const i = interestEdit!; saveInterest({ ...i, name: i.name.trim() });
          const from = i.id.startsWith("i-from-") ? i.id.slice(7) : ""; if (from) markSuggestion(from, "Added");
          setInterestEdit(null); toast.success("Saved"); }}>Save</Button></>}>
        {interestEdit && <div className="space-y-4">
          <label className="block"><span className="mb-1 block font-medium">Name</span><input value={interestEdit.name} onChange={(e) => setInterestEdit({ ...interestEdit, name: e.target.value })} className={field} /></label>
          <Aliases value={interestEdit.aliases} onChange={(v) => setInterestEdit({ ...interestEdit, aliases: v })} />
          <Chips label="Tracks it shows for (at least one)" all={t.tracks.filter((x) => !x.hidden)} value={interestEdit.tracks} onChange={(v) => setInterestEdit({ ...interestEdit, tracks: v })} />
          <Chips label="Skills this field needs" all={t.skills} value={interestEdit.skills} onChange={(v) => setInterestEdit({ ...interestEdit, skills: v })} />
          <p className="text-xs text-muted-foreground">Used for "What to learn next" and the interests part of the match. Never added to a student's profile.</p>
        </div>}
      </CenterDialog>

      {/* Track form */}
      <CenterDialog open={!!trackEdit} onOpenChange={(o) => !o && setTrackEdit(null)} title={t.tracks.some((x) => x.id === trackEdit?.id) ? `Edit ${trackEdit?.name}` : "Add a track"}
        footer={<><Button variant="quiet" onClick={() => setTrackEdit(null)}>Cancel</Button><Button disabled={!trackEdit?.name.trim()} onClick={() => { saveTrack({ ...trackEdit!, name: trackEdit!.name.trim() }); setTrackEdit(null); toast.success("Saved"); }}>Save</Button></>}>
        {trackEdit && <div className="space-y-3">
          <label className="block"><span className="mb-1 block font-medium">Name</span><input value={trackEdit.name} onChange={(e) => setTrackEdit({ ...trackEdit, name: e.target.value })} className={field} /></label>
          <label className="block"><span className="mb-1 block font-medium">Arabic name</span><input dir="rtl" value={trackEdit.nameAr} onChange={(e) => setTrackEdit({ ...trackEdit, nameAr: e.target.value })} className={field} /></label>
          <label className="block"><span className="mb-1 block font-medium">Field</span><select value={trackEdit.field} onChange={(e) => setTrackEdit({ ...trackEdit, field: e.target.value })} className={field}>{t.fields.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
          <Aliases value={trackEdit.aliases} onChange={(v) => setTrackEdit({ ...trackEdit, aliases: v })} />
        </div>}
      </CenterDialog>

      {/* Field editor (existing) or new field */}
      {fieldEdit && fieldEdit.version > 0 && <FieldEditor f={fieldEdit} onClose={() => setFieldEdit(null)} />}
      <CenterDialog open={!!fieldEdit && fieldEdit.version === 0} onOpenChange={(o) => !o && setFieldEdit(null)} title="Add a field"
        footer={<><Button variant="quiet" onClick={() => setFieldEdit(null)}>Cancel</Button><Button disabled={!fieldEdit?.name.trim()} onClick={() => { addField({ ...fieldEdit!, version: 1, levels: t.fields[0].levels.map((l) => ({ ...l })), interview: { ...t.fields[0].interview } }); setFieldEdit(null); toast.success("Added. Now edit its level texts."); }}>Add</Button></>}>
        {fieldEdit && fieldEdit.version === 0 && <div className="space-y-3">
          <p className="text-muted-foreground">A new field starts with copies of the IT texts. Edit its 10 level texts, proof type and interview lines before students use it.</p>
          <label className="block"><span className="mb-1 block font-medium">Name</span><input value={fieldEdit.name} onChange={(e) => setFieldEdit({ ...fieldEdit, name: e.target.value })} className={field} placeholder="e.g. Engineering" /></label>
          <label className="block"><span className="mb-1 block font-medium">Arabic name</span><input dir="rtl" value={fieldEdit.nameAr} onChange={(e) => setFieldEdit({ ...fieldEdit, nameAr: e.target.value })} className={field} /></label>
          <label className="block"><span className="mb-1 block font-medium">Proof for 8-10</span><input value={fieldEdit.proof} onChange={(e) => setFieldEdit({ ...fieldEdit, proof: e.target.value })} className={field} /></label>
        </div>}
      </CenterDialog>

      {/* Merge */}
      <CenterDialog open={!!merge} onOpenChange={(o) => !o && setMerge(null)} title={merge?.kind === "track" ? "Merge two tracks" : "Merge two skills"}
        footer={<><Button variant="quiet" onClick={() => setMerge(null)}>Cancel</Button><Button disabled={!merge || merge.from === merge.into} onClick={() => { if (merge!.kind === "skill") mergeSkill(merge!.from, merge!.into); else mergeTrack(merge!.from, merge!.into); setMerge(null); toast.success("Merged"); }}>Merge</Button></>}>
        {merge && (() => { const list = merge.kind === "skill" ? t.skills : t.tracks; return <div className="space-y-3">
          <p className="text-muted-foreground">The first becomes another name of the second. {merge.kind === "skill" ? "Students and roles" : "Students, skills and interests"} move over.</p>
          <label className="block"><span className="mb-1 block font-medium">Merge</span><select value={merge.from} onChange={(e) => setMerge({ ...merge, from: e.target.value })} className={field}>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <label className="block"><span className="mb-1 block font-medium">Into</span><select value={merge.into} onChange={(e) => setMerge({ ...merge, into: e.target.value })} className={field}>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        </div>; })()}
      </CenterDialog>

      {/* Map a suggestion */}
      <CenterDialog open={!!mapping} onOpenChange={(o) => !o && setMapping(null)} title="Map to an existing one"
        footer={<><Button variant="quiet" onClick={() => setMapping(null)}>Cancel</Button><Button onClick={() => { const g = a.suggestions.find((x) => x.id === mapping!.id)!; addAlias(g.kind === "Skill" ? "skill" : "interest", mapping!.to, g.text); markSuggestion(g.id, "Mapped", mapping!.to); setMapping(null); toast.success("Added as another name"); }}>Map</Button></>}>
        {mapping && (() => { const g = a.suggestions.find((x) => x.id === mapping.id)!; const list = g.kind === "Skill" ? t.skills : t.interests; return (
          <div className="space-y-3"><p className="text-muted-foreground">"{g.text}" becomes another name of:</p>
            <select value={mapping.to} onChange={(e) => setMapping({ ...mapping, to: e.target.value })} className={field} aria-label="Existing item">{list.map((x) => <option key={x.id}>{x.name}</option>)}</select></div>
        ); })()}
      </CenterDialog>
    </div>
  );
}
