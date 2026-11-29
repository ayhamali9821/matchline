import { createBrowserRouter, Navigate } from "react-router";

// Portals
import { StudentPortal } from "./portals/StudentPortal";
import { CompanyPortal } from "./portals/CompanyPortal";
import { AdminPortal } from "./portals/AdminPortal";

// Public
import { Landing } from "./pages/Landing";

// Auth
import { Login } from "./pages/Login";
import { CompanyRegister } from "./pages/CompanyRegister";

// Student Assessment
import { ProfileGenerated } from "./pages/student/Assessment";
import { StudentRegister } from "./pages/student/Register";
import { StudentScenarios } from "./pages/student/Scenarios";
import { InterviewPrep } from "./pages/student/InterviewPrep";

import { StudentFeedback } from "./pages/student/Feedback";
import { StudentProfile } from "./pages/student/Profile";
import { StudentInvitations } from "./pages/student/Invitations";
import { MyActivity } from "./pages/student/MyActivity";
import { StudentNotifications } from "./pages/student/NotificationsPage";
import { StudentSettings } from "./pages/student/SettingsPage";

// Student Pages
import { PublicStudentProfile } from "./pages/PublicStudentProfile";
import { StudentDashboard } from "./pages/student/Dashboard";
import { StudentOpportunities } from "./pages/student/Opportunities";
import { StudentCompanies } from "./pages/student/Companies";
import { StudentCompanyProfile } from "./pages/student/CompanyProfile";
import { StudentApplications } from "./pages/student/Applications";
import { UpdateProfile } from "./pages/student/UpdateProfile";

// Company Pages
import { CompanyDashboard } from "./pages/company/Dashboard";
import { RecruitmentPipeline } from "./pages/company/RecruitmentPipeline";
import { CompanyOpportunities } from "./pages/company/Opportunities";
import { CreateOpportunity } from "./pages/company/CreateOpportunity";
import { CompanyCandidates } from "./pages/company/Candidates";
import { StudentProfile as CompanyStudentProfile } from "./pages/company/StudentProfile";
import { FeedbackCenter } from "./pages/company/FeedbackCenter";
import { CompanyInterviews } from "./pages/company/Interviews";
import { CompanyInsights } from "./pages/company/Insights";
import { CompanyNotifications } from "./pages/company/NotificationsPage";
import { CompanySettings } from "./pages/company/SettingsPage";
import { CompanyProfile } from "./pages/company/CompanyProfile";

