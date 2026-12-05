import { Suspense, lazy, type ComponentType, type ReactNode } from "react";
import { createBrowserRouter, Navigate, useLocation } from "react-router";
import { apiEnabled } from "./api/client";
import { currentUser } from "./api/sync";
import { ADMIN_LOGIN_PATH, adminSession } from "./data/adminSession";

// Code splitting: every page is its own file, downloaded the first time someone opens it, and the
// pages of each role are grouped (see vite.config.ts). The role gates below run before a portal
// loads, so a company never downloads student or admin pages, and nobody downloads the admin
// portal without an admin session.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function page<M>(load: () => Promise<M>, name: keyof M) { return lazy(() => load().then((m) => ({ default: m[name] as ComponentType<any> }))); }
const Loading = () => <div role="status" aria-label="Loading" className="flex min-h-[40vh] items-center justify-center"><span className="size-6 animate-spin rounded-full border-2 border-muted border-t-signal" /></div>;
const S = (node: ReactNode) => <Suspense fallback={<Loading />}>{node}</Suspense>;

function Gate({ role, children }: { role: "student" | "company" | "admin"; children: ReactNode }) {
  const loc = useLocation();
  const next = encodeURIComponent(loc.pathname + loc.search);
  const me = currentUser();
  if (role === "admin") {
    if (!adminSession() || (apiEnabled && (!me?.roles.includes("admin") || me.mfa))) return <Navigate to={`${ADMIN_LOGIN_PATH}?next=${next}`} replace />;
  } else if (apiEnabled && (!me?.roles.includes(role) || (role === "company" && me.mfa))) {
    return <Navigate to={`/${role}/login?next=${next}`} replace />;
  }
  return S(children);
}

const StudentPortal = page(() => import("./portals/StudentPortal"), "StudentPortal");
const CompanyPortal = page(() => import("./portals/CompanyPortal"), "CompanyPortal");
const AdminPortal = page(() => import("./portals/AdminPortal"), "AdminPortal");
const Landing = page(() => import("./pages/Landing"), "Landing");
const Login = page(() => import("./pages/Login"), "Login");
const CompanyRegister = page(() => import("./pages/CompanyRegister"), "CompanyRegister");
const ProfileGenerated = page(() => import("./pages/student/Assessment"), "ProfileGenerated");
const StudentRegister = page(() => import("./pages/student/Register"), "StudentRegister");
const StudentScenarios = page(() => import("./pages/student/Scenarios"), "StudentScenarios");
const InterviewPrep = page(() => import("./pages/student/InterviewPrep"), "InterviewPrep");
const StudentFeedback = page(() => import("./pages/student/Feedback"), "StudentFeedback");
const StudentProfile = page(() => import("./pages/student/Profile"), "StudentProfile");
const StudentInvitations = page(() => import("./pages/student/Invitations"), "StudentInvitations");
const MyActivity = page(() => import("./pages/student/MyActivity"), "MyActivity");
const StudentNotifications = page(() => import("./pages/student/NotificationsPage"), "StudentNotifications");
const StudentSettings = page(() => import("./pages/student/SettingsPage"), "StudentSettings");
const PublicStudentProfile = page(() => import("./pages/PublicStudentProfile"), "PublicStudentProfile");
const StudentDashboard = page(() => import("./pages/student/Dashboard"), "StudentDashboard");
const StudentOpportunities = page(() => import("./pages/student/Opportunities"), "StudentOpportunities");
const StudentCompanies = page(() => import("./pages/student/Companies"), "StudentCompanies");
const StudentCompanyProfile = page(() => import("./pages/student/CompanyProfile"), "StudentCompanyProfile");
const StudentApplications = page(() => import("./pages/student/Applications"), "StudentApplications");
const UpdateProfile = page(() => import("./pages/student/UpdateProfile"), "UpdateProfile");
const CompanyDashboard = page(() => import("./pages/company/Dashboard"), "CompanyDashboard");
const RecruitmentPipeline = page(() => import("./pages/company/RecruitmentPipeline"), "RecruitmentPipeline");
const CompanyOpportunities = page(() => import("./pages/company/Opportunities"), "CompanyOpportunities");
const CreateOpportunity = page(() => import("./pages/company/CreateOpportunity"), "CreateOpportunity");
const CompanyCandidates = page(() => import("./pages/company/Candidates"), "CompanyCandidates");
const CompanyStudentProfile = page(() => import("./pages/company/StudentProfile"), "StudentProfile");
const FeedbackCenter = page(() => import("./pages/company/FeedbackCenter"), "FeedbackCenter");
const CompanyInterviews = page(() => import("./pages/company/Interviews"), "CompanyInterviews");
const CompanyInsights = page(() => import("./pages/company/Insights"), "CompanyInsights");
const CompanyNotifications = page(() => import("./pages/company/NotificationsPage"), "CompanyNotifications");
const CompanySettings = page(() => import("./pages/company/SettingsPage"), "CompanySettings");
const CompanyProfile = page(() => import("./pages/company/CompanyProfile"), "CompanyProfile");
const AdminDashboard = page(() => import("./pages/admin/Dashboard"), "AdminDashboard");
const AdminRequests = page(() => import("./pages/admin/Requests"), "AdminRequests");
const AdminReports = page(() => import("./pages/admin/Reports"), "AdminReports");
const AdminCredibility = page(() => import("./pages/admin/Credibility"), "AdminCredibility");
const AdminRules = page(() => import("./pages/admin/Rules"), "AdminRules");
const AdminVerification = page(() => import("./pages/admin/Verification"), "AdminVerification");
const AdminUsers = page(() => import("./pages/admin/Users"), "AdminUsers");
const AdminAlgorithm = page(() => import("./pages/admin/Algorithm"), "AdminAlgorithm");
const AdminSkills = page(() => import("./pages/admin/Skills"), "AdminSkills");
const AdminFeedbackModeration = page(() => import("./pages/admin/FeedbackModeration"), "AdminFeedbackModeration");
const AdminLogs = page(() => import("./pages/admin/Logs"), "AdminLogs");
const AdminNotifications = page(() => import("./pages/admin/NotificationsPage"), "AdminNotifications");
const AdminSettings = page(() => import("./pages/admin/SettingsPage"), "AdminSettings");
const AdminSectors = page(() => import("./pages/admin/SettingsPage"), "AdminSectors");
const AdminLogin = page(() => import("./pages/admin/AdminLogin"), "AdminLogin");
const AdminCompanyPage = page(() => import("./pages/admin/CompanyPage"), "AdminCompanyPage");
const AdminUniversityList = page(() => import("./pages/admin/Universities"), "AdminUniversityList");
const AdminUniversityPage = page(() => import("./pages/admin/Universities"), "AdminUniversityPage");
const AdminSection = page(() => import("./pages/admin/AdminSection"), "AdminSection");
const ConfirmEmail = page(() => import("./pages/ConfirmEmail"), "ConfirmEmail");
const ResetPassword = page(() => import("./pages/ResetPassword"), "ResetPassword");
const PrivacyPage = page(() => import("./pages/Legal"), "PrivacyPage");
const TermsPage = page(() => import("./pages/Legal"), "TermsPage");

