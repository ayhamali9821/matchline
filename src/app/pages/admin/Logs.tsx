import React, { useState } from "react";
import { Link } from "react-router";
import { Download } from "lucide-react";
import { ToolbarBox, FilterSelect, ResultsLine } from "../../components/ui/PageToolbar";
import { Badge } from "../../components/ui/Badge";
import { AdminTable, fmtDateTime, toggleIn } from "../../components/admin/AdminKit";
import { useAdmin, type LogLine } from "../../data/admin";
import { downloadCsv } from "../../utils/csv";
import { MOCK_TODAY } from "../../data/opportunityDetails";
const shift = (n: number) => { const d = new Date(MOCK_TODAY + "T12:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// Audit logs (plan section 11): one line per action, read only. Lines are never edited or deleted.

type Kind = LogLine["kind"];
const KINDS: Kind[] = ["Admin actions", "System", "Sign-ins", "Warnings"];

export function AdminLogs() {
  const a = useAdmin();
  const [search, setSearch] = useState("");
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [who, setWho] = useState("any"), [page, setPage] = useState("any"), [range, setRange] = useState("any");
  const q = search.trim().toLowerCase();
  const since = range === "today" ? MOCK_TODAY : range === "7" ? shift(-7) : range === "30" ? shift(-30) : "";
  const rows = a.logs.filter((l) => (kinds.length === 0 || kinds.includes(l.kind)) && (who === "any" || l.actor === who) && (page === "any" || l.page === page) && (!since || l.at >= since)
    && (!q || [l.actor, l.action, l.target, l.reason ?? ""].some((x) => x.toLowerCase().includes(q))));
  const opts = (xs: string[]) => [["any", "Any"], ...[...new Set(xs)].sort().map((x) => [x, x])] as [string, string][];

  return (
    <div className="space-y-5">
      <ToolbarBox search={search} onSearch={setSearch} placeholder="Search actions, names or reasons"
        chips={KINDS.map((k) => ({ key: k, label: k, count: a.logs.filter((l) => l.kind === k).length }))} active={kinds} onToggle={(k) => setKinds(toggleIn(kinds, k))}
        filtersOpen={filtersOpen} onFiltersOpen={setFiltersOpen} filterCount={[who, page, range].filter((x) => x !== "any").length}
        panel={<>
          <FilterSelect label="Who" value={who} onChange={setWho} options={opts(a.logs.map((l) => l.actor))} />
          <FilterSelect label="Page" value={page} onChange={setPage} options={opts(a.logs.map((l) => l.page))} />
          <FilterSelect label="When" value={range} onChange={setRange} options={[["any", "Any time"], ["today", "Today"], ["7", "Last 7 days"], ["30", "Last 30 days"]]} />
        </>}>
        <button type="button" onClick={() => downloadCsv(`audit-log-${MOCK_TODAY}.csv`, ["When", "Who", "Type", "Action", "On", "Reason", "Page"], rows.map((l) => [l.at.replace("T", " "), l.actor, l.actorKind, l.action, l.target, l.reason, l.page]))}
          className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export CSV</button>
      </ToolbarBox>
      <ResultsLine shown={rows.length} total={a.logs.length} noun="lines" extra="read only" />
      <AdminTable label="Audit log" rows={rows} columns={[
        { key: "t", label: "When", className: "md:w-36", render: (l) => <span className="whitespace-nowrap text-muted-foreground">{fmtDateTime(l.at)}</span> },
        { key: "w", label: "Who", render: (l) => <span><span className="block font-medium">{l.actor}</span><span className="text-xs text-muted-foreground">{l.actorKind}</span></span> },
        { key: "a", label: "Action", render: (l) => <span><span className="block">{l.action}{l.target !== "—" && <> · <b>{l.target}</b></>}</span>{l.reason && <span className="block text-xs text-muted-foreground">Reason: {l.reason}</span>}</span> },
        { key: "k", label: "Type", render: (l) => <Badge variant={l.kind === "Warnings" ? "status-waiting" : "status-neutral"}>{l.kind}</Badge> },
        { key: "l", label: "", className: "md:text-right", render: (l) => l.link && <Link to={l.link} className="text-sm underline underline-offset-2">Open case</Link> },
      ]} />
    </div>
  );
}