// Admin Pages
import { AdminDashboard } from "./pages/admin/Dashboard";
import { AdminRequests } from "./pages/admin/Requests";
import { AdminReports } from "./pages/admin/Reports";
import { AdminCredibility } from "./pages/admin/Credibility";
import { AdminRules } from "./pages/admin/Rules";
import { AdminVerification } from "./pages/admin/Verification";
import { AdminUsers } from "./pages/admin/Users";
import { AdminAlgorithm } from "./pages/admin/Algorithm";
import { AdminSkills } from "./pages/admin/Skills";
import { AdminFeedbackModeration } from "./pages/admin/FeedbackModeration";
import { AdminLogs } from "./pages/admin/Logs";
import { AdminNotifications } from "./pages/admin/NotificationsPage";
import { AdminSettings } from "./pages/admin/SettingsPage";
import { AdminLogin } from "./pages/admin/AdminLogin";
import { AdminCompanyPage } from "./pages/admin/CompanyPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Landing />,
  },
  {
    path: "/login",
    element: <Navigate to="/student/login" replace />,
  },
  {
    path: "/student/login",
    element: <Login role="student" />,
  },
  {
    path: "/company/login",
    element: <Login role="company" />,
  },
  { path: "/aba-9821A/login", element: <AdminLogin /> },
  { path: "/admin/login", element: <Navigate to="/" replace /> },
  { path: "/auth/student/login", element: <Navigate to="/student/login" replace /> },
  { path: "/auth/company/login", element: <Navigate to="/company/login" replace /> },
  { path: "/auth/admin/login", element: <Navigate to="/" replace /> },
  {
    path: "/register/company",
    element: <CompanyRegister />,
  },
  {
    path: "/student/assessment",
    element: <StudentRegister />,
  },
  { path: "/register/student", element: <StudentRegister /> },
  { path: "/student/scenarios", element: <StudentScenarios /> },
  {
    path: "/student/profile-generated",
    element: <ProfileGenerated />,
  },
  { path: "/p/:slug", element: <PublicStudentProfile /> },
  {
    path: "/student",
    element: <StudentPortal />,
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: <StudentDashboard /> },
      { path: "opportunities", element: <StudentOpportunities /> },
      { path: "companies", element: <StudentCompanies /> },
      { path: "companies/:id", element: <StudentCompanyProfile /> },
      { path: "applications", element: <Navigate to="/student/my-activity?tab=applications" replace /> },
      { path: "ai-matches", element: <Navigate to="/student/opportunities" replace /> },
      { path: "update-profile", element: <UpdateProfile /> },
      { path: "invitations", element: <Navigate to="/student/my-activity?tab=invitations" replace /> },
      { path: "my-activity", element: <MyActivity /> },
      { path: "feedback", element: <StudentFeedback /> },
      { path: "rate-company", element: <Navigate to="/student/feedback" replace /> },
      { path: "profile", element: <StudentProfile /> },
      { path: "interview-prep", element: <InterviewPrep /> },
      { path: "insights", element: <Navigate to="/student/dashboard" replace /> },
      { path: "notifications", element: <StudentNotifications /> },
      { path: "settings", element: <StudentSettings /> },
      { path: "*", element: <div>Student Page Placeholder</div> }
    ]
  },
  {
    path: "/company",
    element: <CompanyPortal />,
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: <CompanyDashboard /> },
      { path: "opportunities", element: <CompanyOpportunities /> },
      { path: "opportunities/create", element: <CreateOpportunity /> },
      { path: "candidates", element: <CompanyCandidates /> },
      { path: "candidates/:id", element: <CompanyStudentProfile /> },
      { path: "pipeline", element: <RecruitmentPipeline /> },
      { path: "interviews", element: <CompanyInterviews /> },
      { path: "feedback", element: <FeedbackCenter /> },
      { path: "insights", element: <CompanyInsights /> },
      { path: "profile", element: <CompanyProfile /> },
      { path: "notifications", element: <CompanyNotifications /> },
      { path: "settings", element: <CompanySettings /> },
      { path: "*", element: <div>Company Page Placeholder</div> }
    ]
  },
  {
    path: "/admin",
    element: <AdminPortal />,
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: "dashboard", element: <AdminDashboard /> },
      { path: "verification", element: <AdminVerification /> },
      { path: "users", element: <AdminUsers /> },
      { path: "companies/:id", element: <AdminCompanyPage /> },
      { path: "requests", element: <AdminRequests /> },
      { path: "reports", element: <AdminReports /> },
      { path: "credibility", element: <AdminCredibility /> },
      { path: "skills", element: <AdminSkills /> },
      { path: "algorithm", element: <AdminAlgorithm /> },
      { path: "assessment", element: <Navigate to="/admin/algorithm?tab=assessment" replace /> },
      { path: "rules", element: <AdminRules /> },
      { path: "questions", element: <Navigate to="/admin/algorithm?tab=assessment" replace /> },
      { path: "override", element: <Navigate to="/admin/requests" replace /> },
      { path: "feedback-moderation", element: <AdminFeedbackModeration /> },
      { path: "logs", element: <AdminLogs /> },
      { path: "notifications", element: <AdminNotifications /> },
      { path: "settings", element: <AdminSettings /> },
      { path: "*", element: <div>Admin Page Placeholder</div> }
    ]
  }
]);
