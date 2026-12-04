import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import { MoreHorizontal, X } from "lucide-react";
import { cn } from "../../utils/cn";
import { LogoMark } from "./Logo";
import { BellButton } from "./Notifications";
import { StudentAccountMenuContent, CompanyAccountMenuContent, AdminAccountMenuContent } from "./AccountMenus";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import type { NavItem } from "./types";

type UserType = "Student" | "Company" | "Admin";

// Links grouped by spacing only (plan: Navigation and header). Each inner array is a group of hrefs.
const GROUPS: Record<UserType, string[][]> = {
  Student: [["/student/dashboard"], ["/student/companies", "/student/opportunities"], ["/student/my-activity", "/student/feedback"], ["/student/profile"]],
  Company: [["/company/dashboard"], ["/company/opportunities", "/company/candidates"], ["/company/pipeline", "/company/interviews", "/company/feedback", "/company/insights"]],
  Admin: [["/admin/dashboard"], ["/admin/queue"], ["/admin/students", "/admin/companies", "/admin/universities"], ["/admin/matching"], ["/admin/logs"]],
};

// Short names under the icons in the mobile bar
const SHORT: Record<string, string> = {
  "/student/dashboard": "Home",
  "/company/dashboard": "Home",
  "/admin/dashboard": "Home",
  "/student/my-activity": "Activity",
  "/admin/queue": "Waiting",
  "/admin/students": "Students",
  "/admin/companies": "Companies",
  "/admin/universities": "Unis",
  "/admin/requests": "Requests",
  "/admin/reports": "Reports",
  "/admin/credibility": "Trust",
  "/admin/algorithm": "Algorithm",
  "/admin/rules": "Rules",
  "/admin/skills": "Skills",
  "/admin/feedback-moderation": "Feedback",
  "/admin/logs": "Logs",
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

// ── Account menu (avatar at the bottom of the dock) ─────────────────────────

function useDismiss(open: boolean, close: () => void, refs: React.RefObject<HTMLElement>[]) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (refs.every((r) => r.current && !r.current.contains(e.target as Node))) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, refs]);
}

