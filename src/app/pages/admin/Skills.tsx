import React, { useState } from "react";
import { GitMerge, Lock, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { PageTabs, ToolbarBox, FilterSelect, ResultsLine } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { AdminTable, ModeratorNote, fmtDate, useCan, useParam } from "../../components/admin/AdminKit";
import { decideSuggestion, mergeSkills, saveInterest, saveSkill, useAdmin, type Interest, type TechSkill } from "../../data/admin";
import { SOFT_SKILL_GROUPS } from "../../data/softSkills";

// Skills & Interests (plan section 8). Technical skills = what the student knows (with aliases
// and merge). Interests = what the student wants to work in, independent of skills; each links
// to the skills the field needs (S5), used for "What to learn next" and never added to a profile.
// Soft skills are the fixed 15. Suggestions = what students typed that does not exist (S4).

type Tab = "skills" | "interests" | "soft" | "suggestions";
const TOTAL_ROLES = 100, TOTAL_STUDENTS = 800; // mock totals for the market-gap card (S3)

function Aliases({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState("");
  const add = () => { const v = t.trim(); if (v && !value.includes(v)) onChange([...value, v]); setT(""); };
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {value.map((a) => <span key={a} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs">{a}<button type="button" aria-label={`Remove ${a}`} onClick={() => onChange(value.filter((x) => x !== a))}><X className="size-3" /></button></span>)}
        {value.length === 0 && <span className="text-xs text-muted-foreground">No other names yet.</span>}
      </div>
      <div className="flex gap-2">
        <input value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="Other name students type" aria-label="Add another name"
          className="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal" />
        <Button size="sm" variant="secondary" onClick={add}>Add</Button>
      </div>
    </div>
  );
}

const field = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal";

export function AdminSkills() {
  const a = useAdmin();
  const { can } = useCan();
  const [tab, setTab] = useParam("tab", "skills");
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("any");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [skillEdit, setSkillEdit] = useState<(Partial<TechSkill> & { aliases: string[] }) | null>(null);
  const [interestEdit, setInterestEdit] = useState<(Partial<Interest> & { aliases: string[]; skills: string[] }) | null>(null);
  const [merge, setMerge] = useState<{ from: string; into: string } | null>(null);
  const [mapping, setMapping] = useState<{ id: string; to: string } | null>(null);

  const q = search.trim().toLowerCase();
  const match = (name: string, aliases: string[]) => !q || name.toLowerCase().includes(q) || aliases.some((x) => x.toLowerCase().includes(q));
  const skills = a.skills.filter((s) => match(s.name, s.aliases) && (cat === "any" || s.category === cat)).sort((x, y) => x.name.localeCompare(y.name));
  const interests = a.interests.filter((i) => match(i.name, i.aliases) && (cat === "any" || i.category === cat));
  const suggestions = a.suggestions.filter((g) => g.status === "Open" && (!q || g.text.toLowerCase().includes(q))).sort((x, y) => y.count - x.count);
  const cats = [...new Set((tab === "interests" ? a.interests : a.skills).map((x) => x.category))].sort();
  const gap = [...a.skills].map((s) => ({ s, roles: Math.round((s.roles / TOTAL_ROLES) * 100), have: Math.round((s.students / TOTAL_STUDENTS) * 100) })).sort((x, y) => (y.roles - y.have) - (x.roles - x.have))[0];
  const edit = can("skills");

  return (
    <div className="space-y-5">
      <PageTabs label="Skills and interests" value={tab as Tab} onChange={(t) => { setTab(t); setCat("any"); }}
        tabs={[{ id: "skills", label: "Technical skills", count: a.skills.length }, { id: "interests", label: "Interests", count: a.interests.length }, { id: "soft", label: "Soft skills", count: 15 }, { id: "suggestions", label: "Suggestions", count: a.suggestions.filter((g) => g.status === "Open").length }]} />
      {!edit && <ModeratorNote />}

      {tab === "skills" && gap && (
        <section aria-label="Market gap" className="flex flex-col gap-3 rounded-lg border border-card-border bg-card p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Biggest market gap</p>
            <p className="text-lg"><b>{gap.s.name}</b> is required by <b className="tabular-nums">{gap.roles}%</b> of roles and held by <b className="tabular-nums">{gap.have}%</b> of students.</p>
          </div>
          <div className="w-full max-w-xs space-y-1.5 text-xs">
            <div className="flex items-center gap-2"><span className="w-16 text-muted-foreground">Roles</span><span className="h-2 flex-1 rounded-full bg-muted"><span className="block h-full rounded-full bg-foreground" style={{ width: `${gap.roles}%` }} /></span></div>
            <div className="flex items-center gap-2"><span className="w-16 text-muted-foreground">Students</span><span className="h-2 flex-1 rounded-full bg-muted"><span className="block h-full rounded-full bg-signal" style={{ width: `${gap.have}%` }} /></span></div>
          </div>
        </section>
      )}

      {tab !== "soft" && (
        <ToolbarBox search={search} onSearch={setSearch} placeholder={tab === "suggestions" ? "Search suggestions" : "Search names and other names"}
          filtersOpen={filtersOpen} onFiltersOpen={tab === "suggestions" ? undefined : setFiltersOpen} filterCount={cat !== "any" ? 1 : 0}
          panel={tab === "suggestions" ? undefined : <FilterSelect label="Category" value={cat} onChange={setCat} options={[["any", "Any"], ...cats.map((c) => [c, c] as [string, string])]} />}>
          {edit && tab === "skills" && <>
            <Button size="sm" variant="quiet" onClick={() => setMerge({ from: a.skills[0].id, into: a.skills[1].id })}><GitMerge className="size-4" />Merge</Button>
            <Button size="sm" onClick={() => setSkillEdit({ name: "", category: cats[0] ?? "Other", aliases: [] })}><Plus className="size-4" />Add skill</Button>
          </>}
          {edit && tab === "interests" && <Button size="sm" onClick={() => setInterestEdit({ name: "", category: cats[0] ?? "Other", aliases: [], skills: [] })}><Plus className="size-4" />Add interest</Button>}
        </ToolbarBox>
      )}

      {tab === "skills" && <>
        <ResultsLine shown={skills.length} total={a.skills.length} noun="skills" />
        <AdminTable label="Technical skills" rows={skills} onOpen={edit ? (s) => setSkillEdit({ ...s }) : undefined} columns={[
          { key: "n", label: "Skill", render: (s) => <span className="font-semibold">{s.name}</span> },
          { key: "c", label: "Category", render: (s) => <Badge variant="status-neutral">{s.category}</Badge> },
          { key: "a", label: "Other names", render: (s) => <span className="text-muted-foreground">{s.aliases.join(", ") || "—"}</span> },
          { key: "s", label: "Students", className: "md:text-right", render: (s) => <span className="tabular-nums">{s.students}</span> },
          { key: "r", label: "Roles need it", className: "md:text-right", render: (s) => <span className="tabular-nums">{s.roles}</span> },
        ]} />
      </>}

      {tab === "interests" && <>
        <p className="text-center text-sm text-muted-foreground">An interest is what the student wants to work in. The linked skills drive "What to learn next"; they are never added to a profile.</p>
        <AdminTable label="Interests" rows={interests} onOpen={edit ? (i) => setInterestEdit({ ...i }) : undefined} columns={[
          { key: "n", label: "Interest", render: (i) => <span className="font-semibold">{i.name}</span> },
          { key: "c", label: "Category", render: (i) => <Badge variant="status-neutral">{i.category}</Badge> },
          { key: "k", label: "Skills the field needs", render: (i) => <span className="flex flex-wrap gap-1">{i.skills.map((k) => <span key={k} className="rounded-sm bg-signal-tint px-1.5 py-0.5 text-xs text-signal">{k}</span>)}{i.skills.length === 0 && <span className="text-muted-foreground">Not linked yet</span>}</span> },
          { key: "a", label: "Other names", render: (i) => <span className="text-muted-foreground">{i.aliases.join(", ") || "—"}</span> },
          { key: "s", label: "Students", className: "md:text-right", render: (i) => <span className="tabular-nums">{i.students}</span> },
        ]} />
      </>}

      {tab === "soft" && (
        <section className="space-y-4">
          <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"><Lock className="size-4" />Built in. The 15 soft skills come from the assessment and cannot be edited. Companies adjust them only after an interview.</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {SOFT_SKILL_GROUPS.map((g) => (
              <div key={g.group} className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
                <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">{g.group}</h2><Badge variant="status-neutral">Built in</Badge></div>
                <ul className="space-y-1.5 text-sm">{g.skills.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "suggestions" && <>
        <p className="text-center text-sm text-muted-foreground">Skills and interests students typed that do not exist yet, most asked first.</p>
        <AdminTable label="Suggestions" rows={suggestions} empty="No open suggestions." columns={[
          { key: "t", label: "Typed by students", render: (g) => <span className="font-semibold">{g.text}</span> },
          { key: "k", label: "Kind", render: (g) => <Badge variant="status-neutral">{g.kind}</Badge> },
          { key: "c", label: "Students", className: "md:text-right", render: (g) => <span className="tabular-nums">{g.count}</span> },
          { key: "f", label: "First seen", render: (g) => <span className="text-muted-foreground">{fmtDate(g.firstAt)}</span> },
          { key: "x", label: "", className: "md:text-right", render: (g) => edit && <span className="inline-flex flex-wrap gap-1.5">
            <Button size="sm" onClick={() => { decideSuggestion(g.id, "Added"); toast.success(`${g.text} added`); }}>Add</Button>
            <Button size="sm" variant="secondary" onClick={() => setMapping({ id: g.id, to: (g.kind === "Skill" ? a.skills : a.interests)[0].name })}>Map to existing</Button>
            <Button size="sm" variant="quiet" onClick={() => { decideSuggestion(g.id, "Dismissed"); toast(`${g.text} dismissed`); }}>Dismiss</Button>
          </span> },
        ]} />
      </>}

      {/* Add / edit skill */}
      <CenterDialog open={!!skillEdit} onOpenChange={(o) => !o && setSkillEdit(null)} title={skillEdit?.id ? `Edit ${skillEdit.name}` : "Add a skill"} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setSkillEdit(null)}>Cancel</Button><Button disabled={!skillEdit?.name?.trim()} onClick={() => { saveSkill({ id: skillEdit!.id, name: skillEdit!.name!.trim(), category: skillEdit!.category!, aliases: skillEdit!.aliases }); setSkillEdit(null); toast.success("Saved"); }}>Save</Button></>}>
        {skillEdit && <div className="space-y-4">
          <label className="block"><span className="mb-1 block font-medium">Name</span><input value={skillEdit.name} onChange={(e) => setSkillEdit({ ...skillEdit, name: e.target.value })} className={field} /></label>
          <label className="block"><span className="mb-1 block font-medium">Category</span><input list="skill-cats" value={skillEdit.category} onChange={(e) => setSkillEdit({ ...skillEdit, category: e.target.value })} className={field} /><datalist id="skill-cats">{[...new Set(a.skills.map((s) => s.category))].map((c) => <option key={c} value={c} />)}</datalist></label>
          <div><span className="mb-1 block font-medium">Other names</span><Aliases value={skillEdit.aliases} onChange={(v) => setSkillEdit({ ...skillEdit, aliases: v })} /></div>
        </div>}
      </CenterDialog>

      {/* Add / edit interest */}
      <CenterDialog open={!!interestEdit} onOpenChange={(o) => !o && setInterestEdit(null)} title={interestEdit?.id ? `Edit ${interestEdit.name}` : "Add an interest"} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setInterestEdit(null)}>Cancel</Button><Button disabled={!interestEdit?.name?.trim()} onClick={() => { saveInterest({ id: interestEdit!.id, name: interestEdit!.name!.trim(), category: interestEdit!.category!, aliases: interestEdit!.aliases, skills: interestEdit!.skills }); setInterestEdit(null); toast.success("Saved"); }}>Save</Button></>}>
        {interestEdit && <div className="space-y-4">
          <label className="block"><span className="mb-1 block font-medium">Name</span><input value={interestEdit.name} onChange={(e) => setInterestEdit({ ...interestEdit, name: e.target.value })} className={field} /></label>
          <label className="block"><span className="mb-1 block font-medium">Category</span><input value={interestEdit.category} onChange={(e) => setInterestEdit({ ...interestEdit, category: e.target.value })} className={field} /></label>
          <div><span className="mb-1 block font-medium">Other names</span><Aliases value={interestEdit.aliases} onChange={(v) => setInterestEdit({ ...interestEdit, aliases: v })} /></div>
          <fieldset>
            <legend className="mb-1 font-medium">Skills this field needs</legend>
            <p className="mb-2 text-xs text-muted-foreground">Used for "What to learn next" and the interests part of the match. Never added to a student's profile.</p>
            <div className="flex flex-wrap gap-1.5">
              {a.skills.map((s) => { const on = interestEdit.skills.includes(s.name); return (
                <button key={s.id} type="button" aria-pressed={on} onClick={() => setInterestEdit({ ...interestEdit, skills: on ? interestEdit.skills.filter((x) => x !== s.name) : [...interestEdit.skills, s.name] })}
                  className={on ? "rounded-full bg-signal-tint px-2.5 py-1 text-xs font-medium text-signal ring-1 ring-signal" : "rounded-full bg-muted px-2.5 py-1 text-xs"}>{s.name}</button>
              ); })}
            </div>
          </fieldset>
        </div>}
      </CenterDialog>

      {/* Merge */}
      <CenterDialog open={!!merge} onOpenChange={(o) => !o && setMerge(null)} title="Merge two skills"
        footer={<><Button variant="quiet" onClick={() => setMerge(null)}>Cancel</Button><Button disabled={!merge || merge.from === merge.into} onClick={() => { mergeSkills(merge!.from, merge!.into); setMerge(null); toast.success("Merged"); }}>Merge</Button></>}>
        {merge && <div className="space-y-3">
          <p className="text-muted-foreground">The first skill becomes another name of the second. Students and roles move over.</p>
          <label className="block"><span className="mb-1 block font-medium">Merge</span><select value={merge.from} onChange={(e) => setMerge({ ...merge, from: e.target.value })} className={field}>{a.skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label className="block"><span className="mb-1 block font-medium">Into</span><select value={merge.into} onChange={(e) => setMerge({ ...merge, into: e.target.value })} className={field}>{a.skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        </div>}
      </CenterDialog>

      {/* Map a suggestion to an existing skill or interest */}
      <CenterDialog open={!!mapping} onOpenChange={(o) => !o && setMapping(null)} title="Map to an existing one"
        footer={<><Button variant="quiet" onClick={() => setMapping(null)}>Cancel</Button><Button onClick={() => { decideSuggestion(mapping!.id, "Mapped", mapping!.to); setMapping(null); toast.success("Mapped as another name"); }}>Map</Button></>}>
        {mapping && (() => { const g = a.suggestions.find((x) => x.id === mapping.id)!; const list = g.kind === "Skill" ? a.skills : a.interests; return (
          <div className="space-y-3">
            <p className="text-muted-foreground">"{g.text}" becomes another name of:</p>
            <select value={mapping.to} onChange={(e) => setMapping({ ...mapping, to: e.target.value })} className={field} aria-label="Existing item">{list.map((x) => <option key={x.id}>{x.name}</option>)}</select>
          </div>
        ); })()}
      </CenterDialog>
    </div>
  );
}
