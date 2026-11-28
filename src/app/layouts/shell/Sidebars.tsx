import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { cn } from "../../utils/cn";
import {
  Bell, Sun, Moon, Menu, User, Settings, LogOut,
  ChevronDown, ChevronLeft, ChevronRight, Building2,
  Shield, ArrowRight, X,
} from "lucide-react";
import { useTheme } from "../../components/shared/ThemeContext";
import {
  getStaticNotifications,
  useStaticReadState,
  markStaticNotifRead,
  formatRelativeTime,
  formatTimestamp,
  type StaticNotification,
  type NotifUserType,
} from "../../data/notificationData";
import {
  useAdminMessages,
  markAdminMessageRead,
  type AdminMessage,
} from "../../data/adminMessages";

import { NotificationsPopover, BellButton } from "./Notifications";
import { StudentAccountMenuContent, CompanyAccountMenuContent, AdminAccountMenuContent } from "./AccountMenus";
import type { NavItem } from "./types";

export function StudentSidebar({
  isExpanded,
  isMobileOpen,
  onToggleExpanded,
  onMobileClose,
  onCollapseForNav,
  navItems,
  userName,
  userEmail,
  userAvatar,
}: {
  isExpanded: boolean;
  isMobileOpen: boolean;
  onToggleExpanded: () => void;
  onMobileClose: () => void;
  onCollapseForNav: () => void;
  navItems: NavItem[];
  userName: string;
  userEmail?: string;
  userAvatar?: string;
}) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [fixedTooltip, setFixedTooltip] = useState<{ label: string; y: number } | null>(null);

  const avatarSrc =
    userAvatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=2563eb&color=fff`;

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [menuOpen]);

  // Account menu navigation: close menu, collapse sidebar, then navigate
  const handleMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    onCollapseForNav();
    fn();
  };

  // Nav link click: collapse desktop sidebar + close mobile drawer
  const handleNavClick = () => {
    onCollapseForNav();
    onMobileClose();
  };

  const collapsedDesktop = !isExpanded;

  return (
    <aside
      className={cn(
        "flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-main)]",
        "fixed inset-y-0 left-0 z-50 w-[264px]",
        "md:relative md:inset-auto md:z-auto",
        isExpanded ? "md:w-[264px]" : "md:w-[76px]",
        isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        "transition-[transform,width] motion-reduce:transition-none duration-200"
      )}
    >
      {/* ── Branding area ── */}
      <div
        className={cn(
          "shrink-0 border-b border-[var(--border-main)]",
          "flex items-center h-16 px-4 gap-2",
          collapsedDesktop && "md:flex-col md:h-auto md:items-center md:justify-start md:py-3 md:px-2 md:gap-3"
        )}
      >
        <div
          className="w-8 h-8 rounded flex items-center justify-center text-sm font-bold text-primary-foreground shrink-0"
          style={{ backgroundColor: "var(--primary)" }}
          aria-hidden="true"
        >
          I
        </div>
        <span
          className={cn("flex-1 min-w-0 text-lg font-bold truncate", collapsedDesktop && "md:hidden")}
          style={{ color: "var(--primary)" }}
        >
          InternMatch AI
        </span>
        <button
          onClick={onToggleExpanded}
          className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)] shrink-0"
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        <button
          onClick={onMobileClose}
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)] shrink-0"
          aria-label="Close navigation"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* ── Navigation ── */}
      <div
        className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden py-4 min-h-0",
          collapsedDesktop ? "md:px-2" : "px-3"
        )}
      >
        <p
          className={cn(
            "px-3 mb-3 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider",
            collapsedDesktop && "md:hidden"
          )}
        >
          Student Portal
        </p>

        <nav className="space-y-2" aria-label="Student navigation">
          {navItems.map((item) => {
            const isActive =
              location.pathname === item.href ||
              location.pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <div
                key={item.href}
                className="relative"
                onMouseEnter={(e) => {
                  if (!collapsedDesktop) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setFixedTooltip({ label: item.label, y: rect.top + rect.height / 2 });
                }}
                onMouseLeave={() => setFixedTooltip(null)}
                onFocus={(e) => {
                  if (!collapsedDesktop) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setFixedTooltip({ label: item.label, y: rect.top + rect.height / 2 });
                }}
                onBlur={() => setFixedTooltip(null)}
              >
                <Link
                  to={item.href}
                  aria-label={item.label}
                  onClick={handleNavClick}
                  className={cn(
                    "flex items-center h-11 rounded-lg transition-colors font-medium text-sm",
                    collapsedDesktop ? "md:justify-center md:px-0 gap-3 px-3" : "gap-3 px-3",
                    isActive
                      ? "bg-[var(--active-bg)] text-[var(--primary)]"
                      : "text-[var(--text-main)] hover:bg-[var(--hover-bg)]"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0",
                      isActive ? "text-[var(--primary)]" : "text-[var(--text-secondary)]"
                    )}
                  />
                  <span className={cn("truncate", collapsedDesktop && "md:hidden")}>
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Fixed-position tooltip for collapsed nav items */}
      {collapsedDesktop && fixedTooltip && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[200] px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground shadow-soft text-xs whitespace-nowrap -translate-y-1/2"
          style={{ left: 86, top: fixedTooltip.y }}
        >
          {fixedTooltip.label}
        </div>
      )}

      {/* ── Account footer ── */}
      <div
        className={cn(
          "shrink-0 border-t border-[var(--border-main)]",
          collapsedDesktop ? "md:p-2" : "p-3"
        )}
      >
        <div className="relative">
          <button
            ref={triggerRef}
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-label="Open account menu"
            className={cn(
              "w-full flex items-center rounded-lg transition-colors hover:bg-[var(--hover-bg)]",
              collapsedDesktop ? "md:justify-center p-2" : "gap-3 p-2",
              menuOpen && "bg-[var(--hover-bg)]"
            )}
          >
            <img src={avatarSrc} alt={userName} className="w-9 h-9 rounded-full shrink-0" />
            <div
              className={cn("flex-1 min-w-0 flex items-center gap-2", collapsedDesktop && "md:hidden")}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--text-main)] leading-snug break-words">
                  {userName}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-tight">Student</p>
              </div>
              <ChevronDown
                className={cn(
                  "w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-150",
                  menuOpen && "rotate-180"
                )}
              />
            </div>
          </button>

          {menuOpen && (
            <div className="absolute bottom-full mb-2 left-0 z-[60]">
              <StudentAccountMenuContent
                userName={userName}
                userEmail={userEmail}
                avatarSrc={avatarSrc}
                menuRef={menuRef}
                onAction={handleMenuAction}
              />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

// ── Company sidebar ───────────────────────────────────────────────────────────

export function CompanySidebar({
  isExpanded,
  isMobileOpen,
  onToggleExpanded,
  onMobileClose,
  onCollapseForNav,
  navItems,
  companyName,
  companyAvatar,
}: {
  isExpanded: boolean;
  isMobileOpen: boolean;
  onToggleExpanded: () => void;
  onMobileClose: () => void;
  onCollapseForNav: () => void;
  navItems: NavItem[];
  companyName: string;
  companyAvatar?: string;
}) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [fixedTooltip, setFixedTooltip] = useState<{ label: string; y: number } | null>(null);

  const avatarSrc =
    companyAvatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(companyName)}&background=2563eb&color=fff`;

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [menuOpen]);

  const handleMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    onCollapseForNav();
    fn();
  };

  const handleNavClick = () => {
    onCollapseForNav();
    onMobileClose();
  };

  const collapsedDesktop = !isExpanded;

  return (
    <aside
      className={cn(
        "flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-main)]",
        "fixed inset-y-0 left-0 z-50 w-[264px]",
        "md:relative md:inset-auto md:z-auto",
        isExpanded ? "md:w-[264px]" : "md:w-[76px]",
        isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        "transition-[transform,width] motion-reduce:transition-none duration-200"
      )}
    >
      {/* ── Branding area ── */}
      <div
        className={cn(
          "shrink-0 border-b border-[var(--border-main)]",
          "flex items-center h-16 px-4 gap-2",
          collapsedDesktop && "md:flex-col md:h-auto md:items-center md:justify-start md:py-3 md:px-2 md:gap-3"
        )}
      >
        <div
          className="w-8 h-8 rounded flex items-center justify-center text-sm font-bold text-primary-foreground shrink-0"
          style={{ backgroundColor: "var(--primary)" }}
          aria-hidden="true"
        >
          I
        </div>
        <span
          className={cn("flex-1 min-w-0 text-lg font-bold truncate", collapsedDesktop && "md:hidden")}
          style={{ color: "var(--primary)" }}
        >
          InternMatch AI
        </span>
        <button
          onClick={onToggleExpanded}
          className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)] shrink-0"
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        <button
          onClick={onMobileClose}
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)] shrink-0"
          aria-label="Close navigation"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* ── Navigation ── */}
      <div
        className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden py-4 min-h-0",
          collapsedDesktop ? "md:px-2" : "px-3"
        )}
      >
        <p
          className={cn(
            "px-3 mb-3 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider",
            collapsedDesktop && "md:hidden"
          )}
        >
          Company Portal
        </p>

        <nav className="space-y-2" aria-label="Company navigation">
          {navItems.map((item) => {
            const isActive =
              location.pathname === item.href ||
              location.pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <div
                key={item.href}
                className="relative"
                onMouseEnter={(e) => {
                  if (!collapsedDesktop) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setFixedTooltip({ label: item.label, y: rect.top + rect.height / 2 });
                }}
                onMouseLeave={() => setFixedTooltip(null)}
                onFocus={(e) => {
                  if (!collapsedDesktop) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setFixedTooltip({ label: item.label, y: rect.top + rect.height / 2 });
                }}
                onBlur={() => setFixedTooltip(null)}
              >
                <Link
                  to={item.href}
                  aria-label={item.label}
                  onClick={handleNavClick}
                  className={cn(
                    "flex items-center h-11 rounded-lg transition-colors font-medium text-sm",
                    collapsedDesktop ? "md:justify-center md:px-0 gap-3 px-3" : "gap-3 px-3",
                    isActive
                      ? "bg-[var(--active-bg)] text-[var(--primary)]"
                      : "text-[var(--text-main)] hover:bg-[var(--hover-bg)]"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0",
                      isActive ? "text-[var(--primary)]" : "text-[var(--text-secondary)]"
                    )}
                  />
                  <span className={cn("truncate", collapsedDesktop && "md:hidden")}>
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Fixed-position tooltip for collapsed nav items */}
      {collapsedDesktop && fixedTooltip && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[200] px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground shadow-soft text-xs whitespace-nowrap -translate-y-1/2"
          style={{ left: 86, top: fixedTooltip.y }}
        >
          {fixedTooltip.label}
        </div>
      )}

      {/* ── Company account footer ── */}
      <div
        className={cn(
          "shrink-0 border-t border-[var(--border-main)]",
          collapsedDesktop ? "md:p-2" : "p-3"
        )}
      >
        <div className="relative">
          <button
            ref={triggerRef}
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-label={`${companyName} — open company menu`}
            title={companyName}
            className={cn(
              "w-full flex items-center rounded-lg transition-colors hover:bg-[var(--hover-bg)] relative",
              collapsedDesktop ? "md:justify-center p-2" : "gap-3 p-2",
              menuOpen && "bg-[var(--hover-bg)]"
            )}
          >
            <img
              src={avatarSrc}
              alt={companyName}
              className="w-9 h-9 rounded-lg border border-[var(--border-main)] object-cover shrink-0"
            />
            <div
              className={cn(
                "flex-1 min-w-0 flex items-center gap-2",
                collapsedDesktop && "md:hidden"
              )}
            >
              <div className="flex-1 min-w-0">
                <p
                  className="text-sm font-semibold text-[var(--text-main)] leading-snug truncate"
                  title={companyName}
                >
                  {companyName}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-tight">Company</p>
              </div>
              <ChevronDown
                className={cn(
                  "w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-150",
                  menuOpen && "rotate-180"
                )}
              />
            </div>
          </button>

          {menuOpen && (
            <div className="absolute bottom-full mb-2 left-0 z-[60]">
              <CompanyAccountMenuContent
                companyName={companyName}
                avatarSrc={avatarSrc}
                menuRef={menuRef}
                onAction={handleMenuAction}
              />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

// ── Admin sidebar ─────────────────────────────────────────────────────────────

export function AdminSidebar({
  isExpanded,
  isMobileOpen,
  onToggleExpanded,
  onMobileClose,
  onCollapseForNav,
  navItems,
  userName,
  userAvatar,
}: {
  isExpanded: boolean;
  isMobileOpen: boolean;
  onToggleExpanded: () => void;
  onMobileClose: () => void;
  onCollapseForNav: () => void;
  navItems: NavItem[];
  userName: string;
  userAvatar?: string;
}) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [fixedTooltip, setFixedTooltip] = useState<{ label: string; y: number } | null>(null);

  const avatarSrc =
    userAvatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=2563eb&color=fff`;

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [menuOpen]);

  const handleMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    onCollapseForNav();
    fn();
  };

  const handleNavClick = () => {
    onCollapseForNav();
    onMobileClose();
  };

  const collapsedDesktop = !isExpanded;

  return (
    <aside
      className={cn(
        "flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-main)]",
        "fixed inset-y-0 left-0 z-50 w-[264px]",
        "md:relative md:inset-auto md:z-auto",
        isExpanded ? "md:w-[264px]" : "md:w-[76px]",
        isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
        "transition-[transform,width] motion-reduce:transition-none duration-200"
      )}
    >
      {/* ── Branding area ── */}
      <div
        className={cn(
          "shrink-0 border-b border-[var(--border-main)]",
          "flex items-center h-16 px-4 gap-2",
          collapsedDesktop && "md:flex-col md:h-auto md:items-center md:justify-start md:py-3 md:px-2 md:gap-3"
        )}
      >
        <div
          className="w-8 h-8 rounded flex items-center justify-center text-sm font-bold text-primary-foreground shrink-0"
          style={{ backgroundColor: "var(--primary)" }}
          aria-hidden="true"
        >
          I
        </div>
        <span
          className={cn("flex-1 min-w-0 text-lg font-bold truncate", collapsedDesktop && "md:hidden")}
          style={{ color: "var(--primary)" }}
        >
          InternMatch AI
        </span>
        <button
          onClick={onToggleExpanded}
          className="hidden md:flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)] shrink-0"
          aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
          aria-expanded={isExpanded}
        >
          {isExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        <button
          onClick={onMobileClose}
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)] shrink-0"
          aria-label="Close navigation"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* ── Navigation ── */}
      <div
        className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden py-4 min-h-0",
          collapsedDesktop ? "md:px-2" : "px-3"
        )}
      >
        <p
          className={cn(
            "px-3 mb-3 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider",
            collapsedDesktop && "md:hidden"
          )}
        >
          Admin Portal
        </p>

        <nav className="space-y-2" aria-label="Admin navigation">
          {navItems.map((item) => {
            const isActive =
              location.pathname === item.href ||
              location.pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            return (
              <div
                key={item.href}
                className="relative"
                onMouseEnter={(e) => {
                  if (!collapsedDesktop) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setFixedTooltip({ label: item.label, y: rect.top + rect.height / 2 });
                }}
                onMouseLeave={() => setFixedTooltip(null)}
                onFocus={(e) => {
                  if (!collapsedDesktop) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setFixedTooltip({ label: item.label, y: rect.top + rect.height / 2 });
                }}
                onBlur={() => setFixedTooltip(null)}
              >
                <Link
                  to={item.href}
                  aria-label={item.label}
                  onClick={handleNavClick}
                  className={cn(
                    "flex items-center h-11 rounded-lg transition-colors font-medium text-sm",
                    collapsedDesktop ? "md:justify-center md:px-0 gap-3 px-3" : "gap-3 px-3",
                    isActive
                      ? "bg-[var(--active-bg)] text-[var(--primary)]"
                      : "text-[var(--text-main)] hover:bg-[var(--hover-bg)]"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0",
                      isActive ? "text-[var(--primary)]" : "text-[var(--text-secondary)]"
                    )}
                  />
                  <span className={cn("truncate", collapsedDesktop && "md:hidden")}>
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Fixed-position tooltip for collapsed nav items */}
      {collapsedDesktop && fixedTooltip && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[200] px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground shadow-soft text-xs whitespace-nowrap -translate-y-1/2"
          style={{ left: 86, top: fixedTooltip.y }}
        >
          {fixedTooltip.label}
        </div>
      )}

      {/* ── Account footer ── */}
      <div
        className={cn(
          "shrink-0 border-t border-[var(--border-main)]",
          collapsedDesktop ? "md:p-2" : "p-3"
        )}
      >
        <div className="relative">
          <button
            ref={triggerRef}
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="true"
            aria-expanded={menuOpen}
            aria-label="Open admin account menu"
            className={cn(
              "w-full flex items-center rounded-lg transition-colors hover:bg-[var(--hover-bg)]",
              collapsedDesktop ? "md:justify-center p-2" : "gap-3 p-2",
              menuOpen && "bg-[var(--hover-bg)]"
            )}
          >
            <img
              src={avatarSrc}
              alt={userName}
              className="w-9 h-9 rounded-full border border-[var(--border-main)] shrink-0"
            />
            <div
              className={cn(
                "flex-1 min-w-0 flex items-center gap-2",
                collapsedDesktop && "md:hidden"
              )}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--text-main)] leading-snug truncate">
                  {userName}
                </p>
                <p className="text-xs text-[var(--text-muted)] leading-tight">Admin</p>
              </div>
              <ChevronDown
                className={cn(
                  "w-4 h-4 text-[var(--text-muted)] shrink-0 transition-transform duration-150",
                  menuOpen && "rotate-180"
                )}
              />
            </div>
          </button>

          {menuOpen && (
            <div className="absolute bottom-full mb-2 left-0 z-[60]">
              <AdminAccountMenuContent menuRef={menuRef} onAction={handleMenuAction} />
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

// ── Per-portal header components ──────────────────────────────────────────────

