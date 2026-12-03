import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Copy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { OtpInput } from "../forms/OtpInput";
import { Button } from "../ui/button";
import { api } from "../../api/client";

// Second sign-in step against the API (companies and admins). "setup": scan a QR code with an
// authenticator app, confirm one code, keep the backup codes. "code": type the 6-digit code or a backup code.

export function MfaApiStep({ mode, onDone, onBack }: { mode: "setup" | "code"; onDone: () => void; onBack: () => void }) {
  const [code, setCode] = useState(""), [backup, setBackup] = useState(false), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null), [codes, setCodes] = useState<string[] | null>(null);
  useEffect(() => {
    if (mode !== "setup") return;
    api<{ secret: string; otpauthUrl: string }>("/auth/mfa/setup", { method: "POST" })
      .then(async (s) => setSetup({ secret: s.secret, qr: await QRCode.toDataURL(s.otpauthUrl, { margin: 1, width: 200 }) }))
      .catch((e) => setError((e as Error).message));
  }, [mode]);
  const submit = async () => {
    setBusy(true); setError("");
    try {
      if (mode === "setup") setCodes((await api<{ backupCodes: string[] }>("/auth/mfa/enable", { method: "POST", body: { code } })).backupCodes);
      else { await api("/auth/mfa/verify", { method: "POST", body: { code } }); onDone(); }
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  if (codes) return (
    <div className="space-y-5 text-center">
      <ShieldCheck className="mx-auto size-10 text-status-positive" />
      <h2 className="text-2xl font-bold">Two-step sign-in is on</h2>
      <p className="text-sm text-muted-foreground">Save these backup codes somewhere safe. Each one works once if you lose your phone. We won't show them again.</p>
      <ul className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-4 font-mono text-sm">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      <Button variant="secondary" className="w-full" onClick={() => { navigator.clipboard?.writeText(codes.join("\n")); toast.success("Copied"); }}><Copy className="size-4" />Copy the codes</Button>
      <Button className="w-full" onClick={onDone}>I saved them, continue</Button>
    </div>
  );
  return (
    <div className="space-y-5">
      <div className="text-center">
        <h2 className="text-2xl font-bold">{mode === "setup" ? "Protect your account" : "Enter your code"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{mode === "setup" ? "Scan this with an authenticator app (Google Authenticator, Microsoft Authenticator…), then type the 6-digit code it shows." : backup ? "Type one of your backup codes." : "Open your authenticator app and type the 6-digit code."}</p>
      </div>
      {mode === "setup" && setup && <div className="space-y-2 text-center"><img src={setup.qr} alt="QR code for your authenticator app" className="mx-auto size-48 rounded-lg bg-white p-2" /><p className="text-xs text-muted-foreground">Can't scan? Enter this key: <span className="select-all font-mono text-foreground">{setup.secret}</span></p></div>}
      {backup ? <input aria-label="Backup code" placeholder="XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 9))} className="h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-center font-mono text-sm" />
        : <OtpInput label="6-digit code" value={code} onChange={setCode} />}
      {error && <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">{error}</p>}
      <Button className="w-full" loading={busy} disabled={code.replace(/\W/g, "").length < (backup ? 8 : 6)} onClick={submit}>{mode === "setup" ? "Turn on and continue" : "Sign in"}</Button>
      <div className="flex justify-between text-sm"><button type="button" onClick={onBack} className="underline underline-offset-2">Back</button>{mode === "code" && <button type="button" onClick={() => { setBackup(!backup); setCode(""); }} className="underline underline-offset-2">{backup ? "Use my app" : "Use a backup code"}</button>}</div>
    </div>
  );
}
