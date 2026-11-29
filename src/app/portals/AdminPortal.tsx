import React, { useEffect } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { ADMIN_LOGIN_PATH, adminSession, touchAdminSession, useNoIndex } from "../data/adminSession";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { LayoutDashboard, ShieldCheck, Users, Inbox, Flag, Gauge, MessageSquare, Tags, ClipboardCheck, SlidersHorizontal, History } from "lucide-react";

export function AdminPortal() {
  useNoIndex();
  const location = useLocation();
  const navigate = useNavigate();
  const signedIn = adminSession();
  // Idle timeout: any activity keeps the session alive; after the admin-set minutes it ends.
  useEffect(() => {
    if (!signedIn) return;
    const touch = () => touchAdminSession();
    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const check = window.setInterval(() => { if (!adminSession()) navigate(`${ADMIN_LOGIN_PATH}?expired=1`, { replace: true }); }, 30_000);
    return () => { events.forEach((e) => window.removeEventListener(e, touch)); window.clearInterval(check); };
  }, [signedIn, navigate]);
  if (!signedIn) return <Navigate to={`${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  // Notifications removed — bell in AdminHeader navigates to /admin/notifications.
  // Settings removed — accessible from the bottom account menu.
  const navItems = [
    { label: "Dashboard",          href: "/admin/dashboard",           icon: LayoutDashboard },
    { label: "Verification",       href: "/admin/verification",        icon: ShieldCheck },
    { label: "Users",              href: "/admin/users",               icon: Users },
    { label: "Requests",           href: "/admin/requests",            icon: Inbox },
    { label: "Reports",            href: "/admin/reports",             icon: Flag },
    { label: "Credibility & Flags", href: "/admin/credibility",        icon: Gauge },
    { label: "Feedback",           href: "/admin/feedback-moderation", icon: MessageSquare },
    { label: "Skills & Interests", href: "/admin/skills",              icon: Tags },
    { label: "Assessment",         href: "/admin/assessment",          icon: ClipboardCheck },
    { label: "Rules",              href: "/admin/rules",               icon: SlidersHorizontal },
    { label: "Audit logs",         href: "/admin/logs",                icon: History },
  ];

  return (
    <DashboardLayout 
      userType="Admin" 
      userName="System Admin" 
      navItems={navItems}
    >
      <Outlet />
    </DashboardLayout>
  );
}
