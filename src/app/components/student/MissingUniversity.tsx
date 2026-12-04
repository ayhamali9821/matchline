import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { api, apiEnabled } from "../../api/client";
import { submitUniRequest } from "../../data/admin";

// Sign-up: "My university isn't listed". The student sends the name and their university email; the
// admin adds it, and the student gets an email to come back and sign up.
const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/25";
const FREE = /@(gmail|yahoo|hotmail|outlook|live|icloud|aol|proton(mail)?)\./i;

export function MissingUniversity() {
  const [open, setOpen] = useState(false), [sent, setSent] = useState(false), [busy, setBusy] = useState(false);
  const [name, setName] = useState(""), [email, setEmail] = useState("");
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && !FREE.test(email);
  const send = async () => {
    setBusy(true);
    try {
      if (apiEnabled) await api("/universities/requests", { method: "POST", body: { name: name.trim(), email: email.trim() } });
      else submitUniRequest(name, email);
      setSent(true);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't send. Try again."); }
    finally { setBusy(false); }
  };
  if (sent) return <p className="flex items-start gap-2 rounded-md bg-status-positive-bg p-3 text-sm text-status-positive"><CheckCircle2 className="mt-0.5 size-4 shrink-0" />Sent. We'll email {email.trim()} when {name.trim()} is added, usually within a day. You can also go back and sign up as another type.</p>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-sm underline underline-offset-2">My university isn't listed</button>;
  return (
    <div className="space-y-3 rounded-md border border-card-border p-4">
      <p className="text-sm font-medium">Ask us to add your university</p>
      <label className="block space-y-1 text-sm"><span>University name</span><input value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
      <label className="block space-y-1 text-sm"><span>Your university email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@university.edu.jo" className={input} />
        {email && !emailOk && <span className="block text-danger">Use your university email, not a personal one.</span>}</label>
      <div className="flex gap-2"><Button size="sm" loading={busy} disabled={name.trim().length < 3 || !emailOk} onClick={() => void send()}>Send request</Button><Button size="sm" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button></div>
    </div>
  );
}
