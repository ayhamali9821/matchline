import { currentUser } from "../api/sync";
import "../api/adminData"; // admin-only: sends decisions to the backend in API mode
import React, { useEffect } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { ADMIN_LOGIN_PATH, adminSession, touchAdminSession, useNoIndex } from "../data/adminSession";
import { useWaitingCount } from "../pages/admin/AdminSection";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { GraduationCap, Building2, Landmark } from "lucide-react";
import { LayoutDashboard, ShieldCheck, Users, Inbox, Flag, Gauge, MessageSquare, Tags, ClipboardCheck, History } from "lucide-react";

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
  const waiting = useWaitingCount();
  const navItems = [
    { label: "Home",            href: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Waiting for you", href: "/admin/queue",     icon: Inbox, count: waiting || undefined },
    { label: "Students",        href: "/admin/students",  icon: GraduationCap },
    { label: "Companies",       href: "/admin/companies", icon: Building2 },
    { label: "Universities",    href: "/admin/universities", icon: Landmark },
    { label: "Matching",        href: "/admin/matching",  icon: Tags },
    { label: "Log",             href: "/admin/logs",      icon: History },
  ];

  return (
    <DashboardLayout 
      userType="Admin" 
      userName={currentUser()?.name ?? "System Admin"} 
      navItems={navItems}
    >
      <Outlet />
    </DashboardLayout>
  );
}