// Old admin addresses: a tiny redirect, kept in the main file so it never pulls admin code.
function Moved({ to }: { to: string }) { const { search } = useLocation(); return <Navigate to={to + search} replace />; }

export const router = createBrowserRouter([
  {
    path: "/",
    element: S(<Landing />),
  },
  { path: "/terms", element: S(<TermsPage />) },
  { path: "/privacy", element: S(<PrivacyPage />) },
  {
    path: "/login",
    element: <Navigate to="/student/login" replace />,
  },
  {
    path: "/student/login",
    element: S(<Login role="student" />),
  },
  {
    path: "/company/login",
    element: S(<Login role="company" />),
  },
  { path: "/aba-9821A/login", element: S(<AdminLogin />) },
  { path: "/admin/login", element: <Navigate to="/" replace /> },
  { path: "/auth/student/login", element: <Navigate to="/student/login" replace /> },
  { path: "/auth/company/login", element: <Navigate to="/company/login" replace /> },
  { path: "/auth/admin/login", element: <Navigate to="/" replace /> },
  {
    path: "/register/company",
    element: S(<CompanyRegister />),
  },
  {
    path: "/student/assessment",
    element: S(<StudentRegister />),
  },
  { path: "/register/student", element: S(<StudentRegister />) },
  { path: "/reset-password", element: S(<ResetPassword />) },
  { path: "/confirm-email", element: S(<ConfirmEmail />) },
  { path: "/student/scenarios", element: S(<StudentScenarios />) },
  {
    path: "/student/profile-generated",
    element: S(<ProfileGenerated />),
  },
  { path: "/p/:slug", element: S(<PublicStudentProfile />) },
  {
    path: "/student",
    element: <Gate role="student"><StudentPortal /></Gate>,
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: S(<StudentDashboard />) },
      { path: "opportunities", element: S(<StudentOpportunities />) },
      { path: "companies", element: S(<StudentCompanies />) },
      { path: "companies/:id", element: S(<StudentCompanyProfile />) },
      { path: "applications", element: <Navigate to="/student/my-activity?tab=applications" replace /> },
      { path: "ai-matches", element: <Navigate to="/student/opportunities" replace /> },
      { path: "update-profile", element: S(<UpdateProfile />) },
      { path: "invitations", element: <Navigate to="/student/my-activity?tab=invitations" replace /> },
      { path: "my-activity", element: S(<MyActivity />) },
      { path: "feedback", element: S(<StudentFeedback />) },
      { path: "rate-company", element: <Navigate to="/student/feedback" replace /> },
      { path: "profile", element: S(<StudentProfile />) },
      { path: "interview-prep", element: S(<InterviewPrep />) },
      { path: "insights", element: <Navigate to="/student/dashboard" replace /> },
      { path: "notifications", element: S(<StudentNotifications />) },
      { path: "settings", element: S(<StudentSettings />) },
      { path: "*", element: <div>Student Page Placeholder</div> }
    ]
  },
  {
    path: "/company",
    element: <Gate role="company"><CompanyPortal /></Gate>,
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: S(<CompanyDashboard />) },
      { path: "opportunities", element: S(<CompanyOpportunities />) },
      { path: "opportunities/create", element: S(<CreateOpportunity />) },
      { path: "opportunities/:id/edit", element: S(<CreateOpportunity />) },
      { path: "candidates", element: S(<CompanyCandidates />) },
      { path: "candidates/:id", element: S(<CompanyStudentProfile />) },
      { path: "pipeline", element: S(<RecruitmentPipeline />) },
      { path: "interviews", element: S(<CompanyInterviews />) },
      { path: "feedback", element: S(<FeedbackCenter />) },
      { path: "insights", element: S(<CompanyInsights />) },
      { path: "profile", element: S(<CompanyProfile />) },
      { path: "notifications", element: S(<CompanyNotifications />) },
      { path: "settings", element: S(<CompanySettings />) },
      { path: "*", element: <div>Company Page Placeholder</div> }
    ]
  },
  {
    path: "/admin",
    element: <Gate role="admin"><AdminPortal /></Gate>,
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: S(<AdminDashboard />) },
      { path: "queue", element: S(<AdminSection id="queue" />), children: [
        { index: true, element: <Navigate to="verification" replace /> },
        { path: "verification", element: S(<AdminVerification />) },
        { path: "reports", element: S(<AdminReports />) },
        { path: "requests", element: S(<AdminRequests />) },
        { path: "trust", element: S(<AdminCredibility />) },
        { path: "feedback", element: S(<AdminFeedbackModeration />) },
      ] },
      { path: "students", element: S(<AdminUsers group="students" />) },
      { path: "companies", element: S(<AdminUsers group="companies" />) },
      { path: "universities", element: S(<AdminUniversityList />) },
      { path: "universities/:id", element: S(<AdminUniversityPage />) },
      { path: "people", element: <Moved to="/admin/students" /> },
      { path: "people/users", element: <Moved to="/admin/students" /> },
      { path: "people/trust", element: <Moved to="/admin/queue/trust" /> },
      { path: "matching", element: S(<AdminSection id="matching" />), children: [
        { index: true, element: <Navigate to="skills" replace /> },
        { path: "skills", element: S(<AdminSkills />) },
        { path: "algorithm", element: S(<AdminAlgorithm />) },
      ] },
      { path: "settings", element: S(<AdminSection id="settings" />), children: [
        { index: true, element: <Navigate to="rules" replace /> },
        { path: "rules", element: S(<AdminRules />) },
        { path: "sectors", element: S(<AdminSectors />) },
        { path: "universities", element: <Moved to="/admin/universities" /> },
        { path: "admins", element: S(<AdminSettings />) },
        { path: "lists", element: <Moved to="/admin/settings/sectors" /> },
      ] },
      { path: "companies/:id", element: S(<AdminCompanyPage />) },
      { path: "logs", element: S(<AdminLogs />) },
      // Old addresses (links, notifications, bookmarks) keep working.
      { path: "verification", element: <Moved to="/admin/queue/verification" /> },
      { path: "reports", element: <Moved to="/admin/queue/reports" /> },
      { path: "requests", element: <Moved to="/admin/queue/requests" /> },
      { path: "override", element: <Moved to="/admin/queue/requests" /> },
      { path: "feedback-moderation", element: <Moved to="/admin/queue/feedback" /> },
      { path: "users", element: <Moved to="/admin/students" /> },
      { path: "credibility", element: <Moved to="/admin/queue/trust" /> },
      { path: "skills", element: <Moved to="/admin/matching/skills" /> },
      { path: "algorithm", element: <Moved to="/admin/matching/algorithm" /> },
      { path: "assessment", element: <Navigate to="/admin/matching/algorithm?tab=assessment" replace /> },
      { path: "questions", element: <Navigate to="/admin/matching/algorithm?tab=assessment" replace /> },
      { path: "rules", element: <Moved to="/admin/settings/rules" /> },
      { path: "notifications", element: S(<AdminNotifications />) },
      { path: "*", element: <div>Admin Page Placeholder</div> }
    ]
  }
]);