export function AccountMenuButton({
  userType, userName, userEmail, userAvatar, placement,
}: {
  userType: UserType; userName: string; userEmail?: string; userAvatar?: string;
  placement: "dock" | "header";
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const close = React.useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);
  useDismiss(open, close, [menuRef as React.RefObject<HTMLElement>, triggerRef as React.RefObject<HTMLElement>]);
  const onAction = (fn: () => void) => { setOpen(false); fn(); };
  const avatarSrc = userAvatar ?? "";

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${userName}: open account menu`}
        className="grid size-12 place-items-center rounded-md hover:bg-quiet-hover"
      >
        <InitialsAvatar name={userName} src={userAvatar} kind={userType === "Company" ? "company" : "person"} size="sm" className="size-9" />
      </button>
      {open && (
        <div className={cn("absolute z-[95]", placement === "dock" ? "bottom-0 left-full ml-3" : "top-full right-0 mt-2")}>
          {userType === "Student" && (
            <StudentAccountMenuContent userName={userName} userEmail={userEmail} avatarSrc={avatarSrc} menuRef={menuRef} onAction={onAction} />
          )}
          {userType === "Company" && (
            <CompanyAccountMenuContent companyName={userName} avatarSrc={avatarSrc} menuRef={menuRef} onAction={onAction} />
          )}
          {userType === "Admin" && <AdminAccountMenuContent menuRef={menuRef} onAction={onAction} />}
        </div>
      )}
    </div>
  );
}

// ── Dock item with the D3 hover label ───────────────────────────────────────

function DockItem({ item, active }: { item: NavItem; active: boolean }) {
  const [shown, setShown] = useState(false);
  const reduce = useReducedMotion();
  const Icon = item.icon;
  return (
    <Link
      to={item.href}
      aria-label={item.count ? `${item.label} (${item.count})` : item.label}
      aria-current={active ? "page" : undefined}
      onMouseEnter={() => setShown(true)}
      onMouseLeave={() => setShown(false)}
      onFocus={() => setShown(true)}
      onBlur={() => setShown(false)}
      className="group relative block focus-visible:outline-none"
    >
      {!!item.count && <span aria-hidden="true" className="absolute -right-1 -top-1 z-10 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-bold text-white">{item.count}</span>}
      <span
        className={cn(
          "grid size-12 place-items-center rounded-md transition-colors duration-[var(--dur-m2-hover)]",
          active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
          !active && shown && "bg-quiet-hover text-foreground",
          shown && "rounded-r-none",
          "group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring group-focus-visible:outline"
        )}
      >
        <Icon className="size-[1.375rem]" aria-hidden="true" />
      </span>
      {shown && (
        <motion.span
          aria-hidden="true"
          initial={reduce ? { opacity: 1 } : { opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            "pointer-events-none absolute left-full top-0 z-[80] flex h-12 items-center whitespace-nowrap rounded-md rounded-l-none pl-1 pr-3 text-sm font-medium",
            active ? "bg-primary text-primary-foreground" : "bg-quiet-hover text-foreground"
          )}
        >
          {item.label}
        </motion.span>
      )}
    </Link>
  );
}

// ── Desktop dock (X4d, option C): as tall as its content, centred on the screen ──────────────────────────────────────────────────────

export function Dock({
  navItems, userType, userName, userEmail, userAvatar, bellRef, bellOpen, onBellToggle, unreadCount,
}: {
  navItems: NavItem[]; userType: UserType; userName: string; userEmail?: string; userAvatar?: string;
  bellRef: React.RefObject<HTMLButtonElement>; bellOpen: boolean; onBellToggle: () => void; unreadCount: number;
}) {
  const { pathname } = useLocation();
  const byHref = new Map(navItems.map((n) => [n.href, n]));
  const home = GROUPS[userType][0][0];
  return (
    // The dock sits centred in the space below the header and holds the page links and
    // the account only (logo moved to the header, bell moved next to the theme switch).
    <div className="pointer-events-none fixed bottom-3 left-3 top-20 z-40 hidden items-center md:flex">
    <aside
      aria-label={`${userType} navigation`}
      className="pointer-events-auto flex w-[4.5rem] flex-col items-center rounded-lg bg-card px-2 py-4 shadow-soft [@media(max-height:760px)]:py-2.5"
    >
      {/* Groups are split by a thin line (owner's pick: B with the compact gaps of C). */}
      <nav className="flex w-full flex-col items-center">
        {GROUPS[userType].map((group, i) => (
          <div key={i} className="flex w-full flex-col items-center gap-1 border-t border-divider py-2.5 first:border-t-0 first:pt-0 last:pb-0 [@media(max-height:760px)]:gap-0.5 [@media(max-height:760px)]:py-1.5">
            {group.map((href) => {
              const item = byHref.get(href);
              return item ? <DockItem key={href} item={item} active={isActive(pathname, href)} /> : null;
            })}
          </div>
        ))}
      </nav>
      <div className="mt-2.5 w-full border-t border-divider pt-2.5 text-center [@media(max-height:760px)]:mt-1.5 [@media(max-height:760px)]:pt-1.5">
        <AccountMenuButton userType={userType} userName={userName} userEmail={userEmail} userAvatar={userAvatar} placement="dock" />
      </div>
    </aside>
    </div>
  );
}

// ── Mobile bottom bar (P1) ──────────────────────────────────────────────────

export function MobileBar({
  navItems, userType, userName, userEmail, userAvatar,
}: {
  navItems: NavItem[]; userType: UserType; userName: string; userEmail?: string; userAvatar?: string;
}) {
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const ordered = GROUPS[userType].flat().map((h) => navItems.find((n) => n.href === h)).filter(Boolean) as NavItem[];
  const needsMore = ordered.length > 5;
  const primary = needsMore ? ordered.slice(0, 4) : ordered;
  const rest = needsMore ? ordered.slice(4) : [];
  const moreActive = rest.some((n) => isActive(pathname, n.href));
  const moreRef = useRef<HTMLDivElement>(null);
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const close = React.useCallback(() => setMoreOpen(false), []);
  useDismiss(moreOpen, close, [moreRef as React.RefObject<HTMLElement>, moreBtnRef as React.RefObject<HTMLElement>]);
  useEffect(() => setMoreOpen(false), [pathname]);

  const short = (n: NavItem) => SHORT[n.href] ?? n.label;
  return (
    <>
      {moreOpen && (
        <div ref={moreRef} role="menu" aria-label="More pages" className="fixed inset-x-3 bottom-20 z-[85] rounded-lg bg-card p-2 shadow-soft md:hidden">
          {rest.map((n) => {
            const Icon = n.icon;
            const active = isActive(pathname, n.href);
            return (
              <Link key={n.href} to={n.href} role="menuitem" aria-current={active ? "page" : undefined}
                className={cn("flex h-11 items-center gap-3 rounded-md px-3 text-sm", active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-quiet-hover")}>
                <Icon className="size-5" aria-hidden="true" />{n.label}
              </Link>
            );
          })}
        </div>
      )}
      <nav aria-label={`${userType} navigation`} className="fixed inset-x-0 bottom-0 z-[84] flex border-t border-divider bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
        {primary.map((n) => {
          const Icon = n.icon;
          const active = isActive(pathname, n.href);
          return (
            <Link key={n.href} to={n.href} aria-current={active ? "page" : undefined}
              className={cn("flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs tracking-tight", active ? "text-foreground font-semibold" : "text-muted-foreground")}>
              <Icon className="size-5" aria-hidden="true" />{short(n)}
            </Link>
          );
        })}
        {needsMore ? (
          <button ref={moreBtnRef} type="button" aria-expanded={moreOpen} aria-haspopup="menu" onClick={() => setMoreOpen((o) => !o)}
            className={cn("flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs", moreActive || moreOpen ? "text-foreground font-semibold" : "text-muted-foreground")}>
            {moreOpen ? <X className="size-5" aria-hidden="true" /> : <MoreHorizontal className="size-5" aria-hidden="true" />}More
          </button>
        ) : null}
      </nav>
    </>
  );
}
