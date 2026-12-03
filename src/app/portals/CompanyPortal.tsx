import { currentUser } from "../api/sync";
import { apiEnabled } from "../api/client";
import React from "react";
import { Outlet } from "react-router";
import { DashboardLayout } from "../layouts/DashboardLayout";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Trello,
  Calendar,
  MessageSquare,
  BarChart3,
} from "lucide-react";
import { MOCK_COMPANIES } from "../data/mockData";
import { CompanyWaiting, useCompanyVerification } from "../components/company/CompanyWaiting";

export function CompanyPortal() {
  const company = MOCK_COMPANIES[0];
  const verification = useCompanyVerification();

  const navItems = [
    { label: "Dashboard",     href: "/company/dashboard",     icon: LayoutDashboard },
    { label: "Opportunities", href: "/company/opportunities", icon: Briefcase },
    { label: "Candidates",    href: "/company/candidates",    icon: Users },
    { label: "Pipeline",      href: "/company/pipeline",      icon: Trello },
    { label: "Interviews",    href: "/company/interviews",    icon: Calendar },
    { label: "Feedback",      href: "/company/feedback",      icon: MessageSquare },
    { label: "Insights",      href: "/company/insights",      icon: BarChart3 },
  ];

  // Unverified companies see one waiting page only: no sidebar, no features (owner's rule).
  if (verification === null) return null;
  if (verification !== "verified") return <CompanyWaiting v={verification} />;

  return (
    <DashboardLayout 
      userType="Company" 
      userName={currentUser()?.name ?? company.name} 
      userAvatar={apiEnabled ? undefined : company.logo}
      navItems={navItems}
    >
      <Outlet />
    </DashboardLayout>
  );
}
