import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import { Star } from "lucide-react";
import { PageTabs, ToolbarBox, ResultsLine } from "../../components/ui/PageToolbar";
import { SidePanel } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { AdminTable, DecisionDialog, Facts, PanelSection, Waiting, fmtDateTime, toggleIn, useParam } from "../../components/admin/AdminKit";
import { decideFeedback, useAdmin, type FeedbackItem, adminApiMode } from "../../data/admin";

// Feedback moderation (plan section 7). F1: rules flag feedback; everything else publishes on its
// own. F2: edits are transparent ("Edited by Matchline", the author is told what changed).
// Feedback exists only where there was a real interview or training.

type Tab = FeedbackItem["status"];
const TABS: Tab[] = ["Pending", "Flagged", "Published", "Hidden"];

function Stars({ n }: { n: number }) {
  return <span className="inline-flex items-center gap-0.5" aria-label={`${n} of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={i <= n ? "size-3.5 fill-rating text-rating" : "size-3.5 text-divider"} aria-hidden="true" />)}</span>;
}

export function AdminFeedbackModeration() {
  const a = useAdmin();
  const [sel, setSel] = useParam("f");
  const selected = a.feedback.find((x) => x.id === sel);
  const [tabParam, setTab] = useParam("tab", "Flagged");
  const tab = (selected?.status ?? tabParam) as Tab;
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<("Student" | "Company")[]>([]);
  const [dialog, setDialog] = useState<"publish" | "hide" | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  useEffect(() => { setEditing(false); setDraft(selected?.text ?? ""); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = search.trim().toLowerCase();
  const inTab = a.feedback.filter((f) => f.status === tab);
  const rows = inTab.filter((f) => (chips.length === 0 || chips.includes(f.authorKind)) && (!q || [f.author, f.subject, f.text].some((x) => x.toLowerCase().includes(q)))).sort((x, y) => x.at.localeCompare(y.at));
  const f = selected;
  const canDecide = f && (f.status === "Pending" || f.status === "Flagged" || adminApiMode()); // API mode: reviews go live at once, so the admin can hide or restore any

  return (
    <div className="space-y-5">
      <PageTabs label="Feedback status" value={tab} onChange={(t) => { setTab(t); setSel(""); }} tabs={TABS.map((t) => ({ id: t, label: t, count: a.feedback.filter((x) => x.status === t).length }))} />
      <ToolbarBox search={search} onSearch={setSearch} placeholder="Search names or text" inlineChips active={chips} onToggle={(k) => setChips(toggleIn(chips, k))}
        chips={[{ key: "Student" as const, label: "From students", count: inTab.filter((x) => x.authorKind === "Student").length }, { key: "Company" as const, label: "From companies", count: inTab.filter((x) => x.authorKind === "Company").length }]} />
      {tab === "Flagged" && <p className="text-center text-sm text-muted-foreground">Feedback that matched a rule waits here. Everything else publishes on its own. <Link to="/admin/rules#feedback" className="underline underline-offset-2">Feedback rules</Link></p>}
      <ResultsLine shown={rows.length} total={inTab.length} noun="feedback" />
      <AdminTable label="Feedback" rows={rows} onOpen={(x) => setSel(x.id)} empty={`No feedback in ${tab}.`} columns={[
        { key: "w", label: "From → About", render: (x) => <span><b>{x.author}</b> → <b>{x.subject}</b><span className="block text-xs text-muted-foreground">{x.authorKind} · {x.relation}</span></span> },
        { key: "r", label: "Rating", render: (x) => <Stars n={x.rating} /> },
        { key: "t", label: "Text", render: (x) => <span className="line-clamp-2 text-muted-foreground">{x.text || <i>No comment</i>}</span> },
        { key: "f", label: "Flags", render: (x) => <span className="flex flex-wrap gap-1">{x.flags.map((g) => <Badge key={g} variant="status-waiting">{g}</Badge>)}{x.edited && <Badge variant="status-neutral">Edited by Matchline</Badge>}</span> },
        { key: "a", label: "Waiting", render: (x) => x.status === "Pending" || x.status === "Flagged" ? <Waiting at={x.at} /> : <span className="text-xs text-muted-foreground">{fmtDateTime(x.at)}</span> },
      ]} />

      <SidePanel open={!!f} onOpenChange={(o) => !o && setSel("")} width="max-w-xl" title={f && `${f.author} → ${f.subject}`} subtitle={f && <>{f.authorKind} feedback · {fmtDateTime(f.at)}</>}
        footer={canDecide && <>
          {f!.status !== "Published" && <Button onClick={() => setDialog("publish")}>{editing && draft !== f!.text ? "Publish with edits" : "Publish"}</Button>}
          {!editing && !adminApiMode() && <Button variant="secondary" onClick={() => setEditing(true)}>Edit before publishing</Button>}
          {f!.status !== "Hidden" && <Button variant="danger" onClick={() => setDialog("hide")}>{f!.status === "Published" ? "Hide" : "Reject"}</Button>}
        </>}>
        {f && <>
          <div className="flex flex-wrap items-center gap-2"><Stars n={f.rating} />{f.flags.map((g) => <Badge key={g} variant="status-waiting">{g}</Badge>)}{f.edited && <Badge variant="status-neutral">Edited by Matchline</Badge>}</div>
          <PanelSection title="Feedback">
            {editing ? <>
              <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={5} aria-label="Edit feedback" className="w-full rounded-md border border-signal bg-card p-3 text-sm outline-none ring-2 ring-signal/25" />
              <p className="mt-1 text-xs text-muted-foreground">The author is told what you removed and why. The published card shows "Edited by Matchline".</p>
            </> : <p className="rounded-md bg-muted p-3 text-sm">{f.text || <i>No comment</i>}</p>}
          </PanelSection>
          <PanelSection title="Based on"><p className="text-sm"><Link to={f.authorKind === "Company" ? `/admin/companies/${f.authorId}?tab=ratings` : `/admin/companies/${f.subjectId}?tab=ratings`} className="underline underline-offset-2">{f.relation.replace(/^Had an interview on/, "Interview on")}</Link>. Feedback is only allowed after an interview that took place.</p></PanelSection>
          <PanelSection title="Author history">
            <Facts items={[["Written", f.authorWritten], ["Rejected before", f.authorRejected]]} />
            <Link to={f.authorKind === "Student" ? `/admin/users?u=${f.authorId}` : `/admin/users?tab=companies&u=${f.authorId}`} className="mt-2 inline-block text-sm underline underline-offset-2">Open {f.author}</Link>
          </PanelSection>
          {f.decision && !canDecide && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>Decision:</b> {f.decision}</p>}
        </>}
      </SidePanel>

      {f && <>
        <DecisionDialog open={dialog === "publish"} onOpenChange={(o) => !o && setDialog(null)} title={editing && draft !== f.text ? "Publish with edits" : "Publish feedback"}
          options={[{ key: "p", label: editing && draft !== f.text ? "Publish with edits" : "Publish" }]}
          presets={editing && draft !== f.text ? ["Removed personal information (phone number).", "Removed a name of a staff member."] : ["Follows the feedback rules."]}
          onConfirm={(_, r) => { decideFeedback(f.id, "Published", r, editing ? draft : undefined); setSel(""); }} />
        <DecisionDialog open={dialog === "hide"} onOpenChange={(o) => !o && setDialog(null)} title="Reject feedback"
          options={[{ key: "h", label: "Reject", tone: "danger" }]} presets={["Abusive language.", "No comment to explain the rating.", "Not about the interview or training."]}
          onConfirm={(_, r) => { decideFeedback(f.id, "Hidden", r); setSel(""); }} />
      </>}
    </div>
  );
}
