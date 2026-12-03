import React, { useState } from "react";
import { FileUp, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { OtpInput } from "../forms/OtpInput";
import { api } from "../../api/client";
import { useTaxonomy } from "../../data/taxonomy";

// API mode verification (automatic first): a code to the university email, or a document with the
// student number. Anything the rules can't settle goes to the Matchline team.
export function VerifyApi({ onVerified }: { onVerified: (until: string) => void }) {
  const t = useTaxonomy();
  const [email, setEmail] = useState(""), [sent, setSent] = useState(""), [code, setCode] = useState(""), [busy, setBusy] = useState(false);
  const [uni, setUni] = useState(""), [number, setNumber] = useState(""), [file, setFile] = useState<File | null>(null), [docMsg, setDocMsg] = useState("");
  const input = "h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal";
  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { toast.error((e as Error).message); } setBusy(false); };
  const send = () => run(async () => { const r = await api<{ university: string }>("/students/me/verification/email", { method: "POST", body: { email } }); setSent(r.university); });
  const confirm = () => run(async () => { const r = await api<{ verified: boolean; verifiedUntil: string }>("/students/me/verification/email/confirm", { method: "POST", body: { code } }); if (r.verified) onVerified(r.verifiedUntil); });
  const upload = () => run(async () => {
    if (!file) return;
    const { key, url } = await api<{ key: string; url: string }>("/students/me/verification/upload-url", { method: "POST", body: { contentType: file.type, size: file.size } });
    const put = await fetch(url, { method: "PUT", body: file, headers: { "content-type": file.type } });
    if (!put.ok) throw new Error("The upload failed. Try again.");
    const r = await api<{ verified: boolean; verifiedUntil: string; last: { status: string } }>("/students/me/verification/document", { method: "POST", body: { universityId: uni, studentNumber: number.trim(), documentKey: key } });
    if (r.verified) onVerified(r.verifiedUntil); else setDocMsg("Thanks. The Matchline team will check it and tell you soon.");
  });
  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-lg border border-card-border p-4">
        <p className="flex items-center gap-2 font-medium"><Mail className="size-4" />Fastest: your university email</p>
        {!sent ? <div className="flex flex-wrap gap-2"><input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="name@ju.edu.jo" aria-label="University email" className={`${input} min-w-0 flex-1`} /><Button loading={busy} disabled={!email.includes("@")} onClick={send}>Send code</Button></div>
          : <div className="space-y-3"><p className="text-sm text-muted-foreground">We sent a 6-digit code to {email} ({sent}).</p><OtpInput label="Code" value={code} onChange={setCode} /><div className="flex gap-2"><Button loading={busy} disabled={code.length < 6} onClick={confirm}>Verify</Button><Button variant="quiet" onClick={() => { setSent(""); setCode(""); }}>Use another email</Button></div></div>}
      </div>
      <div className="space-y-3 rounded-lg border border-card-border p-4">
        <p className="flex items-center gap-2 font-medium"><FileUp className="size-4" />Or: a document and your student number</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <select value={uni} onChange={(e) => setUni(e.target.value)} aria-label="University" className={input}><option value="">Your university</option>{t.universities.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Student number" aria-label="Student number" className={input} />
        </div>
        <input type="file" accept="application/pdf,image/png,image/jpeg" aria-label="Document" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm" />
        <Button variant="secondary" loading={busy} disabled={!uni || number.trim().length < 3 || !file} onClick={upload}>Upload and check</Button>
        {docMsg && <p className="text-sm text-status-waiting">{docMsg}</p>}
      </div>
    </div>
  );
}
