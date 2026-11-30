import React from "react";
import { useNavigate } from "react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Building2, GraduationCap, X } from "lucide-react";
import { SkylineScene } from "../auth/SkylineScene";
import { LogoMark } from "../../layouts/shell/Logo";

// Landing "Log in" / "Start your profile": choose Student or Company first, over the
// cinematic login scene. Content is centred (owner's decision).
export type ChooserMode = "login" | "start";
const TO = {
  login: { student: "/student/login", company: "/company/login" },
  start: { student: "/student/assessment", company: "/register/company" },
};
const COPY = {
  login: { title: "Welcome back", sub: "Sign in as", student: "Your profile, matches and interviews", company: "Your roles, candidates and pipeline", switchText: "New here?", switchCta: "Start your profile" },
  start: { title: "Let's get you started", sub: "Create a profile as", student: "Build a skills profile in about 30 minutes", company: "Register and get verified in 2 days", switchText: "Already have an account?", switchCta: "Log in" },
};

export function RoleChooser({ mode, onModeChange, onClose }: { mode: ChooserMode | null; onModeChange: (m: ChooserMode) => void; onClose: () => void }) {
  const navigate = useNavigate();
  const m = mode ?? "login";
  const c = COPY[m];
  const go = (who: "student" | "company") => { onClose(); navigate(TO[m][who]); };
  return (
    <Dialog.Root open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-[70] max-h-[calc(100svh-2rem)] w-[min(56rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-white/10 shadow-2xl outline-none">
          <div className="dark relative min-h-[34rem] bg-[#0b0d10] text-white">
            <div aria-hidden="true" className="absolute inset-0 overflow-hidden [&>svg]:!h-[95%]"><SkylineScene role="student" /></div>
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#0b0d10_35%,rgba(11,13,16,0.75)_65%,rgba(11,13,16,0.35))]" />
            <Dialog.Close className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Close"><X className="size-4" /></Dialog.Close>
            <div className="relative mx-auto flex min-h-[34rem] max-w-md flex-col items-center justify-center gap-6 px-5 py-10 text-center sm:px-10">
              <span className="flex items-center gap-2 font-semibold"><LogoMark size={22} />Matchline</span>
              <div><Dialog.Title className="text-3xl font-bold">{c.title}</Dialog.Title><p className="mt-2 text-white/70">{c.sub}</p></div>
              <div className="grid w-full gap-3">
                {([["student", GraduationCap, "Student", c.student], ["company", Building2, "Company", c.company]] as const).map(([who, Icon, t, d]) => (
                  <button key={who} type="button" onClick={() => go(who)}
                    className="group flex items-center gap-4 rounded-xl border border-white/15 bg-white/5 p-4 text-left transition hover:border-[#A9C8E0] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9C8E0]">
                    <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#A9C8E0]/15 text-[#A9C8E0]"><Icon className="size-6" /></span>
                    <span className="flex-1"><span className="block text-lg font-semibold">{t}</span><span className="text-sm text-white/65">{d}</span></span>
                    <ArrowRight className="size-5 text-white/60 transition group-hover:translate-x-1" />
                  </button>
                ))}
              </div>
              <p className="text-sm text-white/55">{c.switchText} <button type="button" onClick={() => onModeChange(m === "login" ? "start" : "login")} className="font-medium text-white underline underline-offset-4">{c.switchCta}</button></p>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
