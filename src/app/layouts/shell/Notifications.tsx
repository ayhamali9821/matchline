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

export const DEMO_USER_IDS: Record<NotifUserType, string> = {
  Student: "user-1",
  Company: "user-3",
  Admin:   "user-5",
};

// ── Notification routes per portal ────────────────────────────────────────────

export const NOTIF_ROUTES: Record<NotifUserType, string> = {
  Student: "/student/notifications",
  Company: "/company/notifications",
  Admin:   "/admin/notifications",
};

// ── Student account menu ──────────────────────────────────────────────────────


export type PopoverView = "list" | "detail-static" | "detail-admin";

export function NotificationsPopover({
  userType,
  userId,
  onClose,
  onNavigateToFull,
  bellRef,
}: {
  userType: NotifUserType;
  userId: string;
  onClose: () => void;
  onNavigateToFull: () => void;
  bellRef: React.RefObject<HTMLButtonElement>;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<PopoverView>("list");
  const [detailStaticId, setDetailStaticId] = useState<number | null>(null);
  const [detailAdminId, setDetailAdminId] = useState<string | null>(null);

  const staticNotifs = getStaticNotifications(userType);
  const readIds = useStaticReadState(userType);
  const adminMessages = useAdminMessages(userId);

  const detailAdmin = detailAdminId
    ? adminMessages.find((m) => m.id === detailAdminId) ?? null
    : null;
  const detailStatic =
    detailStaticId != null
      ? staticNotifs.find((n) => n.id === detailStaticId) ?? null
      : null;

  // Combine: admin messages newest-first, then static, capped at 5
  const sortedAdmin = [...adminMessages].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const combined = [
    ...sortedAdmin.map((m) => ({ type: "admin" as const, item: m })),
    ...staticNotifs.map((n) => ({ type: "static" as const, item: n })),
  ].slice(0, 5);

  const unreadCount =
    staticNotifs.filter((n) => !readIds.has(n.id)).length +
    adminMessages.filter((m) => !m.readAt).length;

  // Focus close button when popover opens
  useEffect(() => {
    closeBtnRef.current?.focus();
  }, []);

  // Escape closes and returns focus to bell
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        bellRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, bellRef]);

  // Outside-click closes — bell button excluded so the toggle works correctly
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        bellRef.current &&
        !bellRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [onClose, bellRef]);

  function openStaticDetail(id: number) {
    markStaticNotifRead(userType, id);
    setDetailStaticId(id);
    setView("detail-static");
  }

  function openAdminDetail(msg: AdminMessage) {
    markAdminMessageRead(msg.id);
    setDetailAdminId(msg.id);
    setView("detail-admin");
  }

  function backToList() {
    setView("list");
    setDetailStaticId(null);
    setDetailAdminId(null);
  }

  return (
    <div
      ref={panelRef}
      id="notifications-popover"
      role="dialog"
      aria-modal="false"
      aria-label="Notifications"
      className={cn(
        "fixed top-[64px] right-4 z-[90]",
        "w-[calc(100vw-32px)] sm:w-[420px]",
        "max-h-[min(560px,calc(100dvh-80px))]",
        "flex flex-col",
        "rounded-2xl border border-[var(--border-main)] bg-[var(--bg-card)]",
        "shadow-2xl overflow-hidden"
      )}
    >
      {/* ── Panel header ── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-main)] shrink-0">
        {view === "list" ? (
          <>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[var(--text-main)]">Notifications</h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-status-neutral-bg text-xs font-bold text-status-neutral tabular-nums">
                  {unreadCount}
                </span>
              )}
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--hover-bg)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        ) : (
          <>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={backToList}
              className="flex items-center gap-1.5 text-sm font-medium text-foreground hover:underline focus:outline-none focus-visible:underline"
            >
              <ChevronLeft className="w-4 h-4" />
              Back to notifications
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--hover-bg)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* ── Scrollable body ── */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* List view */}
        {view === "list" && (
          <ul className="p-3 space-y-2" role="list">
            {combined.length === 0 && (
              <li className="py-10 text-center">
                <Bell className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
                <p className="text-sm font-medium text-[var(--text-main)]">
                  {"You're all caught up."}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  New notifications will appear here.
                </p>
              </li>
            )}

            {combined.map(({ type, item }) => {
              if (type === "admin") {
                const msg = item as AdminMessage;
                const isUnread = !msg.readAt;
                return (
                  <li key={`adm-${msg.id}`}>
                    <button
                      type="button"
                      onClick={() => openAdminDetail(msg)}
                      className={cn(
                        "w-full text-left p-3 rounded-xl border transition-colors hover:bg-[var(--hover-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isUnread
                          ? "border-transparent bg-status-waiting-bg"
                          : "border-[var(--border-main)]"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-status-waiting-bg rounded-lg shrink-0">
                          <Shield className="w-4 h-4 text-status-waiting" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                            <p className={cn("text-sm", isUnread ? "font-semibold" : "font-medium")}>
                              {msg.subject}
                            </p>
                            <span className="inline-flex shrink-0 items-center px-2.5 py-0.5 rounded-full bg-status-waiting-bg text-xs font-medium text-status-waiting">
                              Important
                            </span>
                          </div>
                          <p className="text-xs text-status-waiting mb-0.5">
                            Platform Administration
                          </p>
                          <p className="text-xs text-[var(--text-muted)] line-clamp-1">{msg.body}</p>
                          <p className="text-xs text-[var(--text-muted)] mt-1">
                            {formatRelativeTime(msg.createdAt)}
                          </p>
                        </div>
                        {isUnread && (
                          <div
                            className="w-2 h-2 rounded-full bg-status-waiting shrink-0 mt-1"
                            aria-label="Unread"
                          />
                        )}
                      </div>
                    </button>
                  </li>
                );
              }

              const notif = item as StaticNotification;
              const isUnread = !readIds.has(notif.id);
              const Icon = notif.icon;
              return (
                <li key={`sta-${notif.id}`}>
                  <button
                    type="button"
                    onClick={() => openStaticDetail(notif.id)}
                    className={cn(
                      "w-full text-left p-3 rounded-xl border transition-colors hover:bg-[var(--hover-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isUnread
                        ? "border-card-border"
                        : "border-[var(--border-main)]"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-muted rounded-lg shrink-0">
                        <Icon className="w-4 h-4 text-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-sm mb-0.5", isUnread ? "font-semibold" : "font-medium")}>
                          {notif.title}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                          {notif.message}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] mt-1">{notif.time}</p>
                      </div>
                      {isUnread && (
                        <div
                          className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1"
                          aria-label="Unread"
                        />
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* Static notification detail */}
        {view === "detail-static" && detailStatic && (
          <div className="p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-muted rounded-lg shrink-0">
                {React.createElement(detailStatic.icon as React.ElementType, {
                  className: "w-5 h-5 text-foreground",
                })}
              </div>
              <div>
                <p className="font-semibold text-[var(--text-main)] text-base leading-snug">
                  {detailStatic.title}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{detailStatic.time}</p>
              </div>
            </div>
            <p className="text-sm text-[var(--text-main)] leading-relaxed">{detailStatic.message}</p>
            {detailStatic.to && (
              <Link to={detailStatic.to} onClick={onClose} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-secondary-border px-3 text-sm font-medium hover:border-secondary-border-hover">
                Open<ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

        {/* Admin message detail */}
        {view === "detail-admin" && detailAdmin && (
          <div className="p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-status-waiting-bg rounded-lg shrink-0">
                <Shield className="w-5 h-5 text-status-waiting" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="font-semibold text-[var(--text-main)] text-base leading-snug">
                    {detailAdmin.subject}
                  </p>
                  <span className="inline-flex shrink-0 items-center px-2.5 py-0.5 rounded-full bg-status-waiting-bg text-xs font-medium text-status-waiting">
                    Important
                  </span>
                </div>
                <p className="text-xs text-status-waiting mt-0.5">
                  Platform Administration
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {formatTimestamp(detailAdmin.createdAt)}
                </p>
              </div>
            </div>
            {/* Plain text render — no HTML execution */}
            <p className="text-sm text-[var(--text-main)] leading-relaxed whitespace-pre-wrap">
              {detailAdmin.body}
            </p>
          </div>
        )}
      </div>

      {/* ── Fixed footer ── */}
      <div className="shrink-0 p-3 border-t border-[var(--border-main)] bg-[var(--bg-secondary)]">
        <button
          type="button"
          onClick={onNavigateToFull}
          className="w-full flex items-center justify-center gap-2 h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-hover transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          View All Notifications & Settings
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Shared bell button ────────────────────────────────────────────────────────

export function BellButton({
  bellRef,
  bellOpen,
  onBellToggle,
  unreadCount,
}: {
  bellRef: React.RefObject<HTMLButtonElement>;
  bellOpen: boolean;
  onBellToggle: () => void;
  unreadCount: number;
}) {
  return (
    <button
      ref={bellRef}
      type="button"
      aria-label="Notifications"
      aria-expanded={bellOpen}
      aria-controls="notifications-popover"
      onClick={onBellToggle}
      className="relative flex items-center justify-center w-10 h-10 rounded-lg hover:bg-[var(--hover-bg)] transition-colors text-[var(--text-secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Bell className="w-[18px] h-[18px]" />
      {unreadCount > 0 && (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full border-2 border-[var(--bg-topbar)]" />
      )}
    </button>
  );
}

// ── Student sidebar ──────────────────────────────────────────────────────────

