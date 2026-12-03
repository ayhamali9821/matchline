import { currentUser } from "../api/sync";
import React from "react";
import { Outlet, useLocation } from "react-router";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { LayoutDashboard, Briefcase, ListTodo, MessageSquare, Building2, UserRound } from "lucide-react";
import { useFeedbackDue } from "../data/feedbackDue";
import { MOCK_STUDENTS } from "../data/mockData";

export function StudentPortal() {
  const student = MOCK_STUDENTS[0];

  const { pathname } = useLocation();
  const due = useFeedbackDue();
  // Feedback shows only while there is something to do (or while the student is on it).
  const showFeedback = due.total > 0 || pathname.startsWith("/student/feedback");

  const navItems = [
    { label: "Dashboard",    href: "/student/dashboard",    icon: LayoutDashboard },
    { label: "Companies",    href: "/student/companies",    icon: Building2 },
    { label: "Opportunities", href: "/student/opportunities", icon: Briefcase },
    { label: "My activity",  href: "/student/my-activity",  icon: ListTodo },
    ...(showFeedback ? [{ label: "Feedback", href: "/student/feedback", icon: MessageSquare, count: due.total || undefined }] : []),
    { label: "Profile",      href: "/student/profile",      icon: UserRound },
  ];

  return (
    <DashboardLayout
      userType="Student"
      userName={currentUser()?.name ?? student.name}
      userEmail={student.email}
      navItems={navItems}
    >
      <Outlet />
    </DashboardLayout>
  );
}
