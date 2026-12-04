import React, { useEffect, useState } from "react";
import { Link } from "react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { Button } from "../ui/button";
import { LogoMark } from "../../layouts/shell/Logo";
import { cn } from "../../utils/cn";
import { RoleChooser, type ChooserMode } from "./RoleChooser";

// Landing navbar, option F1: full width to the corners. Logo far left, links exactly
// centred, "Log in" and "Start your profile" far right.
const LINKS = [
  { label: "How it works", id: "how-it-works" },
  { label: "For students", id: "for-students" },
  { label: "For companies", id: "for-companies" },
];

export function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  el.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
}

export function PublicNavbar({ logoHidden = false }: { logoHidden?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [chooser, setChooser] = useState<ChooserMode | null>(null);
  const choose = (m: ChooserMode) => { setOpen(false); setChooser(m); };
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 border-b bg-background transition-colors", scrolled ? "border-divider" : "border-transparent")}>
      <nav aria-label="Main" className="flex h-16 items-center justify-between gap-6 px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-10">
        <Link to="/" aria-label="Matchline home" className="flex w-fit items-center gap-2 text-foreground">
          <span id="nav-logo-mark" className={cn("inline-flex transition-opacity", logoHidden && "opacity-0")}><LogoMark size={28} /></span>
          <span className="text-xl font-bold tracking-tight">Matchline</span>
        </Link>
        <ul className="hidden items-center gap-8 text-sm md:flex">
          {LINKS.map((l) => (
            <li key={l.id}><button type="button" onClick={() => scrollToSection(l.id)} className="text-muted-foreground hover:text-foreground">{l.label}</button></li>
          ))}
        </ul>
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={() => choose("login")} className="hidden h-10 items-center rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-quiet-hover hover:text-foreground sm:inline-flex">Log in</button>
          <button type="button" onClick={() => choose("start")} className="hidden h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover sm:inline-flex">Start your profile</button>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <Button variant="quiet" size="sm" className="md:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[60] bg-overlay" />
              <Dialog.Content aria-describedby={undefined} className="fixed inset-x-3 top-3 z-[60] rounded-lg bg-card p-4 shadow-soft">
                <div className="flex items-center justify-between">
                  <Dialog.Title className="text-sm font-semibold">Menu</Dialog.Title>
                  <Dialog.Close asChild><Button variant="quiet" size="sm" aria-label="Close menu"><X className="size-5" /></Button></Dialog.Close>
                </div>
                <ul className="mt-2 divide-y divide-divider">
                  {LINKS.map((l) => (
                    <li key={l.id}><button type="button" className="h-12 w-full text-left" onClick={() => { setOpen(false); window.setTimeout(() => scrollToSection(l.id), 50); }}>{l.label}</button></li>
                  ))}
                </ul>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => choose("login")} className="inline-flex h-10 items-center justify-center rounded-md border border-secondary-border text-sm font-medium">Log in</button>
                  <button type="button" onClick={() => choose("start")} className="inline-flex h-10 items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground">Start your profile</button>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </nav>
      <RoleChooser mode={chooser} onModeChange={setChooser} onClose={() => setChooser(null)} />
    </header>
  );
}
