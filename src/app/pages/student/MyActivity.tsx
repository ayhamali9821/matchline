import React from "react";
import { useSearchParams } from "react-router";
import { PageTabs } from "../../components/ui/PageToolbar";
import { StudentApplications } from "./Applications";
import { StudentInvitations } from "./Invitations";
import { api, apiEnabled } from "../../api/client";
import { activityApps } from "../../api/studentData";

type ActivityTab = "applications" | "invitations";

export function MyActivity() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: ActivityTab = searchParams.get("tab") === "invitations" ? "invitations" : "applications";

  // Live counts in API mode; the demo keeps its sample numbers.
  const [invites, setInvites] = React.useState(apiEnabled ? 0 : 3);
  React.useEffect(() => { if (apiEnabled) api<{ status: string }[]>("/students/me/invitations").then((r) => setInvites(r.filter((x) => x.status === "pending").length)).catch(() => undefined); }, []);
  const apps = apiEnabled ? activityApps.length : 6;

  return (
    <div className="space-y-5">
      <PageTabs
        label="My activity sections"
        tabs={[{ id: "applications", label: "Applications", count: apps }, { id: "invitations", label: "Invitations", count: invites }]}
        value={activeTab}
        onChange={(tab) => setSearchParams({ tab })}
      />
      <div role="tabpanel" aria-label={activeTab === "applications" ? "Applications" : "Invitations"}>
        {activeTab === "applications" ? <StudentApplications /> : <StudentInvitations />}
      </div>
    </div>
  );
}
