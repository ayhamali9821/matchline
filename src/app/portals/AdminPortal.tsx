import React from "react";
import { Outlet } from "react-router";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { LayoutDashboard, ShieldCheck, Users, Inbox, Flag, Gauge, MessageSquare, Tags, ClipboardCheck, SlidersHorizontal, History } from "lucide-react";

export function AdminPortal() {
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
