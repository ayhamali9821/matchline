import React, { useMemo, useState } from "react";
import { Copy, Download, Smartphone, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { OtpInput } from "./OtpInput";
import { cn } from "../../utils/cn";

// Two-step sign-in setup (plan V2 company 5a step 2, admin login): authenticator app with a QR
// code (SMS as fallback), a code check, then 10 backup codes the user must confirm they saved.
// In production the backend returns the QR image, the secret and the backup codes.

function DemoQr({ secret }: { secret: string }) {
  // A placeholder pattern; the real QR image comes from the backend.
  const cells = useMemo(() => Array.from({ length: 21 * 21 }, (_, i) => (secret.charCodeAt(i % secret.length) * (i + 7)) % 3 === 0), [secret]);
  const finder = (x: number, y: number) => [[0, 0], [14, 0], [0, 14]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  return (
    <svg viewBox="0 0 21 21" className="size-40 rounded-md border border-card-border bg-white p-2" role="img" aria-label="QR code for your authenticator app">
      {cells.map((on, i) => { const x = i % 21, y = Math.floor(i / 21);
        const f = finder(x, y); const fx = x % 14 < 7 ? x % 14 : x - 14, fy = y % 14 < 7 ? y % 14 : y - 14;
        const ring = f && (fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4));
        return (f ? ring : on) ? <rect key={i} x={x} y={y} width={1} height={1} fill="#111" /> : null; })}
    </svg>
  );
}

export function MfaSetup({ secret = "JBSWY3DPEHPK3PXP", phone, onDone }: { secret?: string; phone?: string; onDone: (method: "app" | "sms") => void }) {
  const [method, setMethod] = useState<"app" | "sms">("app");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const [saved, setSaved] = useState(false);
  const backup = useMemo(() => Array.from({ length: 10 }, (_, i) => `${(i * 7919 + 1234).toString(36).padStart(4, "0").slice(-4)}-${(i * 104729 + 5678).toString(36).padStart(4, "0").slice(-4)}`.toUpperCase()), []);
  const check = () => { if (code.length === 6) { setVerified(true); setError(""); } else setError("Enter the 6-digit code."); };

  if (verified) return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Save your backup codes</h2>
      <p className="text-sm text-muted-foreground">Use one of these if you lose your phone. Each works once. Keep them somewhere safe.</p>
      <ul className="grid grid-cols-2 gap-2 rounded-md bg-muted p-4 font-mono text-sm sm:grid-cols-5">{backup.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { navigator.clipboard?.writeText(backup.join("\n")); toast.success("Copied"); }} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input px-3 text-sm"><Copy className="size-4" />Copy</button>
        <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(backup.join("\n"))}`} download="matchline-backup-codes.txt" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input px-3 text-sm"><Download className="size-4" />Download</a>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="size-4 accent-[var(--signal)]" />I saved my backup codes</label>
      <button type="button" disabled={!saved} onClick={() => onDone(method)} className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">Finish setup</button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div role="radiogroup" aria-label="Method" className="grid gap-2 sm:grid-cols-2">
        {([["app", "Authenticator app", "Google or Microsoft Authenticator. Recommended.", Smartphone], ["sms", "Text message", phone ? `Codes sent to ${phone}.` : "Codes sent to your phone.", MessageSquare]] as const).map(([k, t, d, I]) => (
          <button key={k} type="button" role="radio" aria-checked={method === k} onClick={() => setMethod(k)}
            className={cn("flex items-start gap-3 rounded-md border p-3 text-left", method === k ? "border-signal bg-signal-tint" : "border-card-border hover:border-secondary-border-hover")}>
            <I className="mt-0.5 size-5" aria-hidden="true" /><span><span className="block font-medium">{t}</span><span className="text-sm text-muted-foreground">{d}</span></span>
          </button>
        ))}
      </div>
      {method === "app" ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <DemoQr secret={secret} />
          <div className="space-y-2 text-sm">
            <p>1. Open your authenticator app and scan the code.</p>
            <p>2. Can't scan? Enter this key: <code className="rounded bg-muted px-1.5 py-0.5 font-mono">{secret.match(/.{1,4}/g)?.join(" ")}</code></p>
            <p>3. Type the 6-digit code the app shows.</p>
          </div>
        </div>
      ) : <p className="text-sm text-muted-foreground">We sent a code to your phone. Text messages are less safe than an app; switch later in Settings.</p>}
      <OtpInput label="Code" value={code} onChange={setCode} error={error} onResend={method === "sms" ? () => toast("New code sent") : undefined} />
      <button type="button" onClick={check} className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Verify</button>
    </div>
  );
}
