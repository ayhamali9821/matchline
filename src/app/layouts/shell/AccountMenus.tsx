import { endAdminSession } from "../../data/adminSession";
import { logout } from "../../api/sync";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { cn } from "../../utils/cn";
import {
  Bell, Sun, Moon, Menu, User, Settings, LogOut,
  ChevronDown, ChevronLeft, ChevronRight, Building2,
  Shield, ArrowRight, X,
} from "lucide-react";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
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


export function StudentAccountMenuContent({
  userName,
  userEmail,
  avatarSrc,
  menuRef,
  onAction,
}: {
  userName: string;
  userEmail?: string;
  avatarSrc: string;
  menuRef: React.RefObject<HTMLDivElement>;
  onAction: (fn: () => void) => void;
}) {
  const navigate = useNavigate();
  return (
    <div
      ref={menuRef}
      role="menu"
      className="w-[280px] max-w-[calc(100vw-32px)] rounded-2xl border border-[var(--border-main)] bg-[var(--bg-main)]"
      style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.15)" }}
    >
      <div className="flex items-center gap-3 px-4 py-4">
        <InitialsAvatar name={userName} src={avatarSrc || undefined} size="sm" className="size-10" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-main)] break-words">{userName}</p>
          {userEmail && (
            <p className="text-xs text-[var(--text-muted)] truncate">{userEmail}</p>
          )}
        </div>
      </div>
      <div className="mx-4 h-px bg-[var(--border-main)]" />
      <div className="py-2">
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-[var(--text-main)] hover:bg-[var(--hover-bg)] transition-colors"
          onClick={() => onAction(() => navigate("/student/profile"))}
        >
          <User className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />
          View Profile
        </button>
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-[var(--text-main)] hover:bg-[var(--hover-bg)] transition-colors"
          onClick={() => onAction(() => navigate("/student/settings"))}
        >
          <Settings className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />
          Account Settings
        </button>
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-danger hover:bg-danger-tint transition-colors"
          onClick={() => onAction(() => { void logout(); navigate("/"); })}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

// ── Company account menu ──────────────────────────────────────────────────────

export function CompanyAccountMenuContent({
  companyName,
  avatarSrc,
  menuRef,
  onAction,
}: {
  companyName: string;
  avatarSrc: string;
  menuRef: React.RefObject<HTMLDivElement>;
  onAction: (fn: () => void) => void;
}) {
  const navigate = useNavigate();
  return (
    <div
      ref={menuRef}
      role="menu"
      className="w-[280px] max-w-[calc(100vw-32px)] rounded-2xl border border-[var(--border-main)] bg-[var(--bg-main)]"
      style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.15)" }}
    >
      <div className="flex items-center gap-3 px-4 py-4">
        <InitialsAvatar name={companyName} src={avatarSrc || undefined} kind="company" size="sm" className="size-10" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[var(--text-main)] truncate" title={companyName}>
            {companyName}
          </p>
          <p className="text-xs text-[var(--text-muted)]">Company</p>
        </div>
      </div>
      <div className="mx-4 h-px bg-[var(--border-main)]" />
      <div className="py-2">
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-[var(--text-main)] hover:bg-[var(--hover-bg)] transition-colors"
          onClick={() => onAction(() => navigate("/company/profile"))}
        >
          <Building2 className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />
          Company Profile
        </button>
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-[var(--text-main)] hover:bg-[var(--hover-bg)] transition-colors"
          onClick={() => onAction(() => navigate("/company/settings"))}
        >
          <Settings className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />
          Settings
        </button>
        <div className="mx-4 my-1 h-px bg-[var(--border-main)]" />
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-danger hover:bg-danger-tint transition-colors"
          onClick={() => onAction(() => { void logout(); navigate("/"); })}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

// ── Admin account menu ────────────────────────────────────────────────────────

export function AdminAccountMenuContent({
  menuRef,
  onAction,
}: {
  menuRef: React.RefObject<HTMLDivElement>;
  onAction: (fn: () => void) => void;
}) {
  const navigate = useNavigate();
  return (
    <div
      ref={menuRef}
      role="menu"
      className="w-[200px] max-w-[calc(100vw-32px)] rounded-2xl border border-[var(--border-main)] bg-[var(--bg-main)]"
      style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.15)" }}
    >
      <div className="py-2">
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-[var(--text-main)] hover:bg-[var(--hover-bg)] transition-colors"
          onClick={() => onAction(() => navigate("/admin/settings"))}
        >
          <Settings className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />
          Settings
        </button>
        <div className="mx-4 my-1 h-px bg-[var(--border-main)]" />
        <button
          role="menuitem"
          className="flex items-center gap-3 w-full px-4 h-11 text-sm text-danger hover:bg-danger-tint transition-colors"
          onClick={() => onAction(() => { endAdminSession(); void logout(); navigate("/"); })}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

// ── Notifications popover ─────────────────────────────────────────────────────
// Fixed-position panel anchored below the header. Closes on Escape, outside
// click, or second bell press. Clicking a notification opens an in-place detail
// view without changing the route. The footer button is the only navigation path.

