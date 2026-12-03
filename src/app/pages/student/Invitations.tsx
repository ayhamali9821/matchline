import React, { useState } from "react";
import { api, apiEnabled } from "../../api/client";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { CalendarDays, Clock, Inbox } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { KpiCard, KpiRow } from "../../components/ui/KpiCard";
import { ToolbarBox } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { COMPANY_PROFILES } from "../../data/companyData";
import { MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";

type InviteStatus = "pending" | "accepted" | "declined";
interface Invitation {
  id: number | string; company: string; role: string; opportunityId: string; matchScore: number;
  invitedAt: string; expiresAt: string; status: InviteStatus; message: string;
}

const INITIAL: Invitation[] = [
  { id: 1, company: "Stellar Cloud", role: "Frontend Engineering Intern", opportunityId: "o1", matchScore: 94, invitedAt: "2026-05-16", expiresAt: "2026-05-23", status: "pending", message: "We were impressed by your React work and would love to interview you for this role." },
  { id: 2, company: "DataPulse", role: "Analytics Engineer Intern", opportunityId: "o5", matchScore: 88, invitedAt: "2026-05-15", expiresAt: "2026-05-19", status: "pending", message: "Your profile shows strong potential. We'd like to invite you to a short first interview." },
  { id: 3, company: "TechNova", role: "Mobile Development Intern", opportunityId: "o6", matchScore: 91, invitedAt: "2026-05-10", expiresAt: "2026-05-17", status: "accepted", message: "Your frontend skills are exactly what our mobile team is looking for." },
];

type ApiInvite = { id: string; company: string; role: string; opportunityId: string; matchScore: number | null; createdAt: string; expiresAt: string; status: string; message: string };
const fromApi = (x: ApiInvite): Invitation => ({ id: x.id, company: x.company, role: x.role, opportunityId: x.opportunityId, matchScore: x.matchScore ?? 0, invitedAt: x.createdAt.slice(0, 10), expiresAt: x.expiresAt.slice(0, 10), status: (x.status === "expired" ? "declined" : x.status) as InviteStatus, message: x.message });
const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
type ChipKey = InviteStatus;

export function StudentInvitations(_props: { hideHeader?: boolean }) {
  const navigate = useNavigate();
  const [items, setItems] = useState<Invitation[]>(apiEnabled ? [] : INITIAL);
  const load = () => api<ApiInvite[]>("/students/me/invitations").then((r) => setItems(r.map(fromApi))).catch(() => undefined);
  React.useEffect(() => { if (apiEnabled) void load(); }, []);
  const respond = async (i: Invitation, accept: boolean) => { try { await api(`/students/me/invitations/${i.id}/respond`, { method: "POST", body: { accept } }); await load(); return true; } catch (e) { toast.error((e as Error).message); return false; } };
  const [chips, setChips] = useState<ChipKey[]>([]);
  const [search, setSearch] = useState("");
  const [declining, setDeclining] = useState<Invitation | null>(null);

  const set = (id: number | string, status: InviteStatus) => setItems((p) => p.map((i) => (i.id === id ? { ...i, status } : i)));
  const accept = async (i: Invitation) => { if (apiEnabled) { if (await respond(i, true)) toast.success(`Accepted. You applied to ${i.role}.`); return; } set(i.id, "accepted"); toast.success(`Invitation from ${i.company} accepted. They will send the interview time.`); };
  const decline = async () => { if (!declining) return; if (apiEnabled) { if (await respond(declining, false)) toast(`Invitation from ${declining.company} declined`); setDeclining(null); return; } set(declining.id, "declined"); toast(`Invitation from ${declining.company} declined`); setDeclining(null); };

  const pending = items.filter((i) => i.status === "pending");
  const soonest = [...pending].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0];
  const q = search.trim().toLowerCase();
  const base = items.filter((i) => !q || `${i.company} ${i.role}`.toLowerCase().includes(q));
  const list = base.filter((i) => chips.length === 0 || chips.includes(i.status));
  const chipList = (["pending", "accepted", "declined"] as ChipKey[]).map((k) => ({ key: k, label: k[0].toUpperCase() + k.slice(1), count: base.filter((i) => i.status === k).length }));

  return (
    <div className="space-y-5">
      <KpiRow cols={3}>
        <KpiCard label="Waiting for your answer" value={pending.length} accent={pending.length > 0} hint={soonest ? `${soonest.company} expires ${fmt(soonest.expiresAt)}` : "Nothing to answer"} onClick={() => setChips(["pending"])} />
        <KpiCard label="Accepted" value={items.filter((i) => i.status === "accepted").length} hint="Interviews to schedule" onClick={() => setChips(["accepted"])} />
        <KpiCard label="Received" value={items.length} hint="From verified companies" onClick={() => setChips([])} className="col-span-2 lg:col-span-1" />
      </KpiRow>

      <ToolbarBox search={search} onSearch={setSearch} searchLabel="Search invitations" placeholder="Search by company or role" chips={chipList} active={chips} onToggle={(k) => setChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))} />

      {list.length === 0 ? (
        <div className="rounded-lg border border-card-border bg-card px-6 py-12 text-center shadow-soft">
          <Inbox className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold">No invitations here</h2>
          <p className="mt-1 text-sm text-muted-foreground">Companies invite students whose profile fits a role. Keeping your profile complete helps.</p>
          <Button variant="secondary" className="mt-4" onClick={() => navigate("/student/update-profile")}>Update profile</Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((i) => {
            const left = daysBetween(MOCK_TODAY, i.expiresAt);
            const logo = COMPANY_PROFILES.find((c) => c.name === i.company);
            return (
              <li key={i.id} className="rounded-lg border border-card-border bg-card p-4 shadow-soft sm:p-5">
                <div className="flex items-start gap-3">
                  <InitialsAvatar name={i.company} src={logo?.logo || undefined} kind="company" size="sm" className="size-10" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{i.role}</h3>
                      {i.status === "pending" && <Badge variant={left <= 2 ? "status-waiting" : "status-neutral"}><Clock />{left <= 0 ? "Expires today" : `${left} day${left === 1 ? "" : "s"} left`}</Badge>}
                      {i.status === "accepted" && <Badge variant="status-positive">Accepted</Badge>}
                      {i.status === "declined" && <Badge variant="status-neutral">Declined</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {logo ? <Link to={`/student/companies/${logo.id}`} className="hover:underline">{i.company}</Link> : i.company} · Invited {fmt(i.invitedAt)}
                    </p>
                  </div>
                  <MatchScore score={i.matchScore} variant="pill" />
                </div>
                <p className="mt-3 border-l-2 border-signal pl-3 text-sm">{i.message}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {i.status === "pending" ? (
                    <>
                      <Button onClick={() => accept(i)}><CalendarDays className="size-4" />Accept invitation</Button>
                      <Button variant="secondary" onClick={() => setDeclining(i)}>Decline</Button>
                    </>
                  ) : i.status === "declined" ? (
                    <Button variant="quiet" onClick={() => set(i.id, "pending")}>Undo decline</Button>
                  ) : null}
                  <Button variant="quiet" className="sm:ml-auto" onClick={() => navigate(`/student/opportunities?opportunity=${i.opportunityId}`)}>View role</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CenterDialog
        open={!!declining} onOpenChange={(o) => !o && setDeclining(null)}
        title={declining ? `Decline ${declining.company}'s invitation?` : "Decline?"}
        footer={<><Button variant="secondary" onClick={() => setDeclining(null)}>Cancel</Button><Button variant="danger" onClick={decline}>Decline</Button></>}
      >
        <p className="text-muted-foreground">The company will be told you are not available for this role. You can still apply to their other roles.</p>
      </CenterDialog>
    </div>
  );
}
