import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import { cn } from "../../utils/cn";
import { MOCK_OPPORTUNITIES, MOCK_STUDENTS } from "../../data/mockData";
import { COMPANY_PROFILES } from "../../data/companyData";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { getAdmin } from "../../data/admin";
import { apiEnabled } from "../../api/client";
import { companyRoles } from "../../api/companyData";

type UserType = "Student" | "Company" | "Admin";
interface Result { kind: string; title: string; sub: string; href: string; terms?: string }

// Search (C3): the current portal's mock data, results listed under the field as links.
function sources(userType: UserType): Result[] {
  if (apiEnabled) return liveSources(userType);
  const opps = MOCK_OPPORTUNITIES.map((o) => ({ kind: "Opportunity", title: o.title, sub: o.companyName, href: userType === "Company" ? "/company/opportunities" : "/student/opportunities" }));
  const companies = COMPANY_PROFILES.map((c) => ({ kind: "Company", title: c.name, sub: c.industry, href: userType === "Admin" ? "/admin/verification" : `/student/companies/${c.id}` }));
  const students = MOCK_STUDENTS.map((st) => ({
    kind: userType === "Company" ? "Candidate" : "Student",
    title: st.name,
    sub: `${st.major} · ${st.university}`,
    href: userType === "Company" ? `/company/candidates/${st.id}` : "/admin/users",
    terms: st.skills.technical.map((k) => k.name).join(" "),
  }));
  if (userType === "Student") return [...opps, ...companies];
  if (userType === "Company") return [...students, ...opps.filter((o) => o.sub === "Stellar Cloud")];
  return [...students, ...companies];
}

// API mode: the data the stores loaded from the backend, never the demo lists.
function liveSources(userType: UserType): Result[] {
  if (userType === "Student") return [
    ...OPPORTUNITIES.map((o) => ({ kind: "Opportunity", title: o.title, sub: o.companyName, href: `/student/opportunities?opportunity=${o.id}` })),
    ...COMPANY_PROFILES.map((c) => ({ kind: "Company", title: c.name, sub: c.industry, href: `/student/companies/${c.id}` })),
  ];
  if (userType === "Company") return OPPORTUNITIES.filter((o) => companyRoles.some((r) => r.id === o.id)).map((o) => ({ kind: "Opportunity", title: o.title, sub: o.status ?? "", href: "/company/opportunities" }));
  const a = getAdmin();
  return [
    ...a.students.map((st) => ({ kind: "Student", title: st.name, sub: st.university ?? "", href: `/admin/students?u=${st.id}` })),
    ...a.companyUsers.map((c) => ({ kind: "Company", title: c.name, sub: c.industry, href: `/admin/companies/${c.id}` })),
  ];
}

export function HeaderSearch({ userType }: { userType: UserType }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const [hover, setHover] = useState(false);
  const reduce = useReducedMotion();
  const navigate = useNavigate();
  const boxRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const all = useMemo(() => sources(userType), [userType]);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return all.filter((r) => `${r.title} ${r.sub} ${r.terms ?? ""}`.toLowerCase().includes(t)).slice(0, 6);
  }, [q, all]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const go = (r: Result) => { setOpen(false); setQ(""); navigate(r.href); };
  const wide = focused || hover || q.length > 0;

  return (
    <div ref={boxRef} className="relative" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <motion.label
        layout={!reduce}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className={cn("flex h-9 items-center gap-2 rounded-full border border-input bg-card px-3 text-sm", wide ? "w-64" : "w-44")}
      >
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={q}
          placeholder="Search"
          aria-label={`Search ${userType === "Student" ? "opportunities and companies" : userType === "Company" ? "candidates and opportunities" : "users and companies"}`}
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          onFocus={() => { setFocused(true); setOpen(true); }}
          onBlur={() => setFocused(false)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter" && results[active]) go(results[active]);
            if (e.key === "Escape") { setOpen(false); (e.target as HTMLInputElement).blur(); }
          }}
          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-foreground outline-none placeholder:text-muted-foreground focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </motion.label>
      {open && q.trim() && (
        <div id={listId} role="listbox" className="absolute right-0 top-full z-[70] mt-2 w-80 rounded-lg border border-card-border bg-card p-1 shadow-soft">
          {results.length === 0 ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">No results for "{q.trim()}". Try a name or a skill.</p>
          ) : (
            results.map((r, i) => (
              <Link key={`${r.kind}-${r.title}-${i}`} to={r.href} role="option" aria-selected={i === active}
                onMouseEnter={() => setActive(i)} onClick={(e) => { e.preventDefault(); go(r); }}
                className={cn("flex items-baseline justify-between gap-3 rounded-md px-3 py-2", i === active && "bg-quiet-hover")}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">{r.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{r.kind}</span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
