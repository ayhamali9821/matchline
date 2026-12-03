import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Coffee, Languages, Pause } from "lucide-react";
import { LogoMark } from "../../layouts/shell/Logo";
import { Button } from "../../components/ui/button";
import { api, ApiError } from "../../api/client";
import { hydrateStudent } from "../../api/sync";
import { cn } from "../../utils/cn";

// The real scenario assessment (API mode). The backend picks each question and keeps the keys;
// this page shows the current question, sends the chosen option and follows the state it returns.
// One attempt; pause any time and continue from the same question; a break is offered every few.

type Lang = "en" | "ar";
type Question = { itemId: string; revision: number; phase: string; optional: boolean; number: number; requiredTotal: number; context: "U" | "I" | "P";
  promptEn: string; promptAr: string; options: { id: string; textEn: string; textAr: string }[] };
type State =
  | { status: "not_started" }
  | { status: "in_progress" | "extended" | "completed" | "expired"; language: Lang; deadlineAt: string; answered: number; requiredTotal: number; question: Question | null; offerBreak?: boolean };
type Result = { skills: { skill: string; nameAr: string; percent: number; level: string }[] };

const CONTEXT = { U: ["University", "الجامعة"], I: ["Internship", "التدريب"], P: ["Project", "مشروع"] } as const;
const T = {
  en: { first: "What would you do first?", confirm: "Confirm answer", locked: "Answers can't be changed after you confirm.", of: (n: number, t: number) => `Situation ${n} of ${t}`, optional: "Optional extra situation", pause: "Pause and continue later" },
  ar: { first: "ماذا تفعل أولًا؟", confirm: "تأكيد الإجابة", locked: "لا يمكن تغيير الإجابة بعد التأكيد.", of: (n: number, t: number) => `الموقف ${n} من ${t}`, optional: "موقف إضافي اختياري", pause: "توقّف وأكمل لاحقًا" },
};

