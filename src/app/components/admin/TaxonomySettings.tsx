import React, { useState } from "react";
import { EyeOff, Eye, GitMerge, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { CenterDialog } from "../ui/SidePanel";
import { Badge } from "../ui/Badge";
import { useCan } from "./AdminKit";
import { pushMerge, pushTaxonomy } from "../../api/platformData";
import { setTaxonomy, useTaxonomy, type Sector, type University } from "../../data/taxonomy";
import { logAdminAction, useAdmin } from "../../data/admin";

// Settings sections (plan V2 admin 5 and 9): the approved universities used by the automatic
// student check, and the company sectors students can hide from. Conventional banks have no
// sector; the admin approves or rejects every company at verification.

const field = "h-9 rounded-md border border-input bg-card px-2 text-sm outline-none focus:border-signal";
// Mock: students hiding from each sector (the backend counts these).
const HIDING: Record<string, number> = { "islamic-banking": 12, insurance: 41, telecom: 8, government: 64, hospitality: 19, consulting: 6 };
const SECTOR_SUGGESTIONS = [{ text: "Gaming studios", count: 3 }, { text: "Agritech", count: 2 }];

export function UniversitiesSettings() {
  const t = useTaxonomy();
  const { can } = useCan();
  const [edit, setEdit] = useState<University | null>(null);
  const save = (u: University) => {
    const exists = t.universities.some((x) => x.id === u.id);
    pushTaxonomy("universities", u);
    setTaxonomy((s) => ({ ...s, universities: exists ? s.universities.map((x) => (x.id === u.id ? u : x)) : [...s.universities, u] }));
    logAdminAction(exists ? "Edited university" : "Added university", u.name, undefined, "Settings", "/admin/settings/universities#universities");
    setEdit(null); toast.success("Saved");
  };
  return (
    <section id="universities" aria-labelledby="uni-title" className="scroll-mt-24 rounded-lg border border-card-border bg-card shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-divider p-5">
        <div><h2 id="uni-title" className="font-semibold">Approved universities</h2>
          <p className="text-sm text-muted-foreground">The automatic check reads a student's document and gives the "Verified student" badge when the university, the semester dates and the student number format match.</p></div>
        {can("settings") && <Button size="sm" onClick={() => setEdit({ id: `u-${Date.now()}`, name: "", nameAr: "", documents: ["Enrollment certificate", "Student ID card"], semester: { name: "Spring 2026", start: "2026-02-15", end: "2026-06-15" }, studentNumber: "^\\d{8}$" })}><Plus className="size-4" />Add university</Button>}
      </div>
      <ul className="divide-y divide-divider">
        {t.universities.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <span className="min-w-0 flex-1"><span className="block font-medium">{u.name}</span><span className="text-xs text-muted-foreground" dir="rtl">{u.nameAr}</span></span>
            <span className="text-muted-foreground">{u.semester.name}: {u.semester.start} → {u.semester.end}</span>
            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{u.studentNumber}</code>
            {can("settings") && <Button size="sm" variant="quiet" onClick={() => setEdit(u)}>Edit</Button>}
          </li>
        ))}
      </ul>
      <CenterDialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.name || "Add university"} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setEdit(null)}>Cancel</Button><Button disabled={!edit?.name.trim()} onClick={() => edit && save(edit)}>Save</Button></>}>
        {edit && <div className="grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-1 block font-medium">Name</span><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={field + " w-full"} /></label>
          <label className="sm:col-span-2"><span className="mb-1 block font-medium">Arabic name</span><input dir="rtl" value={edit.nameAr} onChange={(e) => setEdit({ ...edit, nameAr: e.target.value })} className={field + " w-full"} /></label>
          <label><span className="mb-1 block font-medium">Semester</span><input value={edit.semester.name} onChange={(e) => setEdit({ ...edit, semester: { ...edit.semester, name: e.target.value } })} className={field + " w-full"} /></label>
          <label><span className="mb-1 block font-medium">Student number format</span><input value={edit.studentNumber} onChange={(e) => setEdit({ ...edit, studentNumber: e.target.value })} className={field + " w-full font-mono"} /></label>
          <label><span className="mb-1 block font-medium">Starts</span><input type="date" value={edit.semester.start} onChange={(e) => setEdit({ ...edit, semester: { ...edit.semester, start: e.target.value } })} className={field + " w-full"} /></label>
          <label><span className="mb-1 block font-medium">Ends</span><input type="date" value={edit.semester.end} onChange={(e) => setEdit({ ...edit, semester: { ...edit.semester, end: e.target.value } })} className={field + " w-full"} /></label>
          <label className="sm:col-span-2"><span className="mb-1 block font-medium">Accepted documents (comma separated)</span><input value={edit.documents.join(", ")} onChange={(e) => setEdit({ ...edit, documents: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} className={field + " w-full"} /></label>
        </div>}
      </CenterDialog>
    </section>
  );
}

