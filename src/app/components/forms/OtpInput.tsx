import React, { useEffect, useState } from "react";
import { OTPInput } from "input-otp";
import { cn } from "../../utils/cn";

// 6-digit code (email, phone, MFA). Resend waits 60 seconds and is capped per hour by the backend.
export function OtpInput({ value, onChange, onResend, label, error, resendAfter = 60 }: {
  value: string; onChange: (v: string) => void; onResend?: () => void; label: string; error?: string; resendAfter?: number;
}) {
  const [left, setLeft] = useState(resendAfter);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium" id="otp-label">{label}</p>
      <OTPInput maxLength={6} value={value} onChange={(v) => onChange(v.replace(/\D/g, ""))} inputMode="numeric" aria-labelledby="otp-label" aria-invalid={!!error}
        containerClassName="flex gap-2"
        render={({ slots }) => <>{slots.map((s, i) => (
          <div key={i} className={cn("grid h-12 w-11 place-items-center rounded-md border bg-card text-lg font-semibold tabular-nums", s.isActive ? "border-signal ring-2 ring-signal/25" : error ? "border-danger" : "border-input")}>
            {s.char ?? (s.hasFakeCaret ? <span className="h-5 w-px animate-pulse bg-foreground" /> : null)}
          </div>
        ))}</>} />
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      {onResend && (left > 0
        ? <p className="text-sm text-muted-foreground">Send a new code in {left}s</p>
        : <button type="button" onClick={() => { onResend(); setLeft(resendAfter); }} className="text-sm underline underline-offset-2">Send a new code</button>)}
    </div>
  );
}