export function LiveScenarios() {
  const navigate = useNavigate();
  const [s, setS] = useState<State | null>(null);
  const [error, setError] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [breakDone, setBreakDone] = useState(-1);
  const [result, setResult] = useState<Result | null>(null);
  const shownAt = useRef(Date.now());

  const fail = (e: unknown) => {
    if (e instanceof ApiError && e.status === 401) { navigate("/student/login"); return; }
    setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
  };
  useEffect(() => { api<State>("/assessment").then(setS).catch(fail); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s?.status === "completed" && !result) api<Result>("/assessment/result").then(setResult).catch(fail); }, [s?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = s && "question" in s ? s.question : null;
  useEffect(() => { shownAt.current = Date.now(); setPick(null); }, [q?.itemId, q?.revision]);

  const start = async (language: Lang) => { setBusy(true); try { setS(await api<State>("/assessment/start", { method: "POST", body: { language } })); } catch (e) { fail(e); } finally { setBusy(false); } };
  const switchLang = async (language: Lang) => { try { setS(await api<State>("/assessment/language", { method: "PATCH", body: { language } })); } catch (e) { fail(e); } };
  const submit = async () => {
    if (!q || !pick || !s || s.status === "not_started") return;
    setBusy(true);
    try { setS(await api<State>("/assessment/answer", { method: "POST", body: { itemId: q.itemId, optionId: pick, revision: q.revision, language: s.language, msOnItem: Date.now() - shownAt.current } })); }
    catch (e) { if (e instanceof ApiError && e.status === 409) setS(await api<State>("/assessment")); else fail(e); }
    finally { setBusy(false); }
  };
  const finish = async () => { setBusy(true); try { await hydrateStudent(); navigate("/student/profile-generated"); } catch (e) { fail(e); } finally { setBusy(false); } };

  const lang: Lang = s && s.status !== "not_started" ? s.language : "en";
  const t = T[lang];
  const card = "space-y-5 rounded-lg border border-card-border bg-card p-6 shadow-soft";

  let body: React.ReactNode;
  if (error) body = <section className={card}><h1 className="text-xl font-semibold">We couldn't load the assessment</h1><p className="text-muted-foreground">{error}</p><Button onClick={() => window.location.reload()}>Try again</Button></section>;
  else if (!s) body = <p className="text-center text-muted-foreground">Loading…</p>;
  else if (s.status === "not_started") body = (
    <section className={card}>
      <h1 className="text-2xl font-semibold">The scenario assessment</h1>
      <ul className="space-y-2 text-sm">
        <li>• 60 short work situations, then a few optional ones. Most people need around 25 minutes.</li>
        <li>• Pause any time and continue later from the same question. You have 14 days to finish.</li>
        <li>• <b>You can take it once.</b> Pick what you would really do first, not what sounds best.</li>
      </ul>
      <p className="text-sm font-medium">Choose the language. You can switch at any time.</p>
      <div className="flex flex-wrap gap-2"><Button loading={busy} onClick={() => void start("en")}>Start in English</Button><Button variant="secondary" loading={busy} onClick={() => void start("ar")}>ابدأ بالعربية</Button></div>
    </section>);
  else if (s.status === "expired") body = <section className={card}><h1 className="text-xl font-semibold">The 14 days have passed</h1><p className="text-muted-foreground">Your answers are saved. Contact the Matchline team and they can give you more time.</p></section>;
  else if (s.status === "completed") body = (
    <section className={cn(card, "text-center")}>
      <h1 className="text-2xl font-semibold">Assessment complete</h1>
      <p className="text-muted-foreground">Your 15 soft skill results are ready. Generate your profile to start matching with companies.</p>
      {result && <ul dir={lang === "ar" ? "rtl" : "ltr"} className="grid gap-2 text-start text-sm sm:grid-cols-2">{result.skills.map((k) => <li key={k.skill} className="flex justify-between rounded-md bg-muted px-3 py-2"><span>{lang === "ar" ? k.nameAr : k.skill}</span><span className="font-medium">{k.percent}%</span></li>)}</ul>}
      <Button size="lg" loading={busy} onClick={() => void finish()}>Generate my profile</Button>
    </section>);
  else if (s.offerBreak && breakDone !== s.answered) body = (
    <section className={cn(card, "text-center")}>
      <Coffee className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
      <h1 className="text-xl font-semibold">Good time for a short break</h1>
      <p className="text-muted-foreground">Your answers are saved. Continue now or come back later; you'll start from situation {s.answered + 1}.</p>
      <div className="flex justify-center gap-2"><Button variant="secondary" onClick={() => navigate("/student/dashboard")}>Continue later</Button><Button onClick={() => setBreakDone(s.answered)}>Continue now</Button></div>
    </section>);
  else if (q) {
    const ar = lang === "ar";
    body = (
      <section className={card} dir={ar ? "rtl" : "ltr"} lang={lang}>
        <span className="inline-block rounded-sm bg-muted px-2 py-0.5 text-xs font-medium">{CONTEXT[q.context][ar ? 1 : 0]}</span>
        <h1 className="text-lg font-semibold leading-relaxed">{ar ? q.promptAr : q.promptEn}</h1>
        <p className="text-sm text-muted-foreground">{t.first}</p>
        <div role="radiogroup" aria-label={t.first} className="space-y-2">
          {q.options.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={pick === o.id} onClick={() => setPick(o.id)}
              className={cn("w-full rounded-md border p-4 text-start text-sm leading-relaxed", pick === o.id ? "border-signal bg-signal-tint" : "border-card-border hover:border-secondary-border-hover")}>{ar ? o.textAr : o.textEn}</button>
          ))}
        </div>
        <div className="flex justify-end"><Button disabled={!pick} loading={busy} onClick={() => void submit()}>{t.confirm}</Button></div>
        <p className="text-xs text-muted-foreground">{t.locked}</p>
      </section>);
  }

  const inProgress = s && (s.status === "in_progress" || s.status === "extended") && q;
  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-semibold"><LogoMark size={24} />Matchline</span>
          {inProgress && <div className="flex items-center gap-3">
            <button type="button" onClick={() => void switchLang(lang === "ar" ? "en" : "ar")} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><Languages className="size-4" />{lang === "ar" ? "English" : "العربية"}</button>
            <Link to="/student/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><Pause className="size-4" />{t.pause}</Link>
          </div>}
        </div>
        {inProgress && q && <div dir={lang === "ar" ? "rtl" : "ltr"}>
          <div className="text-sm text-muted-foreground">{q.optional ? t.optional : t.of(Math.min(q.number, q.requiredTotal), q.requiredTotal)}</div>
          <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-signal transition-all" style={{ width: `${Math.min(100, (s!.answered / q.requiredTotal) * 100)}%` }} /></div>
        </div>}
        {body}
      </div>
    </div>
  );
}
