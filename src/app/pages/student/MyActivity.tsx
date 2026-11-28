import React from "react";
import { useSearchParams } from "react-router";
import { PageTabs } from "../../components/ui/PageToolbar";
import { StudentApplications } from "./Applications";
import { StudentInvitations } from "./Invitations";

type ActivityTab = "applications" | "invitations";

export function MyActivity() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: ActivityTab = searchParams.get("tab") === "invitations" ? "invitations" : "applications";

  return (
    <div className="space-y-5">
      <PageTabs
        label="My activity sections"
        tabs={[{ id: "applications", label: "Applications", count: 6 }, { id: "invitations", label: "Invitations", count: 3 }]}
        value={activeTab}
        onChange={(tab) => setSearchParams({ tab })}
      />
      <div role="tabpanel" aria-label={activeTab === "applications" ? "Applications" : "Invitations"}>
        {activeTab === "applications" ? <StudentApplications /> : <StudentInvitations />}
      </div>
    </div>
  );
}
