
export const STUDENT_TITLES: Record<string, string> = {
  "/student/dashboard":      "Dashboard",
  "/student/opportunities":  "Opportunities",
  "/student/companies":      "Companies",
  "/student/my-activity":    "My Activity",
  "/student/feedback":       "Feedback",
  "/student/profile":        "My Profile",
  "/student/update-profile": "Edit Profile",
  "/student/interview-prep": "Interview prep",
  "/student/notifications":  "Notifications & Settings",
  "/student/settings":       "Settings",
  "/student/ai-matches":     "AI Matches",
  "/student/rate-company":   "Feedback",
  "/student/assessment":     "Assessment",
};

export const COMPANY_TITLES: Record<string, string> = {
  "/company/dashboard":      "Dashboard",
  "/company/opportunities":  "Opportunities",
  "/company/opportunities/create": "Post a role",
  "/company/candidates":     "Candidates",
  "/company/pipeline":       "Pipeline",
  "/company/interviews":     "Interviews",
  "/company/feedback":       "Feedback",
  "/company/insights":       "Insights",
  "/company/profile":        "Company Profile",
  "/company/notifications":  "Notifications & Settings",
  "/company/settings":       "Settings",
};

export const ADMIN_TITLES: Record<string, string> = {
  "/admin/dashboard":           "Dashboard",
  "/admin/queue":               "Waiting for you",
  "/admin/students":            "Students",
  "/admin/universities":        "Universities",
  "/admin/matching":            "Matching",
  "/admin/verification":        "Company Verification",
  "/admin/users":               "Users",
  "/admin/companies":           "Companies",
  "/admin/requests":            "Requests",
  "/admin/reports":             "Reports",
  "/admin/credibility":         "Credibility & Flags",
  "/admin/skills":              "Skills & Interests",
  "/admin/algorithm":           "Algorithm",
  "/admin/rules":               "Rules",
  "/admin/feedback-moderation": "Feedback Moderation",
  "/admin/logs":                "Audit Logs",
  "/admin/notifications":       "Notifications",
  "/admin/settings":            "Settings",
};

export function resolvePageTitle(pathname: string, titles: Record<string, string>): string {
  const exact = titles[pathname];
  if (exact) return exact;
  for (const [key, title] of Object.entries(titles)) {
    if (pathname.startsWith(key + "/")) return title;
  }
  const segment = pathname.split("/").filter(Boolean).pop() ?? "";
  return segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Demo user ID mapping ──────────────────────────────────────────────────────

