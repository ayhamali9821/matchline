import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { cn } from "../utils/cn";
import {
  Bell, Sun, Moon, Menu, User, Settings, LogOut,
  ChevronDown, ChevronLeft, ChevronRight, Building2,
  Shield, ArrowRight, X,
} from "lucide-react";
import { useTheme } from "../components/shared/ThemeContext";
import {
  getStaticNotifications,
  useStaticReadState,
  markStaticNotifRead,
  formatRelativeTime,
  formatTimestamp,
  type StaticNotification,
  type NotifUserType,
} from "../data/notificationData";
import {
  useAdminMessages,
  markAdminMessageRead,
  type AdminMessage,
} from "../data/adminMessages";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  navItems: NavItem[];
  userType: "Student" | "Company" | "Admin";
  userName: string;
  userEmail?: string;
  userAvatar?: string;
}

// ── Route → page title mappings ──────────────────────────────────────────────
import { STUDENT_TITLES, COMPANY_TITLES, ADMIN_TITLES, resolvePageTitle } from "./shell/pageTitles";
import { DEMO_USER_IDS, NOTIF_ROUTES, NotificationsPopover, BellButton } from "./shell/Notifications";
import { StudentSidebar, CompanySidebar, AdminSidebar } from "./shell/Sidebars";
import { StudentHeader, CompanyHeader, AdminHeader } from "./shell/Headers";

export function DashboardLayout({
  children,
  navItems,
  userType,
  userName,
  userEmail,
  userAvatar,
}: DashboardLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitle =
    userType === "Company"
      ? resolvePageTitle(location.pathname, COMPANY_TITLES)
      : userType === "Admin"
      ? resolvePageTitle(location.pathname, ADMIN_TITLES)
      : resolvePageTitle(location.pathname, STUDENT_TITLES);

  // ── Sidebar state ──
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const storageKey =
    userType === "Student" ? "studentSidebarExpanded"
    : userType === "Company" ? "companySidebarExpanded"
    : userType === "Admin" ? "adminSidebarExpanded"
    : null;

  const [isExpanded, setIsExpanded] = useState(() => {
    if (!storageKey) return true;
    try { return localStorage.getItem(storageKey) !== "false"; } catch { return true; }
  });

  const toggleExpanded = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      if (storageKey) { try { localStorage.setItem(storageKey, String(next)); } catch {} }
      return next;
    });
  };

  // Collapse for nav: only collapses (never expands), persists to localStorage
  const collapseForNav = () => {
    setIsExpanded((prev) => {
      if (!prev) return prev;
      if (storageKey) { try { localStorage.setItem(storageKey, "false"); } catch {} }
      return false;
    });
  };

  // ── Notifications popover state ──
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);

  const effectiveUserId = DEMO_USER_IDS[userType];
  const staticNotifs = getStaticNotifications(userType);
  const staticReadIds = useStaticReadState(userType);
  const adminMessages = useAdminMessages(effectiveUserId);

  const unreadCount =
    staticNotifs.filter((n) => !staticReadIds.has(n.id)).length +
    adminMessages.filter((m) => !m.readAt).length;

  const handleBellToggle = () => setBellOpen((o) => !o);
  const handleBellClose = () => {
    setBellOpen(false);
    bellRef.current?.focus();
  };

  // Navigate to full notification center, recording the current page for back nav
  const handleNavigateToFull = () => {
    setBellOpen(false);
    navigate(NOTIF_ROUTES[userType], {
      state: { from: location.pathname + location.search },
    });
  };

  // Close popover on route change (e.g. sidebar nav, account menu action)
  const prevPath = useRef(location.pathname);
  useEffect(() => {
    if (location.pathname !== prevPath.current) {
      setBellOpen(false);
      prevPath.current = location.pathname;
    }
  }, [location.pathname]);

  // Shared header + popover renderer
  function renderPopover() {
    if (!bellOpen) return null;
    return (
      <NotificationsPopover
        userType={userType}
        userId={effectiveUserId}
        onClose={handleBellClose}
        onNavigateToFull={handleNavigateToFull}
        bellRef={bellRef}
      />
    );
  }

  const sharedHeaderProps = {
    pageTitle,
    bellRef,
    bellOpen,
    onBellToggle: handleBellToggle,
    unreadCount,
  };

  // ── Student layout ──
  if (userType === "Student") {
    return (
      <div className="flex h-screen bg-[var(--bg-main)] text-[var(--text-main)] overflow-hidden">
        {isMobileOpen && (
          <div
            className="fixed inset-0 bg-overlay z-40 md:hidden"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}
        <StudentSidebar
          isExpanded={isExpanded}
          isMobileOpen={isMobileOpen}
          onToggleExpanded={toggleExpanded}
          onMobileClose={() => setIsMobileOpen(false)}
          onCollapseForNav={collapseForNav}
          navItems={navItems}
          userName={userName}
          userEmail={userEmail}
          userAvatar={userAvatar}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <StudentHeader
            {...sharedHeaderProps}
            onMobileToggle={() => setIsMobileOpen((o) => !o)}
          />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
        {renderPopover()}
      </div>
    );
  }

  // ── Company layout ──
  if (userType === "Company") {
    return (
      <div className="flex h-screen bg-[var(--bg-main)] text-[var(--text-main)] overflow-hidden">
        {isMobileOpen && (
          <div
            className="fixed inset-0 bg-overlay z-40 md:hidden"
            onClick={() => setIsMobileOpen(false)}
            aria-hidden="true"
          />
        )}
        <CompanySidebar
          isExpanded={isExpanded}
          isMobileOpen={isMobileOpen}
          onToggleExpanded={toggleExpanded}
          onMobileClose={() => setIsMobileOpen(false)}
          onCollapseForNav={collapseForNav}
          navItems={navItems}
          companyName={userName}
          companyAvatar={userAvatar}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <CompanyHeader
            {...sharedHeaderProps}
            onMobileToggle={() => setIsMobileOpen((o) => !o)}
          />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
        {renderPopover()}
      </div>
    );
  }

  // ── Admin layout ──
  return (
    <div className="flex h-screen bg-[var(--bg-main)] text-[var(--text-main)] overflow-hidden">
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-overlay z-40 md:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}
      <AdminSidebar
        isExpanded={isExpanded}
        isMobileOpen={isMobileOpen}
        onToggleExpanded={toggleExpanded}
        onMobileClose={() => setIsMobileOpen(false)}
        onCollapseForNav={collapseForNav}
        navItems={navItems}
        userName={userName}
        userAvatar={userAvatar}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader
          {...sharedHeaderProps}
          onMobileToggle={() => setIsMobileOpen((o) => !o)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
      {renderPopover()}
    </div>
  );
}
