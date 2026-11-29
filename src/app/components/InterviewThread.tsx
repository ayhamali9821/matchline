import React, { useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "./ui/button";
import { MESSAGE_MAX, addInterviewMessage, interviewStatus, type Entry } from "../data/hiring";
import { cn } from "../utils/cn";

// Short questions about one interview, shared by the student and the company.
// It is tied to the interview (not a general chat) and becomes read-only once the
// interview is completed or cancelled.
const fmt = (at: string) => new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function InterviewThread({ e, side, title, companyName, replyAs }: {
  e: Entry; side: "student" | "company"; title: string; companyName: string; replyAs?: string;
}) {
  const [text, setText] = useState("");
  const msgs = e.interview?.messages ?? [];
  const st = e.interview ? interviewStatus(e.interview) : "cancelled";
  const closed = st === "completed" || st === "cancelled";
  const send = () => { addInterviewMessage(e.id, side, text, side === "company" ? replyAs : undefined); setText(""); };
  return (
    <section aria-label={title} className="rounded-md border border-card-border">
      <h3 className="flex items-center gap-2 border-b border-divider px-3 py-2 text-sm font-semibold"><MessageCircle className="size-4 text-signal" aria-hidden="true" />{title}</h3>
      <ol className="max-h-64 space-y-2 overflow-y-auto p-3">
        {msgs.length === 0 && <li className="text-sm text-muted-foreground">{side === "student" ? "Ask anything about this interview: the place, what to prepare, who you will meet." : "No questions from the student yet."}</li>}
        {msgs.map((m, i) => {
          const mine = m.from === side;
          return (
            <li key={i} className={cn("max-w-[85%] rounded-lg px-3 py-2 text-sm", mine ? "ml-auto bg-signal-tint" : "bg-muted")}>
              <p>{m.text}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{m.from === "student" ? (side === "student" ? "You" : "Student") : m.by ?? companyName} · {fmt(m.at)}</p>
            </li>
          );
        })}
      </ol>
      {closed ? (
        <p className="border-t border-divider px-3 py-2 text-xs text-muted-foreground">This interview is {st}. Questions are closed.</p>
      ) : (
        <div className="flex items-end gap-2 border-t border-divider p-3">
          <label className="min-w-0 flex-1">
            <span className="sr-only">{side === "student" ? "Your question" : "Your reply"}</span>
            <textarea rows={2} maxLength={MESSAGE_MAX} value={text} onChange={(ev) => setText(ev.target.value)}
              onKeyDown={(ev) => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); send(); } }}
              placeholder={side === "student" ? "e.g. Should I come to Building A or B?" : "Write a short reply"}
              className="w-full resize-none rounded-md border border-input bg-card px-3 py-2 text-sm" />
            <span className="text-[11px] text-muted-foreground">{text.length}/{MESSAGE_MAX}</span>
          </label>
          <Button size="sm" onClick={send} disabled={!text.trim()}><Send className="size-4" />{side === "student" ? "Send" : "Reply"}</Button>
        </div>
      )}
    </section>
  );
}
