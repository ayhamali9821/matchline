import { useEffect, useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { SidePanel } from "../../components/ui/SidePanel";
import { AdminTable, DecisionDialog, ModeratorNote, PanelSection, Waiting, fmtDateTime, useCan, useParam } from "../../components/admin/AdminKit";
import { addUniversityFromRequest, declineUniRequest, useAdmin } from "../../data/admin";
import { useTaxonomy } from "../../data/taxonomy";

// Requests → Universities: "My university isn't listed" from sign-up. Add = the university and its
// email domain go live, every waiting request for that domain closes, and the students are emailed.
const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm";

export function UniversityRequests({ showAll }: { showAll: boolean }) {
  const a = useAdmin(), t = useTaxonomy();
  const { can } = useCan();
  const [sel, setSel] = useParam("r");
  const [decline, setDecline] = useState(false);
  const all = a.uniRequests ?? [];
  const rows = all.filter((r) => showAll || r.status === "Pending").sort((x, y) => x.at.localeCompare(y.at));
  const r = all.find((x) => x.id === sel);
  const [form, setForm] = useState({ name: "", nameAr: "", domain: "" });
  useEffect(() => { if (r) setForm({ name: r.name, nameAr: "", domain: r.domain }); }, [r?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const sameDomain = r ? all.filter((x) => x.status === "Pending" && x.domain === r.domain).length : 0;
  const clash = t.universities.find((u) => u.name.toLowerCase() === form.name.trim().toLowerCase() || u.emailDomains?.includes(form.domain.trim().toLowerCase()));
  const domainOk = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(form.domain.trim().toLowerCase());

  return <>
    <AdminTable label="University requests" rows={rows} onOpen={(x) => setSel(x.id)} empty="No university requests waiting." columns={[
      { key: "n", label: "University", render: (x) => <span><span className="block font-semibold">{x.name}</span><span className="text-xs text-muted-foreground">@{x.domain}</span></span> },
      { key: "e", label: "Asked by", render: (x) => <span className="text-muted-foreground">{x.email}{all.filter((y) => y.status === "Pending" && y.domain === x.domain).length > 1 && <Badge variant="status-progress" className="ml-2">{all.filter((y) => y.status === "Pending" && y.domain === x.domain).length} students</Badge>}</span> },
      { key: "w", label: "Waiting", render: (x) => x.status === "Pending" ? <Waiting at={x.at} /> : <Badge variant={x.status === "Added" ? "status-positive" : "status-neutral"}>{x.status}</Badge> },
    ]} />
    <SidePanel open={!!r} onOpenChange={(o) => !o && setSel("")} width="max-w-xl" title={r?.name} subtitle={r && <>Asked {fmtDateTime(r.at)} by {r.email}</>}
      footer={r?.status === "Pending" && (can("requests") ? <div className="flex flex-wrap gap-2">
        <Button disabled={!form.name.trim() || !domainOk || !!clash} onClick={() => { addUniversityFromRequest(r.id, form); setSel(""); }}>Add university</Button>
        <Button variant="secondary" onClick={() => setDecline(true)}>Decline</Button></div> : <ModeratorNote />)}>
      {r && <>
        <p className="text-sm text-muted-foreground">A student couldn't find their university at sign-up. Check the name and the email domain, then add it. {sameDomain > 1 ? `${sameDomain} students asked for this domain; all of them` : "The student"} will get an email to sign up.</p>
        <PanelSection title="University">
          <div className="space-y-3">
            <label className="block text-sm"><span className="mb-1 block font-medium">Name (English)</span><input value={form.name} disabled={r.status !== "Pending"} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} /></label>
            <label className="block text-sm"><span className="mb-1 block font-medium">Name (Arabic) <span className="font-normal text-muted-foreground">(optional)</span></span><input dir="rtl" value={form.nameAr} disabled={r.status !== "Pending"} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} className={input} /></label>
            <label className="block text-sm"><span className="mb-1 block font-medium">Student email domain</span><input value={form.domain} disabled={r.status !== "Pending"} onChange={(e) => setForm({ ...form, domain: e.target.value })} className={input} />
              <span className="mt-1 block text-xs text-muted-foreground">Students sign up with an email ending in @{form.domain || "…"}. You can add more domains later on the university's page.</span></label>
            {!domainOk && form.domain && <p className="text-sm text-danger">That domain doesn't look right.</p>}
            {clash && <p className="text-sm text-danger">{clash.name} is already listed with this name or domain. Decline and tell the student to pick it.</p>}
          </div>
        </PanelSection>
        {r.decision && <p className="rounded-md bg-muted px-3 py-2 text-sm"><b>{r.status}:</b> {r.decision}</p>}
      </>}
    </SidePanel>
    {r && <DecisionDialog open={decline} onOpenChange={setDecline} title={`Decline ${r.name}?`}
      options={[{ key: "d", label: "Decline", tone: "danger", hint: "The student is emailed the reason and can sign up as another type." }]}
      presets={["This isn't a university.", "This university is already listed under another name.", "We couldn't confirm this email domain belongs to the university."]}
      onConfirm={(_, reason) => { declineUniRequest(r.id, reason); setSel(""); }} />}
  </>;
}
