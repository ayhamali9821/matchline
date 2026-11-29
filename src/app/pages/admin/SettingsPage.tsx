import React, { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Settings } from "../shared/Settings";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { fmtDateTime, useCan } from "../../components/admin/AdminKit";
import { setAdminRole, setDomains, setRole, useAdmin, type AdminRole } from "../../data/admin";

// Admin settings: the same Settings page as Student and Company, plus Super admin sections
// (plan section 13): admins and roles, and the university email domains used by student sign-up.

export function AdminSettings() {
  const a = useAdmin();
  const { can } = useCan();
  const [domain, setDomain] = useState("");
  const addDomain = () => {
    const d = domain.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) { toast.error("Enter a domain like ju.edu.jo"); return; }
    if (a.domains.includes(d)) { toast("Already in the list"); return; }
    setDomains([...a.domains, d], `Added domain ${d}`); setDomain("");
  };
  return (
    <div className="space-y-6">
      <section aria-labelledby="view-as" className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
        <h2 id="view-as" className="font-semibold">Signed in as</h2>
        <p className="mb-3 text-sm text-muted-foreground">Demo only: switch role to see what a Moderator can do. Moderators work on Feedback, Credibility and Reports; other actions are hidden.</p>
        <div role="group" aria-label="Role" className="inline-flex rounded-md border border-input p-0.5">
          {(["Super admin", "Moderator"] as AdminRole[]).map((r) => (
            <button key={r} type="button" aria-pressed={a.role === r} onClick={() => setRole(r)} className={a.role === r ? "h-8 rounded-sm bg-primary px-3 text-sm font-medium text-primary-foreground" : "h-8 rounded-sm px-3 text-sm text-muted-foreground hover:bg-quiet-hover"}>{r}</button>
          ))}
        </div>
      </section>

      <section id="admins" aria-labelledby="admins-title" className="scroll-mt-24 rounded-lg border border-card-border bg-card shadow-soft">
        <div className="border-b border-divider p-5"><h2 id="admins-title" className="font-semibold">Admins and roles</h2><p className="text-sm text-muted-foreground">Super admin: everything. Moderator: Feedback, Credibility and Reports only.</p></div>
        <ul className="divide-y divide-divider">
          {a.admins.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center gap-3 p-4">
              <InitialsAvatar name={x.name} size="sm" />
              <span className="min-w-0 flex-1"><span className="block font-medium">{x.name}</span><span className="text-xs text-muted-foreground">{x.email} · last sign-in {fmtDateTime(x.lastSignIn)}</span></span>
              {can("settings") ? (
                <select value={x.role} onChange={(e) => { setAdminRole(x.id, e.target.value as AdminRole); toast.success("Role changed"); }} aria-label={`Role of ${x.name}`} className="h-9 rounded-md border border-input bg-card px-2 text-sm">
                  <option>Super admin</option><option>Moderator</option>
                </select>
              ) : <Badge variant="status-neutral">{x.role}</Badge>}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="domains-title" className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
        <h2 id="domains-title" className="font-semibold">University email domains</h2>
        <p className="mb-3 text-sm text-muted-foreground">Students can sign up only with an email from one of these. The backend sends a code to check it.</p>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {a.domains.map((d) => (
            <span key={d} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm">@{d}
              {can("settings") && <button type="button" aria-label={`Remove ${d}`} onClick={() => setDomains(a.domains.filter((x) => x !== d), `Removed domain ${d}`)}><X className="size-3.5" /></button>}
            </span>
          ))}
        </div>
        {can("settings") && (
          <div className="flex max-w-md gap-2">
            <input value={domain} onChange={(e) => setDomain(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addDomain()} placeholder="e.g. gju.edu.jo" aria-label="New domain" className="h-10 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal" />
            <Button variant="secondary" onClick={addDomain}>Add</Button>
          </div>
        )}
      </section>

      <Settings userType="Admin" />
    </div>
  );
}
