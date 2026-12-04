import React from "react";
import { toast } from "sonner";
import { Settings } from "../shared/Settings";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { fmtDateTime, useCan } from "../../components/admin/AdminKit";
import { useAdmin } from "../../data/admin";
import { SectorsSettings, UniversitiesSettings } from "../../components/admin/TaxonomySettings";

// Admin settings, two tabs: "Universities & sectors" (platform lists students and companies use)
// and "Admins & my account" (the admin team, then this admin's own account settings).

export function AdminUniversities() {
  return <div className="space-y-6"><UniversitiesSettings /><SectorsSettings /></div>;
}

export function AdminSettings() {
  const a = useAdmin();
  const { can } = useCan();
  return (
    <div className="space-y-6">
      <section id="admins" aria-labelledby="admins-title" className="scroll-mt-24 rounded-lg border border-card-border bg-card shadow-soft">
        <div className="border-b border-divider p-5"><h2 id="admins-title" className="font-semibold">Admins</h2><p className="text-sm text-muted-foreground">Every admin can do everything. Every decision is logged with its reason.</p></div>
        <ul className="divide-y divide-divider">
          {a.admins.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center gap-3 p-4">
              <InitialsAvatar name={x.name} size="sm" />
              <span className="min-w-0 flex-1"><span className="block font-medium">{x.name}</span><span className="text-xs text-muted-foreground">{x.email} · last sign-in {fmtDateTime(x.lastSignIn)}</span></span>
              <Badge variant="status-neutral">Admin</Badge>
            </li>
          ))}
        </ul>
      </section>

      <Settings userType="Admin" />
    </div>
  );
}
