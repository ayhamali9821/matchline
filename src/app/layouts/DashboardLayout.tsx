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
import { Dock, MobileBar, AccountMenuButton } from "./shell/Dock";
import { PortalHeader } from "./shell/Header";
import { getHeaderSummary } from "../data/headerSummaries";
import { useAdmin } from "../data/admin";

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

  // Desktop shows the bell in the dock; small screens show it in the header.
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const on = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // ── Notifications popover state ──
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);

  useAdmin(); // re-render the header numbers when an admin decision changes them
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


  return (
    <div className="min-h-screen bg-background text-foreground">
      <Dock
        navItems={navItems}
        userType={userType}
        userName={userName}
        userEmail={userEmail}
        userAvatar={userAvatar}
        bellRef={bellRef}
        bellOpen={false}
        onBellToggle={handleBellToggle}
        unreadCount={unreadCount}
      />
      <div className="flex min-h-screen min-w-0 flex-col">
        <PortalHeader
          {...sharedHeaderProps}
          summary={getHeaderSummary(location.pathname)}
          userType={userType}
          showBell
          accountSlot={isDesktop ? null : (
            <AccountMenuButton userType={userType} userName={userName} userEmail={userEmail} userAvatar={userAvatar} placement="header" />
          )}
        />
        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 md:pb-8 md:pl-[96px] lg:p-8 lg:pl-[104px]">
          <h1 className="mb-6 text-3xl font-bold lg:text-4xl">{sharedHeaderProps.pageTitle}</h1>
          {children}
        </main>
      </div>
      <MobileBar navItems={navItems} userType={userType} userName={userName} userEmail={userEmail} userAvatar={userAvatar} />
      {renderPopover()}
    </div>
  );
}
