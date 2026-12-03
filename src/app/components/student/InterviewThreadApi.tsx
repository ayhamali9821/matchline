import React, { useEffect, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "../ui/button";
import { MESSAGE_MAX } from "../../data/hiring";
import { loadThread, sendQuestion, type ThreadMsg } from "../../api/studentData";
import { cn } from "../../utils/cn";

// API mode: the student's questions about one interview. Read-only once it is done or cancelled.
const fmt = (at: string) => new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function InterviewThreadApi({ interviewId }: { interviewId: string }) {
  const [msgs, setMsgs] = useState<ThreadMsg[]>([]), [status, setStatus] = useState("scheduled"), [text, setText] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    const load = () => loadThread(interviewId).then((t) => { if (live) { setMsgs(t.messages); setStatus(t.status); } }).catch(() => undefined);
    load(); const timer = window.setInterval(load, 30_000);
    return () => { live = false; window.clearInterval(timer); };
  }, [interviewId]);
  const send = async () => {
    if (!text.trim() || busy) return;
    setBusy(true); setError("");
    try { const m = await sendQuestion(interviewId, text.trim()); setMsgs((x) => [...x, m]); setText(""); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const closed = status !== "scheduled";
  return (
    <section aria-label="Question about this interview" className="rounded-md border border-card-border">
      <h3 className="flex items-center gap-2 border-b border-divider px-3 py-2 text-sm font-semibold"><MessageCircle className="size-4 text-signal" aria-hidden="true" />Question about this interview</h3>
      <ol className="max-h-64 space-y-2 overflow-y-auto p-3">
        {msgs.length === 0 && <li className="text-sm text-muted-foreground">Ask anything about this interview: the place, what to prepare, who you will meet.</li>}
        {msgs.map((m) => (
          <li key={m.id} className={cn("max-w-[85%] rounded-lg px-3 py-2 text-sm", m.fromRole === "student" ? "ml-auto bg-signal-tint" : "bg-muted")}>
            <p>{m.text}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{m.fromRole === "student" ? "You" : m.authorName} · {fmt(m.createdAt)}</p>
          </li>
        ))}
      </ol>
      {closed ? (
        <p className="border-t border-divider px-3 py-2 text-xs text-muted-foreground">This interview is {status === "done" ? "completed" : "cancelled"}. Questions are closed.</p>
      ) : (
        <div className="border-t border-divider p-3">
          <div className="flex items-end gap-2">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Your question</span>
              <textarea rows={2} maxLength={MESSAGE_MAX} value={text} onChange={(ev) => setText(ev.target.value)}
                onKeyDown={(ev) => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); void send(); } }}
                placeholder="e.g. Should I come to Building A or B?" className="w-full resize-none rounded-md border border-input bg-card px-3 py-2 text-sm" />
              <span className="text-[11px] text-muted-foreground">{text.length}/{MESSAGE_MAX}</span>
            </label>
            <Button size="sm" loading={busy} onClick={() => void send()} disabled={!text.trim()}><Send className="size-4" />Send</Button>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
        </div>
      )}
    </section>
  );
}
