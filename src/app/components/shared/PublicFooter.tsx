import React from "react";
import { Link } from "react-router";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeContext";
import { LogoMark } from "../../layouts/shell/Logo";
import { scrollToSection } from "./PublicNavbar";

// Landing footer, option F1: link columns edge to edge, a giant wordmark across the full
// width, then "© 2026 Matchline" left and the theme switch right.
export function PublicFooter() {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const product = [["How it works", "how-it-works"], ["For students", "for-students"], ["For companies", "for-companies"], ["Explainable matching", "features"]];
  const start = [["Start your profile", "/student/assessment"], ["Register a company", "/register/company"], ["Log in", "/login"]];
  return (
    <footer className="border-t border-divider bg-background px-6 pt-16 lg:px-10">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <Link to="/" className="flex w-fit items-center gap-2"><LogoMark size={28} /><span className="text-xl font-bold tracking-tight">Matchline</span></Link>
          <p className="max-w-[36ch] text-sm text-muted-foreground">Internships matched on skills, with the reason behind every score.</p>
        </div>
        <div>
          <h2 className="mb-3 font-sans text-sm font-semibold">Product</h2>
          <ul className="space-y-2 text-sm">{product.map(([l, id]) => <li key={id}><button type="button" onClick={() => scrollToSection(id)} className="text-muted-foreground hover:text-foreground">{l}</button></li>)}</ul>
        </div>
        <div>
          <h2 className="mb-3 font-sans text-sm font-semibold">Get started</h2>
          <ul className="space-y-2 text-sm">{start.map(([l, to]) => <li key={to}><Link to={to} className="text-muted-foreground hover:text-foreground">{l}</Link></li>)}</ul>
        </div>
      </div>
      <p aria-hidden="true" className="mt-16 select-none text-center text-[17vw] font-bold leading-none tracking-tighter text-foreground">Matchline</p>
      <div className="mt-6 flex items-center justify-between border-t border-divider py-6 text-sm text-muted-foreground">
        <span className="flex flex-wrap gap-x-4 gap-y-1"><span>© 2026 Matchline</span><Link to="/terms" className="hover:text-foreground">Terms</Link><Link to="/privacy" className="hover:text-foreground">Privacy</Link></span>
        <button type="button" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className="inline-flex items-center gap-2 rounded-md px-2 py-1 hover:bg-quiet-hover hover:text-foreground">
          {dark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}{dark ? "Light mode" : "Dark mode"}
        </button>
      </div>
    </footer>
  );
}