export function SectorsSettings() {
  const t = useTaxonomy();
  const a = useAdmin();
  const { can } = useCan();
  const [adding, setAdding] = useState<Sector | null>(null);
  const [merge, setMerge] = useState<{ from: string; into: string } | null>(null);
  // Demo companies store a short industry; map it to a sector id (the backend stores sector_id).
  const SECTOR_OF: Record<string, string> = { Cloud: "software", Data: "software", Software: "software" };
  const companiesIn = (s: Sector) => a.companyUsers.filter((c) => (SECTOR_OF[c.industry] ?? t.sectors.find((x) => x.name === c.industry)?.id ?? "other") === s.id).length;
  const toggle = (s: Sector) => { pushTaxonomy("sectors", { ...s, hidden: !s.hidden }); setTaxonomy((x) => ({ ...x, sectors: x.sectors.map((y) => (y.id === s.id ? { ...y, hidden: !y.hidden } : y)) })); logAdminAction(s.hidden ? "Showed sector" : "Hid sector", s.name, undefined, "Settings", "/admin/settings/universities#sectors"); };
  const doMerge = () => {
    if (!merge || merge.from === merge.into) return;
    const from = t.sectors.find((s) => s.id === merge.from)!, into = t.sectors.find((s) => s.id === merge.into)!;
    pushMerge("sectors", from.id, into.id);
    setTaxonomy((x) => ({ ...x, sectors: x.sectors.filter((s) => s.id !== from.id).map((s) => (s.id === into.id ? { ...s, aliases: [...s.aliases, from.name, ...from.aliases] } : s)) }));
    logAdminAction(`Merged ${from.name} into ${into.name}`, into.name, "Companies and students' hide settings moved over.", "Settings", "/admin/settings/universities#sectors");
    setMerge(null); toast.success("Merged. Companies and students' hide settings moved over.");
  };
  return (
    <section id="sectors" aria-labelledby="sectors-title" className="scroll-mt-24 rounded-lg border border-card-border bg-card shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-divider p-5">
        <div><h2 id="sectors-title" className="font-semibold">Company sectors</h2>
          <p className="text-sm text-muted-foreground">Companies pick one at sign-up; students can hide from a whole sector. A sector in use cannot be deleted, only hidden. Companies change sector only through an admin.</p></div>
        {can("settings") && <div className="flex gap-2">
          <Button size="sm" variant="quiet" onClick={() => setMerge({ from: t.sectors[0].id, into: t.sectors[1].id })}><GitMerge className="size-4" />Merge</Button>
          <Button size="sm" onClick={() => setAdding({ id: `sec-${Date.now()}`, name: "", nameAr: "", aliases: [] })}><Plus className="size-4" />Add sector</Button>
        </div>}
      </div>
      <ul className="grid divide-y divide-divider lg:grid-cols-2 lg:divide-y-0 lg:[&>li]:border-b lg:[&>li]:border-divider lg:[&>li:nth-child(odd)]:border-r">
        {t.sectors.map((s) => (
          <li key={s.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm ${s.hidden ? "opacity-60" : ""}`}>
            <span className="min-w-0 flex-1"><span className="block font-medium">{s.name}{s.hidden && <Badge variant="status-neutral" className="ml-2">Hidden</Badge>}</span><span className="text-xs text-muted-foreground" dir="rtl">{s.nameAr}</span></span>
            <span className="text-xs tabular-nums text-muted-foreground">{companiesIn(s)} companies · {HIDING[s.id] ?? 0} students hide</span>
            {can("settings") && <Button size="sm" variant="quiet" onClick={() => toggle(s)}>{s.hidden ? <><Eye className="size-4" />Show</> : <><EyeOff className="size-4" />Hide</>}</Button>}
          </li>
        ))}
      </ul>
      <div className="border-t border-divider p-5">
        <h3 className="mb-2 text-sm font-semibold">Suggested by companies ("Other")</h3>
        <ul className="flex flex-wrap gap-2">{SECTOR_SUGGESTIONS.map((g) => <li key={g.text} className="rounded-full bg-muted px-3 py-1 text-sm">{g.text} · {g.count}</li>)}</ul>
      </div>
      <CenterDialog open={!!adding} onOpenChange={(o) => !o && setAdding(null)} title="Add a sector"
        footer={<><Button variant="quiet" onClick={() => setAdding(null)}>Cancel</Button><Button disabled={!adding?.name.trim()} onClick={() => { const n = adding!; pushTaxonomy("sectors", { ...n, name: n.name.trim() }); setTaxonomy((x) => ({ ...x, sectors: [...x.sectors, { ...n, name: n.name.trim() }] })); logAdminAction("Added sector", n.name, undefined, "Settings", "/admin/settings/universities#sectors"); setAdding(null); toast.success("Added"); }}>Add</Button></>}>
        {adding && <div className="space-y-3">
          <label className="block"><span className="mb-1 block font-medium">Name</span><input value={adding.name} onChange={(e) => setAdding({ ...adding, name: e.target.value })} className={field + " w-full"} /></label>
          <label className="block"><span className="mb-1 block font-medium">Arabic name</span><input dir="rtl" value={adding.nameAr} onChange={(e) => setAdding({ ...adding, nameAr: e.target.value })} className={field + " w-full"} /></label>
        </div>}
      </CenterDialog>
      <CenterDialog open={!!merge} onOpenChange={(o) => !o && setMerge(null)} title="Merge two sectors"
        footer={<><Button variant="quiet" onClick={() => setMerge(null)}>Cancel</Button><Button disabled={!merge || merge.from === merge.into} onClick={doMerge}>Merge</Button></>}>
        {merge && <div className="space-y-3">
          <p className="text-muted-foreground">Companies in the first sector move to the second. Students who hid from the first stay hidden from the second.</p>
          <label className="block"><span className="mb-1 block font-medium">Merge</span><select value={merge.from} onChange={(e) => setMerge({ ...merge, from: e.target.value })} className={field + " w-full"}>{t.sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label className="block"><span className="mb-1 block font-medium">Into</span><select value={merge.into} onChange={(e) => setMerge({ ...merge, into: e.target.value })} className={field + " w-full"}>{t.sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        </div>}
      </CenterDialog>
    </section>
  );
}
