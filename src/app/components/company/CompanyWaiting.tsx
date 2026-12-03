import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { AlertCircle, Clock, LogOut, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { LogoMark } from "../../layouts/shell/Logo";
import { api, apiEnabled } from "../../api/client";
import { logout } from "../../api/sync";
import { useAdmin } from "../../data/admin";

// Owner's rule (plan/UX_REVIEW_PLAN.md): until an admin verifies the company, it sees this one page
// only: no sidebar, no features. The backend enforces the same rule (403 company_unverified).

export type Verification = {
  status: "pending" | "more_info" | "verified" | "rejected" | "suspended";
  submittedAt: string; expectedBy: string;
  details: { name: string; city?: string | null; website?: string | null };
  lastDecision: { decision: string; reason: string; at: string } | null;
};
const REG_KEY = "matchline-company-registration";

/** The signed-in company's verification state, or null while loading / when verified in demo mode. */
export function useCompanyVerification(): Verification | null | "verified" {
  const admin = useAdmin();
  const [v, setV] = useState<Verification | null>(null);
  useEffect(() => { if (apiEnabled) api<Verification>("/company/verification").then(setV).catch(() => setV({ status: "verified" } as Verification)); }, []);
  if (apiEnabled) return v?.status === "verified" ? "verified" : v;
  // Demo mode: a company registered in this browser waits until the admin approves its registration.
  let name: string | null = null;
  try { name = localStorage.getItem(REG_KEY); } catch { /* storage blocked */ }
  const reg = name ? admin.companies.find((c) => c.name === name) : undefined;
  if (!reg || reg.status === "Approved") return "verified";
  const status = reg.status === "Needs info" ? "more_info" : reg.status === "Rejected" ? "rejected" : "pending";
  const expected = new Date(new Date(reg.submittedAt).getTime() + 48 * 3_600_000).toISOString();
  return { status, submittedAt: reg.submittedAt, expectedBy: expected, details: { name: reg.name, city: reg.city, website: reg.website }, lastDecision: reg.reason ? { decision: reg.status, reason: reg.reason, at: reg.submittedAt } : null };
}

const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function CompanyWaiting({ v }: { v: Verification }) {
  const navigate = useNavigate();
  const [answer, setAnswer] = useState(""), [sending, setSending] = useState(false);
  const signOut = async () => { await logout(); navigate("/"); };
  const send = async () => {
    setSending(true);
    try { if (apiEnabled) await api("/company/verification/answer", { method: "POST", body: { answer: answer.trim() } }); toast.success("Sent. The Matchline team will review it."); setAnswer(""); }
    catch (e) { toast.error((e as Error).message); }
    setSending(false);
  };
  const look = {
    pending: { Icon: Clock, title: "We're verifying your company", text: `The Matchline team will contact you within 48 hours at most, by ${fmt(v.expectedBy)}. We may call you to talk about your internships.`, tone: "text-signal bg-signal-tint" },
    more_info: { Icon: AlertCircle, title: "We need a little more information", text: "Answer the request below and we'll continue the review.", tone: "text-status-waiting bg-status-waiting-bg" },
    rejected: { Icon: XCircle, title: "We couldn't verify your company", text: "Read the reason below. You can register again once it's fixed.", tone: "text-danger bg-danger-tint" },
    suspended: { Icon: XCircle, title: "Your company account is suspended", text: "Contact the Matchline team to resolve it.", tone: "text-danger bg-danger-tint" },
    verified: { Icon: ShieldCheck, title: "Verified", text: "", tone: "" },
  }[v.status];
  const { Icon } = look;
  return (
    <main className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="flex items-center gap-2 text-lg font-bold"><LogoMark size={26} />Matchline</span>
        <Button variant="quiet" size="sm" onClick={signOut}><LogOut className="size-4" />Sign out</Button>
      </header>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <section className="w-full max-w-xl rounded-2xl border border-card-border bg-card p-8 text-center shadow-soft sm:p-12">
          <span className={`mx-auto grid size-20 place-items-center rounded-full ${look.tone}`}><Icon className="size-10" /></span>
          <h1 className="mt-6 text-3xl font-bold sm:text-4xl">{look.title}</h1>
          <p className="mx-auto mt-3 max-w-md text-lg text-muted-foreground">{look.text}</p>
          {v.lastDecision && v.status !== "pending" && <blockquote className="mt-6 rounded-lg bg-muted p-4 text-left text-sm"><span className="font-semibold">From the Matchline team: </span>{v.lastDecision.reason}</blockquote>}
          {v.status === "more_info" && <div className="mt-6 space-y-3 text-left">
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={4} aria-label="Your answer" placeholder="Your answer (at least 10 characters)" className="w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" />
            <Button className="w-full" disabled={answer.trim().length < 10 || sending} onClick={send}>Send answer</Button>
          </div>}
          {v.status === "rejected" && <Button className="mt-6" onClick={() => navigate("/register/company")}>Register again</Button>}
          <dl className="mt-8 grid gap-2 border-t border-divider pt-6 text-left text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Company</dt><dd className="font-medium">{v.details.name}</dd></div>
            <div><dt className="text-muted-foreground">Submitted</dt><dd className="font-medium">{fmt(v.submittedAt)}</dd></div>
            {v.details.city && <div><dt className="text-muted-foreground">City</dt><dd className="font-medium">{v.details.city}</dd></div>}
            {v.details.website && <div><dt className="text-muted-foreground">Website</dt><dd className="font-medium">{v.details.website}</dd></div>}
          </dl>
        </section>
      </div>
    </main>
  );
}
