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

export interface HeaderProps {
  pageTitle: string;
  onMobileToggle: () => void;
  bellRef: React.RefObject<HTMLButtonElement>;
  bellOpen: boolean;
  onBellToggle: () => void;
  unreadCount: number;
}

export function StudentHeader({ pageTitle, onMobileToggle, bellRef, bellOpen, onBellToggle, unreadCount }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <header className="h-16 flex items-center justify-between px-4 sm:px-6 border-b border-[var(--border-main)] bg-[var(--bg-topbar)] shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMobileToggle}
          className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)]"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-xl sm:text-[22px] font-semibold leading-7 text-[var(--text-main)] truncate">
          {pageTitle}
        </h1>
      </div>
      <div className="flex items-center gap-1 ml-4 shrink-0">
        <BellButton
          bellRef={bellRef}
          bellOpen={bellOpen}
          onBellToggle={onBellToggle}
          unreadCount={unreadCount}
        />
        <button
          onClick={toggleTheme}
          className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)]"
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>
      </div>
    </header>
  );
}

export function CompanyHeader({ pageTitle, onMobileToggle, bellRef, bellOpen, onBellToggle, unreadCount }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <header className="h-16 flex items-center justify-between px-4 sm:px-6 border-b border-[var(--border-main)] bg-[var(--bg-topbar)] shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMobileToggle}
          className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)]"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-xl sm:text-[22px] font-semibold leading-7 text-[var(--text-main)] truncate">
          {pageTitle}
        </h1>
      </div>
      <div className="flex items-center gap-1 ml-4 shrink-0">
        <BellButton
          bellRef={bellRef}
          bellOpen={bellOpen}
          onBellToggle={onBellToggle}
          unreadCount={unreadCount}
        />
        <button
          onClick={toggleTheme}
          className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)]"
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>
      </div>
    </header>
  );
}

export function AdminHeader({ pageTitle, onMobileToggle, bellRef, bellOpen, onBellToggle, unreadCount }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  return (
    <header className="h-16 flex items-center justify-between px-4 sm:px-6 border-b border-[var(--border-main)] bg-[var(--bg-topbar)] shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMobileToggle}
          className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)]"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-xl sm:text-[22px] font-semibold leading-7 text-[var(--text-main)] truncate">
          {pageTitle}
        </h1>
      </div>
      <div className="flex items-center gap-1 ml-4 shrink-0">
        <BellButton
          bellRef={bellRef}
          bellOpen={bellOpen}
          onBellToggle={onBellToggle}
          unreadCount={unreadCount}
        />
        <button
          onClick={toggleTheme}
          className="flex items-center justify-center w-10 h-10 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)]"
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
        </button>
      </div>
    </header>
  );
}

// ── Main layout ───────────────────────────────────────────────────────────────

